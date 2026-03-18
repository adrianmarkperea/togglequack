import { updateEntry, deleteEntry, getEntry } from "../db/entries.js";
import { getProject } from "../db/projects.js";
import { getLabel } from "../db/labels.js";
import { getActiveProjects } from "../db/projects.js";
import { getActiveLabels } from "../db/labels.js";
import { formatDuration } from "../lib/time.js";

export async function renderEntryCard(entry) {
  const project = entry.projectId ? await getProject(entry.projectId) : null;
  const label = entry.labelId ? await getLabel(entry.labelId) : null;
  const projectName = project ? project.name : entry.projectId ? "Deleted Project" : "";
  const labelName = label ? label.name : entry.labelId ? "Deleted Label" : "";

  const dur = entry.endTime
    ? formatDuration(entry.endTime - entry.startTime)
    : "running";

  return `
    <div class="entry">
      <div class="entry__info">
        <span class="entry__desc entry__desc--editable${entry.description ? "" : " entry__desc--placeholder"}" data-edit="description" data-entry-id="${entry.id}">${entry.description ? escapeHtml(entry.description) : "Add description"}</span>
        <span class="entry__project" data-edit="projectId" data-entry-id="${entry.id}">${escapeHtml(projectName)}</span>
        ${labelName ? `<span class="entry__label" data-edit="labelId" data-entry-id="${entry.id}">${escapeHtml(labelName)}</span>` : ""}
      </div>
      <div class="entry__segments">
        <div class="entry__segment" data-entry-id="${entry.id}">
          <span class="entry__dur">${dur}</span>
        </div>
      </div>
    </div>
  `;
}

export function attachEntryListeners(container, onChanged) {
  container.addEventListener("click", async (e) => {
    // Delete
    const deleteBtn = e.target.closest("[data-delete]");
    if (deleteBtn) {
      const id = deleteBtn.dataset.delete;
      if (confirm("Delete this entry?")) {
        await deleteEntry(id);
        onChanged();
      }
      return;
    }

    // Inline edit
    const editable = e.target.closest("[data-edit]");
    if (editable && !editable.querySelector("input, select")) {
      const field = editable.dataset.edit;
      const entryId = editable.dataset.entryId;
      await startInlineEdit(editable, field, entryId, onChanged);
    }
  });
}

async function startInlineEdit(el, field, entryId, onChanged) {
  const original = el.textContent.trim();

  if (field === "projectId" || field === "labelId") {
    const items =
      field === "projectId"
        ? await getActiveProjects()
        : await getActiveLabels();
    const select = document.createElement("select");
    select.className = "entry__inline-select";
    if (field === "labelId") {
      select.innerHTML = `<option value="">No label</option>`;
    } else if (field === "projectId") {
      select.innerHTML = `<option value="">No project</option>`;
    }
    items.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.name;
      if (item.name === original) opt.selected = true;
      select.appendChild(opt);
    });
    el.textContent = "";
    el.appendChild(select);
    select.focus();

    const save = async () => {
      const val = select.value;
      await updateEntry(entryId, { [field]: val || null });
      onChanged();
    };
    select.addEventListener("change", save);
    select.addEventListener("blur", () => {
      if (el.contains(select)) {
        el.textContent = original;
      }
    });
  } else if (field === "startTime" || field === "endTime") {
    const input = document.createElement("input");
    input.type = "time";
    input.className = "entry__inline-input";
    el.textContent = "";
    el.appendChild(input);
    input.focus();

    const save = async () => {
      const val = input.value;
      if (!val) {
        el.textContent = original;
        return;
      }
      const entry = await getEntry(entryId);
      const d = new Date(entry[field] || entry.startTime);
      const [h, m] = val.split(":").map(Number);
      d.setHours(h, m, 0, 0);
      await updateEntry(entryId, { [field]: d.getTime() });
      onChanged();
    };
    input.addEventListener("change", save);
    input.addEventListener("blur", () => {
      if (el.contains(input)) el.textContent = original;
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save();
      if (e.key === "Escape") {
        el.textContent = original;
      }
    });
  } else {
    // text field (description)
    const input = document.createElement("input");
    input.type = "text";
    input.value = original === "Add description" ? "" : original;
    input.className = "entry__inline-input";
    el.textContent = "";
    el.appendChild(input);
    input.focus();
    input.select();

    const save = async () => {
      const val = input.value.trim();
      await updateEntry(entryId, { description: val || null });
      onChanged();
    };
    input.addEventListener("blur", save);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        input.blur();
      }
      if (e.key === "Escape") {
        el.textContent = original;
      }
    });
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
