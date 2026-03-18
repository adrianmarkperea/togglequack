import { getActiveProjects, createProject } from "../db/projects.js";

const FOLDER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>
</svg>`;

export async function renderProjectPicker(container, { selected, onChange }) {
  const projects = await getActiveProjects();
  const selectedProject = projects.find((p) => p.id === selected);

  container.innerHTML = `
    <div class="picker--icon">
      <button class="picker__icon-btn ${selectedProject ? "picker__icon-btn--active" : ""}" data-picker-toggle="project" title="Select project">
        ${FOLDER_SVG}
        ${selectedProject ? `<span class="picker__selected-name">${escapeHtml(selectedProject.name)}</span>` : ""}
      </button>
      <div class="picker__dropdown" data-picker-dropdown="project" style="display:none">
        <button class="picker__dropdown-item" data-picker-value="">No project</button>
        ${projects
          .map(
            (p) => `
          <button class="picker__dropdown-item ${p.id === selected ? "picker__dropdown-item--selected" : ""}" data-picker-value="${p.id}">
            <span class="picker__color-dot" style="background:${p.color}"></span>
            ${escapeHtml(p.name)}
          </button>
        `,
          )
          .join("")}
        <button class="picker__dropdown-item picker__dropdown-item--create" data-picker-create>+ Create new project</button>
      </div>
      <div class="picker__new-form" data-new-project style="display:none">
        <input class="picker__input" type="text" placeholder="Project name" data-new-project-name />
        <input class="picker__color" type="color" value="#F5C518" data-new-project-color />
        <button class="btn btn--small" data-new-project-save>Add</button>
        <button class="btn btn--small btn--ghost" data-new-project-cancel>Cancel</button>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector("[data-picker-toggle='project']");
  const dropdown = container.querySelector("[data-picker-dropdown='project']");
  const newSection = container.querySelector("[data-new-project]");
  const nameInput = container.querySelector("[data-new-project-name]");
  const colorInput = container.querySelector("[data-new-project-color]");

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = dropdown.style.display !== "none";
    dropdown.style.display = isOpen ? "none" : "block";
    if (isOpen) newSection.style.display = "none";
  });

  // Item selection
  dropdown.addEventListener("click", (e) => {
    const item = e.target.closest("[data-picker-value]");
    if (item) {
      const id = item.dataset.pickerValue;
      dropdown.style.display = "none";
      newSection.style.display = "none";
      onChange(id || null);
      renderProjectPicker(container, { selected: id, onChange });
      return;
    }

    const createBtn = e.target.closest("[data-picker-create]");
    if (createBtn) {
      dropdown.style.display = "none";
      newSection.style.display = "flex";
      nameInput.focus();
    }
  });

  container
    .querySelector("[data-new-project-save]")
    .addEventListener("click", async () => {
      const name = nameInput.value.trim();
      if (!name) return;
      const id = await createProject({ name, color: colorInput.value });
      newSection.style.display = "none";
      await renderProjectPicker(container, { selected: id, onChange });
      onChange(id);
    });

  container
    .querySelector("[data-new-project-cancel]")
    .addEventListener("click", () => {
      newSection.style.display = "none";
    });

  // Close on outside click
  const closeOnOutside = (e) => {
    if (!container.contains(e.target)) {
      dropdown.style.display = "none";
      newSection.style.display = "none";
      document.removeEventListener("click", closeOnOutside);
    }
  };
  document.addEventListener("click", closeOnOutside);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
