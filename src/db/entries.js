import { db } from "./database.js";
import { broadcast } from "../lib/broadcast.js";
import { toDateString } from "../lib/time.js";

export async function createEntry({ description, projectId, labelId }) {
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.timeEntries.add({
    id,
    description: description || null,
    projectId,
    labelId: labelId || null,
    startTime: now,
    endTime: null,
    date: toDateString(now),
  });
  broadcast("TIMER_STARTED");
  return id;
}

export async function stopEntry(id) {
  await db.timeEntries.update(id, { endTime: Date.now() });
  broadcast("TIMER_STOPPED");
}

export async function updateEntry(id, changes) {
  await db.timeEntries.update(id, changes);
  broadcast("DATA_CHANGED");
}

export async function deleteEntry(id) {
  await db.timeEntries.delete(id);
  broadcast("DATA_CHANGED");
}

export async function getEntry(id) {
  return db.timeEntries.get(id);
}

export async function getEntriesForDate(dateStr) {
  return db.timeEntries
    .where("[date+startTime]")
    .between([dateStr, -Infinity], [dateStr, Infinity])
    .toArray();
}

export async function getDatePage(offset, limit) {
  const allDates = await db.timeEntries.orderBy("date").reverse().uniqueKeys();
  return allDates.slice(offset, offset + limit);
}
