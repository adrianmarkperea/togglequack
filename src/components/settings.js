import { getAppState, setAppState } from "../db/app-state.js";
import { db } from "../db/database.js";
import {
  getAllProjects,
  createProject,
  updateProject,
  deleteProject,
  getActiveProjects,
} from "../db/projects.js";
import {
  getAllLabels,
  createLabel,
  updateLabel,
  deleteLabel,
} from "../db/labels.js";
import { renderEntityManager } from "./entity-manager.js";
import { renderTemplateEditor } from "./template-editor.js";
import { showToast } from "./toast.js";

export async function renderSettings(container) {
  container.innerHTML = `
    <div class="settings">
      <h2 class="settings__title">Settings</h2>
      <div data-template-editor></div>
      <hr class="settings__divider" />
      <div data-project-manager></div>
      <hr class="settings__divider" />
      <div data-label-manager></div>
      <hr class="settings__divider" />
      <div class="settings__section">
        <h3>Default Project</h3>
        <select class="picker__select" data-default-project>
          <option value="">None</option>
        </select>
      </div>
      <hr class="settings__divider" />
      <div class="settings__section">
        <h3>Theme</h3>
        <div class="settings__theme-toggle">
          <button class="btn btn--small" data-theme="light">Light</button>
          <button class="btn btn--small" data-theme="dark">Dark</button>
        </div>
      </div>
      <hr class="settings__divider" />
      <div class="settings__section">
        <h3>Data Management</h3>
        <div class="settings__data-actions">
          <button class="btn btn--small" data-export>Export JSON</button>
          <label class="btn btn--small btn--ghost">
            Import JSON
            <input type="file" accept=".json" data-import style="display:none" />
          </label>
        </div>
      </div>
    </div>
  `;

  // Template editor
  await renderTemplateEditor(container.querySelector("[data-template-editor]"));

  // Project manager
  const refreshProjects = async () => {
    const projects = await getAllProjects();
    renderEntityManager(container.querySelector("[data-project-manager]"), {
      title: "Projects",
      items: projects,
      showColor: true,
      onAdd: async ({ name, color }) => {
        await createProject({ name, color });
        await refreshProjects();
      },
      onUpdate: async (id, changes) => {
        await updateProject(id, changes);
        await refreshProjects();
      },
      onDelete: async (id) => {
        await deleteProject(id);
        await refreshProjects();
      },
      onToggleArchive: async (id, archive) => {
        await updateProject(id, { archived: archive });
        await refreshProjects();
      },
    });
  };
  await refreshProjects();

  // Label manager
  const refreshLabels = async () => {
    const labels = await getAllLabels();
    renderEntityManager(container.querySelector("[data-label-manager]"), {
      title: "Labels",
      items: labels,
      showColor: false,
      onAdd: async ({ name }) => {
        await createLabel({ name });
        await refreshLabels();
      },
      onUpdate: async (id, changes) => {
        await updateLabel(id, changes);
        await refreshLabels();
      },
      onDelete: async (id) => {
        await deleteLabel(id);
        await refreshLabels();
      },
      onToggleArchive: async (id, archive) => {
        await updateLabel(id, { archived: archive });
        await refreshLabels();
      },
    });
  };
  await refreshLabels();

  // Default project
  const defaultSelect = container.querySelector("[data-default-project]");
  const projects = await getActiveProjects();
  const state = await getAppState();
  projects.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    if (p.id === state.defaultProjectId) opt.selected = true;
    defaultSelect.appendChild(opt);
  });
  defaultSelect.addEventListener("change", async () => {
    await setAppState({ defaultProjectId: defaultSelect.value || null });
  });

  // Theme
  container.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const theme = btn.dataset.theme;
      document.documentElement.setAttribute("data-theme", theme);
      await setAppState({ theme });
    });
  });

  // Export
  container
    .querySelector("[data-export]")
    .addEventListener("click", async () => {
      const data = {
        projects: await db.projects.toArray(),
        labels: await db.labels.toArray(),
        timeEntries: await db.timeEntries.toArray(),
        appState: await db.appState.toArray(),
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `togglequack-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Data exported!");
    });

  // Import
  container
    .querySelector("[data-import]")
    .addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!confirm("This will overwrite all existing data. Continue?")) {
        e.target.value = "";
        return;
      }
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await db.transaction(
          "rw",
          db.projects,
          db.labels,
          db.timeEntries,
          db.appState,
          async () => {
            await db.projects.clear();
            await db.labels.clear();
            await db.timeEntries.clear();
            await db.appState.clear();
            if (data.projects) await db.projects.bulkAdd(data.projects);
            if (data.labels) await db.labels.bulkAdd(data.labels);
            if (data.timeEntries)
              await db.timeEntries.bulkAdd(data.timeEntries);
            if (data.appState) await db.appState.bulkAdd(data.appState);
          },
        );
        showToast("Data imported!");
        await renderSettings(container);
      } catch (err) {
        showToast("Import failed: " + err.message);
      }
      e.target.value = "";
    });
}
