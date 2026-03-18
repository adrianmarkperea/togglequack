import { getActiveLabels, createLabel } from "../db/labels.js";

const TAG_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/>
  <line x1="7" y1="7" x2="7.01" y2="7"/>
</svg>`;

export async function renderLabelPicker(container, { selected, onChange }) {
  const labels = await getActiveLabels();
  const selectedLabel = labels.find((l) => l.id === selected);

  container.innerHTML = `
    <div class="picker--icon">
      <button class="picker__icon-btn ${selectedLabel ? "picker__icon-btn--active" : ""}" data-picker-toggle="label" title="Select label">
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
        <button class="picker__dropdown-item picker__dropdown-item--create" data-picker-create>+ Create new label</button>
      </div>
      <div class="picker__new-form" data-new-label style="display:none">
        <input class="picker__input" type="text" placeholder="Label name" data-new-label-name />
        <button class="btn btn--small" data-new-label-save>Add</button>
        <button class="btn btn--small btn--ghost" data-new-label-cancel>Cancel</button>
        <p class="picker__form-error" data-label-error style="display:none"></p>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector("[data-picker-toggle='label']");
  const dropdown = container.querySelector("[data-picker-dropdown='label']");
  const newSection = container.querySelector("[data-new-label]");
  const nameInput = container.querySelector("[data-new-label-name]");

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
      renderLabelPicker(container, { selected: id || null, onChange });
      return;
    }

    const createBtn = e.target.closest("[data-picker-create]");
    if (createBtn) {
      dropdown.style.display = "none";
      newSection.style.display = "flex";
      nameInput.focus();
    }
  });

  const labelErrorEl = container.querySelector("[data-label-error]");

  nameInput.addEventListener("input", () => {
    labelErrorEl.style.display = "none";
  });

  container
    .querySelector("[data-new-label-save]")
    .addEventListener("click", async () => {
      const name = nameInput.value.trim();
      if (!name) return;
      try {
        const id = await createLabel({ name });
        newSection.style.display = "none";
        await renderLabelPicker(container, { selected: id, onChange });
        onChange(id);
      } catch (err) {
        labelErrorEl.textContent = err.message;
        labelErrorEl.style.display = "block";
      }
    });

  container
    .querySelector("[data-new-label-cancel]")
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
