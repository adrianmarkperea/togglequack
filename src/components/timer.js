import { getAppState, setAppState } from "../db/app-state.js";
import {
  createEntry,
  stopEntry,
  updateEntry,
  getEntry,
} from "../db/entries.js";
import { renderProjectPicker } from "./project-picker.js";
import { renderLabelPicker } from "./label-picker.js";
import { formatDuration } from "../lib/time.js";

let timerInterval = null;
let selectedProjectId = null;
let selectedLabelId = null;

const PLAY_SVG = `<svg width="40" height="40" viewBox="0 0 40 40" fill="none">
  <circle cx="20" cy="20" r="20" fill="var(--accent)"/>
  <polygon points="16,12 16,28 30,20" fill="#1a1a1a"/>
</svg>`;

const STOP_SVG = `<svg width="40" height="40" viewBox="0 0 40 40" fill="none">
  <circle cx="20" cy="20" r="20" fill="var(--danger)"/>
  <rect x="13" y="13" width="14" height="14" rx="2" fill="#fff"/>
</svg>`;

export async function renderTimer(container) {
  const state = await getAppState();
  const activeEntry = state.activeEntryId
    ? await getEntry(state.activeEntryId)
    : null;

  // If activeEntryId references a missing or already-stopped entry, clear it
  if (state.activeEntryId && (!activeEntry || activeEntry.endTime != null)) {
    await setAppState({ activeEntryId: null });
    return renderTimer(container);
  }

  if (activeEntry) {
    selectedProjectId = activeEntry.projectId ?? selectedProjectId;
    selectedLabelId = activeEntry.labelId ?? selectedLabelId;
  }

  container.innerHTML = `
    <section class="timer${activeEntry ? " timer--running" : ""}">
      <div class="timer__row">
        <input class="timer__description" type="text" placeholder="What are you working on?" data-description value="${activeEntry?.description ? escapeHtml(activeEntry.description) : ""}" />
        ${activeEntry ? `<span class="timer__pulse"></span>` : ""}
        <span class="timer__elapsed" data-elapsed>${activeEntry ? "" : "00:00:00"}</span>
        ${
          activeEntry
            ? `<button class="timer__stop-btn" data-stop title="Stop">${STOP_SVG}</button>`
            : `<button class="timer__play-btn" data-play title="Start">${PLAY_SVG}</button>`
        }
      </div>
      <div class="timer__pickers">
        <div data-project-picker></div>
        <div data-label-picker></div>
      </div>
    </section>
  `;

  const descInput = container.querySelector("[data-description]");

  await renderProjectPicker(container.querySelector("[data-project-picker]"), {
    selected: selectedProjectId,
    onChange: (id) => {
      selectedProjectId = id;
    },
  });

  await renderLabelPicker(container.querySelector("[data-label-picker]"), {
    selected: selectedLabelId,
    onChange: (id) => {
      selectedLabelId = id;
    },
  });

  if (activeEntry) {
    startCounter(container, activeEntry.startTime);

    container
      .querySelector("[data-stop]")
      .addEventListener("click", async () => {
        clearInterval(timerInterval);
        await updateEntry(activeEntry.id, {
          description: descInput.value.trim() || null,
          projectId: selectedProjectId ?? null,
          labelId: selectedLabelId ?? null,
        });
        await stopEntry(activeEntry.id);
        await setAppState({ activeEntryId: null });
        selectedProjectId = null;
        selectedLabelId = null;
        await renderTimer(container);
        document.dispatchEvent(new CustomEvent("timer-changed"));
      });
  } else {
    const playBtn = container.querySelector("[data-play]");

    playBtn.addEventListener("click", async () => {
      playBtn.disabled = true;
      playBtn.style.opacity = "0.45";
      const st = await getAppState();
      if (st.activeEntryId) {
        await stopEntry(st.activeEntryId);
      }

      const id = await createEntry({
        description: descInput.value.trim(),
        projectId: selectedProjectId,
        labelId: selectedLabelId,
      });
      await setAppState({ activeEntryId: id });
      await renderTimer(container);
      document.dispatchEvent(new CustomEvent("timer-changed"));
    });

    descInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") playBtn.click();
    });
  }
}

function startCounter(container, startTime) {
  clearInterval(timerInterval);
  const el = container.querySelector("[data-elapsed]");
  const update = () => {
    if (el) el.textContent = formatDuration(Date.now() - startTime);
  };
  update();
  timerInterval = setInterval(update, 1000);
}

export function clearTimerInterval() {
  clearInterval(timerInterval);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
