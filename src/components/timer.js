import { getAppState, setAppState } from "../db/app-state.js";
import { createEntry, stopEntry, getEntry } from "../db/entries.js";
import { getProject } from "../db/projects.js";
import { getLabel } from "../db/labels.js";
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

  if (!selectedProjectId && state.defaultProjectId) {
    selectedProjectId = state.defaultProjectId;
  }

  container.innerHTML = `
    <section class="timer">
      ${
        activeEntry
          ? `
        <div class="timer__row">
          <div class="timer__info">
            <span class="timer__desc">${escapeHtml(activeEntry.description || "(no description)")}</span>
            <span class="timer__project" data-active-project></span>
            <span class="timer__label" data-active-label></span>
          </div>
          <span class="timer__elapsed" data-elapsed></span>
          <button class="timer__stop-btn" data-stop title="Stop">${STOP_SVG}</button>
        </div>
      `
          : `
        <div class="timer__row">
          <input class="timer__description" type="text" placeholder="What are you working on?" data-description />
          <span class="timer__elapsed">00:00:00</span>
          <button class="timer__play-btn" data-play disabled title="Start">${PLAY_SVG}</button>
        </div>
        <div class="timer__pickers">
          <div data-project-picker></div>
          <div data-label-picker></div>
        </div>
      `
      }
    </section>
  `;

  if (activeEntry) {
    // Show project/label names
    const project = await getProject(activeEntry.projectId);
    const label = activeEntry.labelId
      ? await getLabel(activeEntry.labelId)
      : null;
    const projectEl = container.querySelector("[data-active-project]");
    const labelEl = container.querySelector("[data-active-label]");
    if (projectEl) {
      projectEl.textContent = project ? project.name : "Deleted Project";
      if (project) projectEl.style.color = project.color;
    }
    if (labelEl && label) {
      labelEl.textContent = label.name;
    }

    // Start live counter
    startCounter(container, activeEntry.startTime);

    container
      .querySelector("[data-stop]")
      .addEventListener("click", async () => {
        clearInterval(timerInterval);
        await stopEntry(activeEntry.id);
        await setAppState({ activeEntryId: null });
        await renderTimer(container);
        // Re-render history
        document.dispatchEvent(new CustomEvent("timer-changed"));
      });
  } else {
    // Input mode
    const playBtn = container.querySelector("[data-play]");
    const descInput = container.querySelector("[data-description]");

    await renderProjectPicker(
      container.querySelector("[data-project-picker]"),
      {
        selected: selectedProjectId,
        onChange: (id) => {
          selectedProjectId = id;
          updatePlayButton(playBtn);
        },
      },
    );

    await renderLabelPicker(container.querySelector("[data-label-picker]"), {
      selected: selectedLabelId,
      onChange: (id) => {
        selectedLabelId = id;
      },
    });

    updatePlayButton(playBtn);

    playBtn.addEventListener("click", async () => {
      if (!selectedProjectId) return;

      // Auto-stop current if any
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

    // Allow Enter key to start timer
    descInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && selectedProjectId) {
        playBtn.click();
      }
    });
  }
}

function updatePlayButton(btn) {
  btn.disabled = !selectedProjectId;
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
