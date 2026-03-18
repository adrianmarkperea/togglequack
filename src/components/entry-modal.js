import { updateEntry, deleteEntry } from "../db/entries.js";
import { renderProjectPicker } from "./project-picker.js";
import { renderLabelPicker } from "./label-picker.js";
import { formatDuration } from "../lib/time.js";

function toTimeValue(ms) {
  const d = new Date(ms);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function parseDurationToMs(str) {
  const parts = str.split(":").map(Number);
  if (parts.some(isNaN)) return null;
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return (h * 3600 + m * 60 + s) * 1000;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return (m * 60 + s) * 1000;
  }
  return null;
}

export function openEntryModal(entry, onChanged) {
  const draft = {
    description: entry.description ?? "",
    projectId: entry.projectId ?? null,
    labelId: entry.labelId ?? null,
    startTime: entry.startTime,
    endTime: entry.endTime,
    date: entry.date,
  };

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.tabIndex = -1;
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <span class="modal__title">DETAILS</span>
        <button class="modal__close">×</button>
      </div>
      <div class="modal__body">
        <input class="modal__desc-input" type="text" placeholder="Add description" value="${escapeHtml(draft.description)}" />
        <div class="modal__pickers">
          <div data-modal-project-picker></div>
          <div data-modal-label-picker></div>
        </div>
        <div class="modal__section-label">DURATION</div>
        <input class="modal__duration-input" type="text" value="${draft.endTime ? formatDuration(draft.endTime - draft.startTime) : "00:00:00"}" />
        <div class="modal__time-row">
          <input class="modal__time-input" type="time" data-field="startTime" value="${toTimeValue(draft.startTime)}" />
          <span class="modal__arrow">→</span>
          <input class="modal__time-input" type="time" data-field="endTime" value="${draft.endTime ? toTimeValue(draft.endTime) : ""}" />
        </div>
        <input class="modal__date-input" type="date" value="${draft.date}" />
      </div>
      <div class="modal__footer">
        <button class="modal__delete">Delete</button>
        <button class="modal__save">Save</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  overlay.focus();

  const modal = overlay.querySelector(".modal");
  const descInput = overlay.querySelector(".modal__desc-input");
  const durationInput = overlay.querySelector(".modal__duration-input");
  const startTimeInput = overlay.querySelector('[data-field="startTime"]');
  const endTimeInput = overlay.querySelector('[data-field="endTime"]');
  const dateInput = overlay.querySelector(".modal__date-input");
  const projectPickerEl = overlay.querySelector("[data-modal-project-picker]");
  const labelPickerEl = overlay.querySelector("[data-modal-label-picker]");

  renderProjectPicker(projectPickerEl, {
    selected: draft.projectId,
    onChange: (id) => {
      draft.projectId = id;
    },
  });
  renderLabelPicker(labelPickerEl, {
    selected: draft.labelId,
    onChange: (id) => {
      draft.labelId = id;
    },
  });

  function updateDurationDisplay() {
    if (draft.endTime) {
      durationInput.value = formatDuration(draft.endTime - draft.startTime);
    }
  }

  startTimeInput.addEventListener("change", () => {
    const val = startTimeInput.value;
    if (!val) return;
    const d = new Date(draft.startTime);
    const [h, m] = val.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    draft.startTime = d.getTime();
    updateDurationDisplay();
  });

  endTimeInput.addEventListener("change", () => {
    const val = endTimeInput.value;
    if (!val) return;
    const d = new Date(draft.endTime ?? draft.startTime);
    const [h, m] = val.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    draft.endTime = d.getTime();
    if (draft.endTime < draft.startTime) draft.endTime += 86400000;
    updateDurationDisplay();
  });

  durationInput.addEventListener("change", () => {
    const ms = parseDurationToMs(durationInput.value);
    if (ms === null || ms < 0) return;
    draft.endTime = draft.startTime + ms;
    endTimeInput.value = toTimeValue(draft.endTime);
  });

  dateInput.addEventListener("change", () => {
    const newDate = dateInput.value;
    if (!newDate) return;
    const [year, month, day] = newDate.split("-").map(Number);

    const start = new Date(draft.startTime);
    start.setFullYear(year, month - 1, day);
    draft.startTime = start.getTime();

    if (draft.endTime) {
      const end = new Date(draft.endTime);
      end.setFullYear(year, month - 1, day);
      draft.endTime = end.getTime();
    }

    draft.date = newDate;
  });

  function close() {
    overlay.remove();
  }

  overlay.addEventListener("click", (e) => {
    if (!modal.contains(e.target)) close();
  });

  overlay.querySelector(".modal__close").addEventListener("click", close);

  overlay.addEventListener("keydown", async (e) => {
    if (e.key === "Escape") {
      close();
    } else if (e.key === "Enter" && !e.isComposing) {
      draft.description = descInput.value.trim() || null;
      await updateEntry(entry.id, draft);
      onChanged();
      close();
    }
  });

  overlay.querySelector(".modal__save").addEventListener("click", async () => {
    draft.description = descInput.value.trim() || null;
    await updateEntry(entry.id, draft);
    onChanged();
    close();
  });

  overlay
    .querySelector(".modal__delete")
    .addEventListener("click", async () => {
      await deleteEntry(entry.id);
      onChanged();
      close();
    });

  return close;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
