import "./style.css";
import { getAppState, setAppState } from "./db/app-state.js";
import { registerRoute, initRouter } from "./lib/router.js";
import { onBroadcast } from "./lib/broadcast.js";
import { renderTimer, clearTimerInterval } from "./components/timer.js";
import { renderHistory } from "./components/history.js";
import { renderSettings } from "./components/settings.js";

async function init() {
  const state = await getAppState();
  document.documentElement.setAttribute("data-theme", state.theme);

  const app = document.querySelector("#app");
  app.innerHTML = `
    <a href="#/" class="app-logo" id="app-logo" title="ToggleQuack">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="14" cy="22" rx="11" ry="7" fill="var(--accent)"/>
        <circle cx="24" cy="12" r="5" fill="var(--accent)"/>
        <path d="M28.5 11.5 L32 13 L28.5 14.5 Z" fill="#c9a000"/>
        <circle cx="25.5" cy="11" r="1.2" fill="rgba(0,0,0,0.55)"/>
      </svg>
    </a>
    <div class="corner-btns">
      <button class="theme-btn" id="theme-btn" title="${state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}">
        ${themeIcon(state.theme)}
      </button>
      <a href="#/settings" class="settings-btn" id="settings-btn" title="Settings">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </a>
    </div>
    <main class="main" id="main"></main>
  `;

  document.getElementById("theme-btn").addEventListener("click", async () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    await setAppState({ theme: next });
    const btn = document.getElementById("theme-btn");
    btn.innerHTML = themeIcon(next);
    btn.title =
      next === "dark" ? "Switch to light mode" : "Switch to dark mode";
  });

  const main = document.getElementById("main");

  const renderTracker = async () => {
    updateNav("tracker");
    clearTimerInterval();
    main.innerHTML = `
      <div data-timer></div>
      <div data-history></div>
    `;
    await renderTimer(main.querySelector("[data-timer]"));
    await renderHistory(main.querySelector("[data-history]"));
  };

  const renderSettingsPage = async () => {
    updateNav("settings");
    clearTimerInterval();
    await renderSettings(main);
  };

  registerRoute("#/", renderTracker);
  registerRoute("#/settings", renderSettingsPage);
  initRouter();

  document.addEventListener("timer-changed", async () => {
    const historyContainer = main.querySelector("[data-history]");
    if (historyContainer) {
      await renderHistory(historyContainer);
    }
  });

  // Multi-tab sync
  onBroadcast(async (msg) => {
    const hash = window.location.hash || "#/";
    if (hash === "#/") {
      clearTimerInterval();
      await renderTimer(main.querySelector("[data-timer]"));
      if (
        msg.type === "TIMER_STOPPED" ||
        msg.type === "TIMER_STARTED" ||
        msg.type === "DATA_CHANGED"
      ) {
        await renderHistory(main.querySelector("[data-history]"));
      }
    } else if (hash === "#/settings" && msg.type === "DATA_CHANGED") {
      await renderSettings(main);
    }
  });
}

function themeIcon(theme) {
  if (theme === "dark") {
    // sun — click to go light
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>`;
  }
  // moon — click to go dark
  return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>`;
}

function updateNav(active) {
  const btn = document.getElementById("settings-btn");
  if (!btn) return;
  const onSettings = active === "settings";
  btn.classList.toggle("settings-btn--active", onSettings);
  btn.href = onSettings ? "#/" : "#/settings";
  btn.title = onSettings ? "Back to tracker" : "Settings";
}

init();
