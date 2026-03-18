import { db } from "./database.js";
import { broadcast } from "../lib/broadcast.js";

async function isProjectNameTaken(name, excludeId = null) {
  const all = await db.projects.toArray();
  return all.some(
    (p) => p.name.toLowerCase() === name.toLowerCase() && p.id !== excludeId,
  );
}

export async function createProject({ name, color }) {
  if (await isProjectNameTaken(name)) {
    throw new Error("A project with this name already exists.");
  }
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.projects.add({
    id,
    name,
    color,
    archived: false,
    createdAt: now,
    updatedAt: now,
  });
  broadcast("DATA_CHANGED");
  return id;
}

export async function updateProject(id, changes) {
  if (changes.name && (await isProjectNameTaken(changes.name, id))) {
    throw new Error("A project with this name already exists.");
  }
  await db.projects.update(id, { ...changes, updatedAt: Date.now() });
  broadcast("DATA_CHANGED");
}

export async function deleteProject(id) {
  await db.projects.delete(id);
  broadcast("DATA_CHANGED");
}

export async function getProject(id) {
  return db.projects.get(id);
}

export async function getActiveProjects() {
  const active = await db.projects.filter((p) => !p.archived).toArray();
  return active.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAllProjects() {
  const all = await db.projects.toArray();
  return all.sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}
