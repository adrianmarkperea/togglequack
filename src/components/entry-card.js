import { getEntry } from "../db/entries.js";
import { getProject } from "../db/projects.js";
import { getLabel } from "../db/labels.js";
import { formatDuration } from "../lib/time.js";
import { openEntryModal } from "./entry-modal.js";

export async function renderEntryCard(entry) {
  const project = entry.projectId ? await getProject(entry.projectId) : null;
  const label = entry.labelId ? await getLabel(entry.labelId) : null;
  const projectName = project
    ? project.name
    : entry.projectId
      ? "Deleted Project"
      : "";
  const projectColor = project ? project.color : "#888";
  const labelName = label ? label.name : entry.labelId ? "Deleted Label" : "";

  const dur = entry.endTime
    ? formatDuration(entry.endTime - entry.startTime)
    : "running";

  return `
    <div class="entry" data-entry-id="${entry.id}">
      <div class="entry__info">
        <span class="entry__desc${entry.description ? "" : " entry__desc--placeholder"}">${entry.description ? escapeHtml(entry.description) : "Add description"}</span>
        ${projectName ? `<span class="entry__project"><span class="picker__color-dot" style="background:${projectColor}"></span>${escapeHtml(projectName)}</span>` : ""}
        ${labelName ? `<span class="entry__label"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>${escapeHtml(labelName)}</span>` : ""}
      </div>
      <div class="entry__segments">
        <div class="entry__segment">
          <span class="entry__dur">${dur}</span>
        </div>
      </div>
    </div>
  `;
}

export function attachEntryListeners(container, onChanged) {
  container.addEventListener("click", async (e) => {
    const entryEl = e.target.closest("[data-entry-id]");
    if (!entryEl) return;
    const id = entryEl.dataset.entryId;
    const entry = await getEntry(id);
    if (entry) openEntryModal(entry, onChanged);
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
