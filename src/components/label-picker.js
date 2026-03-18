import { getActiveLabels, createLabel, updateLabel } from "../db/labels.js";

const TAG_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/>
  <line x1="7" y1="7" x2="7.01" y2="7"/>
</svg>`;

export async function renderLabelPicker(container, { selected, onChange }) {
  const labels = await getActiveLabels();
  const selectedLabel = labels.find((l) => l.id === selected);

  container.innerHTML = `
    <div class="picker--icon">
      <button class="picker__icon-btn ${selectedLabel ? "picker__icon-btn--active picker__icon-btn--label-active" : ""}" data-picker-toggle="label" title="Select label">
        ${TAG_SVG}
        ${selectedLabel ? `<span class="picker__selected-name">${escapeHtml(selectedLabel.name)}</span>` : ""}
      </button>
      <div class="picker__dropdown" data-picker-dropdown="label" style="display:none">
        <button class="picker__dropdown-item ${!selected ? "picker__dropdown-item--selected" : ""}" data-picker-value="">No label</button>
        ${labels
          .map(
            (l) => `
          <button class="picker__dropdown-item ${l.id === selected ? "picker__dropdown-item--selected" : ""}" data-picker-value="${l.id}">
            ${escapeHtml(l.name)}
          </button>
        `,
          )
          .join("")}
        <button class="picker__dropdown-item picker__dropdown-item--create" data-picker-create>
          <span class="picker__create-plus">+</span><span class="picker__create-label">Create new label</span>
        </button>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector("[data-picker-toggle='label']");
  const dropdown = container.querySelector("[data-picker-dropdown='label']");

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
      document.addEventListener("click", closeOnOutside);
    } else {
      document.removeEventListener("click", closeOnOutside);
    }
  });

  dropdown.addEventListener("click", (e) => {
    const item = e.target.closest("[data-picker-value]");
    if (item) {
      const id = item.dataset.pickerValue;
      dropdown.style.display = "none";
      onChange(id || null);
      renderLabelPicker(container, { selected: id || null, onChange });
      return;
    }

    const createBtn = e.target.closest("[data-picker-create]");
    if (createBtn) {
      dropdown.style.display = "none";
      openCreateLabelModal((id) => {
        onChange(id);
        renderLabelPicker(container, { selected: id, onChange });
      });
    }
  });
}

export function openCreateLabelModal(onCreated) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <button class="modal__header-action modal__header-action--cancel" data-create-cancel>Cancel</button>
        <span class="modal__title">NEW LABEL</span>
        <button class="modal__header-action" data-create-add>Add</button>
      </div>
      <div class="modal__body">
        <input class="create-project__name-input" type="text" placeholder="Label Name" data-create-name />
        <p class="picker__form-error" data-create-error style="display:none"></p>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const nameInput = overlay.querySelector("[data-create-name]");
  const errorEl = overlay.querySelector("[data-create-error]");

  nameInput.focus();

  nameInput.addEventListener("input", () => {
    errorEl.style.display = "none";
  });

  const close = () => overlay.remove();

  const add = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    try {
      const id = await createLabel({ name });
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

export function openEditLabelModal(item, { onUpdated }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <button class="modal__header-action modal__header-action--cancel" data-create-cancel>Cancel</button>
        <span class="modal__title">EDIT LABEL</span>
        <button class="modal__header-action" data-create-add>Save</button>
      </div>
      <div class="modal__body">
        <input class="create-project__name-input" type="text" placeholder="Label Name" data-create-name value="${escapeHtml(item.name)}" />
        <p class="picker__form-error" data-create-error style="display:none"></p>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const nameInput = overlay.querySelector("[data-create-name]");
  const errorEl = overlay.querySelector("[data-create-error]");

  nameInput.focus();
  nameInput.select();

  nameInput.addEventListener("input", () => {
    errorEl.style.display = "none";
  });

  const close = () => overlay.remove();

  const save = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    try {
      await updateLabel(item.id, { name });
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
