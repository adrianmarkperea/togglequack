import Dexie from "dexie";

export const db = new Dexie("togglequack");

db.version(1).stores({
  projects: "id, name, archived",
  labels: "id, name, archived",
  timeEntries: "id, date, projectId, labelId, [date+startTime]",
  appState: "id",
});
