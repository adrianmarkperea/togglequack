import { getDatePage, getEntriesForDate } from "../db/entries.js";
import { getProject } from "../db/projects.js";
import { getLabel } from "../db/labels.js";
import { getAppState } from "../db/app-state.js";
import { renderEntryCard, attachEntryListeners } from "./entry-card.js";
import { renderTemplate } from "../lib/template-engine.js";
import { copyToClipboard } from "../lib/clipboard.js";
import {
  formatDateHeading,
  formatDecimalHours,
  formatDuration,
} from "../lib/time.js";

const PAGE_SIZE = 7;

let loadedDates = 0;

const CLIPBOARD_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
  <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
</svg>`;

const CHECK_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <polyline points="20 6 9 17 4 12"/>
</svg>`;

export async function renderHistory(container) {
  loadedDates = 0;
  container.innerHTML = `
    <section class="history">
      <div data-history-list></div>
      <button class="btn btn--ghost btn--load-more" data-load-more style="display:none">Load more</button>
    </section>
  `;

  if (!container._listenersAttached) {
    container._listenersAttached = true;

    attachEntryListeners(container, () => renderHistory(container));

    container.addEventListener("click", (e) => {
      if (e.target.closest("[data-load-more]")) loadMore(container);
    });

    container.addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-date]");
      if (copyBtn) await copyDateEntries(copyBtn.dataset.copyDate, copyBtn);
    });
  }

  await loadMore(container);
}

async function loadMore(container) {
  const dates = await getDatePage(loadedDates, PAGE_SIZE);
  const listEl = container.querySelector("[data-history-list]");
  const loadMoreBtn = container.querySelector("[data-load-more]");
  const state = await getAppState();

  for (const dateStr of dates) {
    const allEntries = await getEntriesForDate(dateStr);
    const entries = allEntries.filter((e) => e.id !== state.activeEntryId);
    if (entries.length === 0) continue;
    // Reverse chronological order (most recent first)
    entries.sort((a, b) => b.startTime - a.startTime);

    const dayTotalMs = entries.reduce((sum, e) => {
      return sum + (e.endTime != null ? e.endTime - e.startTime : 0);
    }, 0);
    const dayTotalStr = formatDuration(dayTotalMs);

    const cardsHtml = await Promise.all(entries.map(renderEntryCard));

    const dateHtml = `
      <div class="history__date-group">
        <div class="history__date-header">
          <h3 class="history__date-title">${formatDateHeading(dateStr)}</h3>
          <button class="history__copy-btn" data-copy-date="${dateStr}" title="Copy to clipboard">${CLIPBOARD_SVG}</button>
          <span class="history__date-total">${dayTotalStr}</span>
        </div>
        <div class="history__entries">
          ${cardsHtml.join("")}
        </div>
      </div>
    `;
    listEl.insertAdjacentHTML("beforeend", dateHtml);
  }

  loadedDates += dates.length;
  loadMoreBtn.style.display = dates.length === PAGE_SIZE ? "block" : "none";
}

async function copyDateEntries(dateStr, btn) {
  const state = await getAppState();
  const entries = await getEntriesForDate(dateStr);
  entries.sort((a, b) => b.startTime - a.startTime);

  const records = await Promise.all(
    entries.map(async (e) => {
      const project = e.projectId ? await getProject(e.projectId) : null;
      const label = e.labelId ? await getLabel(e.labelId) : null;
      const duration = e.endTime != null ? e.endTime - e.startTime : 0;
      return {
        duration: formatDecimalHours(duration),
        project: project ? project.name : e.projectId ? "Deleted Project" : "",
        description: e.description,
        label: label ? label.name : "",
      };
    }),
  );

  const output = renderTemplate(state.exportTemplate, {
    date: dateStr,
    records,
  });
  const ok = await copyToClipboard(output.trim());
  if (btn) {
    const cls = ok ? "history__copy-btn--copied" : "history__copy-btn--error";
    btn.innerHTML = CHECK_SVG;
    btn.classList.add(cls);
    setTimeout(() => {
      btn.innerHTML = CLIPBOARD_SVG;
      btn.classList.remove(cls);
    }, 1500);
  }
}

export function resetHistory() {
  loadedDates = 0;
}
