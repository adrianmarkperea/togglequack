import {
  getActiveProjects,
  createProject,
  updateProject,
} from "../db/projects.js";

const FOLDER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>
</svg>`;

export async function renderProjectPicker(container, { selected, onChange }) {
  const projects = await getActiveProjects();
  const selectedProject = projects.find((p) => p.id === selected);

  container.innerHTML = `
    <div class="picker--icon">
      <button class="picker__icon-btn ${selectedProject ? "picker__icon-btn--active" : ""}" data-picker-toggle="project" title="Select project">
        ${
          selectedProject
            ? `<span class="picker__color-dot" style="background:${selectedProject.color}"></span><span class="picker__selected-name">${escapeHtml(selectedProject.name)}</span>`
            : FOLDER_SVG
        }
      </button>
      <div class="picker__dropdown" data-picker-dropdown="project" style="display:none">
        <input class="picker__search" type="search" placeholder="Search projects..." data-picker-search />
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
        <button class="picker__dropdown-item picker__dropdown-item--create" data-picker-create>
          <span class="picker__create-plus">+</span><span class="picker__create-label">Create project</span>
        </button>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector("[data-picker-toggle='project']");
  const dropdown = container.querySelector("[data-picker-dropdown='project']");
  const searchInput = container.querySelector("[data-picker-search]");

  const closeOnOutside = (e) => {
    if (!container.contains(e.target)) {
      dropdown.style.display = "none";
      document.removeEventListener("click", closeOnOutside);
    }
  };

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = dropdown.style.display !== "none";
    document.querySelectorAll("[data-picker-dropdown]").forEach((d) => {
      if (d !== dropdown) d.style.display = "none";
    });
    dropdown.style.display = isOpen ? "none" : "block";
    if (!isOpen) {
      searchInput.focus();
      document.addEventListener("click", closeOnOutside);
    } else {
      document.removeEventListener("click", closeOnOutside);
    }
  });

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase();
    dropdown.querySelectorAll("[data-picker-value]").forEach((item) => {
      if (item.dataset.pickerValue === "") return; // always show "No project"
      const name = item.textContent.trim().toLowerCase();
      item.style.display = name.includes(query) ? "" : "none";
    });
  });

  dropdown.addEventListener("click", (e) => {
    const item = e.target.closest("[data-picker-value]");
    if (item) {
      const id = item.dataset.pickerValue;
      dropdown.style.display = "none";
      onChange(id || null);
      renderProjectPicker(container, { selected: id, onChange });
      return;
    }

    const createBtn = e.target.closest("[data-picker-create]");
    if (createBtn) {
      dropdown.style.display = "none";
      openCreateProjectModal((id) => {
        onChange(id);
        renderProjectPicker(container, { selected: id, onChange });
      });
    }
  });
}

export function openCreateProjectModal(onCreated) {
  const randomColor = () =>
    "#" +
    Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, "0");

  const color = randomColor();

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <button class="modal__header-action modal__header-action--cancel" data-create-cancel>Cancel</button>
        <span class="modal__title">NEW PROJECT</span>
        <button class="modal__header-action" data-create-add>Add</button>
      </div>
      <div class="modal__body">
        <div class="create-project__row">
          <input class="create-project__name-input" type="text" placeholder="Project Name" data-create-name />
          <div class="create-project__color-wrapper">
            <button class="create-project__color-btn" data-create-color-btn style="background:${color}"></button>
            <input type="color" value="${color}" data-create-color-input class="create-project__color-input" />
          </div>
        </div>
        <p class="picker__form-error" data-create-error style="display:none"></p>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const nameInput = overlay.querySelector("[data-create-name]");
  const colorBtn = overlay.querySelector("[data-create-color-btn]");
  const colorInput = overlay.querySelector("[data-create-color-input]");

  const errorEl = overlay.querySelector("[data-create-error]");

  nameInput.focus();

  nameInput.addEventListener("input", () => {
    errorEl.style.display = "none";
  });

  colorBtn.addEventListener("click", () => colorInput.click());
  colorInput.addEventListener("input", () => {
    colorBtn.style.background = colorInput.value;
  });

  const close = () => overlay.remove();

  const add = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    try {
      const id = await createProject({ name, color: colorInput.value });
      close();
      onCreated(id);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = "block";
    }
  };

  overlay
    .querySelector("[data-create-cancel]")
    .addEventListener("click", close);
  overlay.querySelector("[data-create-add]").addEventListener("click", add);

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") add();
    if (e.key === "Escape") close();
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") close();
    },
    { once: true },
  );
}

export function openEditProjectModal(item, { onUpdated }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <button class="modal__header-action modal__header-action--cancel" data-create-cancel>Cancel</button>
        <span class="modal__title">EDIT PROJECT</span>
        <button class="modal__header-action" data-create-add>Save</button>
      </div>
      <div class="modal__body">
        <div class="create-project__row">
          <input class="create-project__name-input" type="text" placeholder="Project Name" data-create-name value="${escapeHtml(item.name)}" />
          <div class="create-project__color-wrapper">
            <button class="create-project__color-btn" data-create-color-btn style="background:${item.color}"></button>
            <input type="color" value="${item.color}" data-create-color-input class="create-project__color-input" />
          </div>
        </div>
        <p class="picker__form-error" data-create-error style="display:none"></p>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const nameInput = overlay.querySelector("[data-create-name]");
  const colorBtn = overlay.querySelector("[data-create-color-btn]");
  const colorInput = overlay.querySelector("[data-create-color-input]");
  const errorEl = overlay.querySelector("[data-create-error]");

  nameInput.focus();
  nameInput.select();

  nameInput.addEventListener("input", () => {
    errorEl.style.display = "none";
  });
  colorBtn.addEventListener("click", () => colorInput.click());
  colorInput.addEventListener("input", () => {
    colorBtn.style.background = colorInput.value;
  });

  const close = () => overlay.remove();

  const save = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    try {
      await updateProject(item.id, { name, color: colorInput.value });
      close();
      onUpdated();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = "block";
    }
  };

  overlay
    .querySelector("[data-create-cancel]")
    .addEventListener("click", close);
  overlay.querySelector("[data-create-add]").addEventListener("click", save);
  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") save();
    if (e.key === "Escape") close();
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") close();
    },
    { once: true },
  );
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
