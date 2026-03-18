import { db } from "./database.js";

const DEFAULT_TEMPLATE = `checkin {{date}}
{{#records}}
- {{duration}} hrs {{#project}}#{{project}}{{/project}}{{^project}}#no-project{{/project}} {{description}}{{#label}} [{{label}}]{{/label}}
{{/records}}`;

const DEFAULTS = {
  id: "singleton",
  activeEntryId: null,
  defaultProjectId: null,
  theme: "light",
  exportTemplate: DEFAULT_TEMPLATE,
};

export async function getAppState() {
  let state = await db.appState.get("singleton");
  if (!state) {
    state = { ...DEFAULTS };
    await db.appState.put(state);
  }
  return state;
}

export async function setAppState(changes) {
  const current = await getAppState();
  await db.appState.put({ ...current, ...changes, id: "singleton" });
}

export { DEFAULT_TEMPLATE };
