import { db } from "./database.js";
import { broadcast } from "../lib/broadcast.js";

async function isLabelNameTaken(name, excludeId = null) {
  const all = await db.labels.toArray();
  return all.some(
    (l) => l.name.toLowerCase() === name.toLowerCase() && l.id !== excludeId,
  );
}

export async function createLabel({ name }) {
  if (await isLabelNameTaken(name)) {
    throw new Error("A label with this name already exists.");
  }
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.labels.add({
    id,
    name,
    archived: false,
    createdAt: now,
    updatedAt: now,
  });
  broadcast("DATA_CHANGED");
  return id;
}

export async function updateLabel(id, changes) {
  if (changes.name && (await isLabelNameTaken(changes.name, id))) {
    throw new Error("A label with this name already exists.");
  }
  await db.labels.update(id, { ...changes, updatedAt: Date.now() });
  broadcast("DATA_CHANGED");
}

export async function deleteLabel(id) {
  await db.labels.delete(id);
  broadcast("DATA_CHANGED");
}

export async function getLabel(id) {
  return db.labels.get(id);
}

export async function getActiveLabels() {
  const active = await db.labels.filter((l) => !l.archived).toArray();
  return active.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAllLabels() {
  const all = await db.labels.toArray();
  return all.sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}
