import { db } from "./database.js";
import { broadcast } from "../lib/broadcast.js";

export async function createProject({ name, color }) {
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
  return db.projects.where("archived").equals(0).toArray();
}

export async function getAllProjects() {
  const all = await db.projects.toArray();
  return all.sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}
