import "./style.css";
import { getAppState } from "./db/app-state.js";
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
    <nav class="nav">
      <a href="#/" class="nav__brand">ToggleQuack</a>
      <div class="nav__links">
        <a href="#/" class="nav__link" data-nav="tracker">Tracker</a>
        <a href="#/settings" class="nav__link" data-nav="settings">Settings</a>
      </div>
    </nav>
    <main class="main" id="main"></main>
  `;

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

    document.addEventListener("timer-changed", async () => {
      await renderHistory(main.querySelector("[data-history]"));
    });
  };

  const renderSettingsPage = async () => {
    updateNav("settings");
    clearTimerInterval();
    await renderSettings(main);
  };

  registerRoute("#/", renderTracker);
  registerRoute("#/settings", renderSettingsPage);
  initRouter();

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

function updateNav(active) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.classList.toggle("nav__link--active", link.dataset.nav === active);
  });
}

init();
