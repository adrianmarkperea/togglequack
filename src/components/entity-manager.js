export function renderEntityManager(
  container,
  {
    title,
    items,
    onAdd,
    onUpdate,
    onDelete,
    onToggleArchive,
    showColor = false,
  },
) {
  const active = items.filter((i) => !i.archived);
  const archived = items.filter((i) => i.archived);

  container.innerHTML = `
    <div class="entity-manager">
      <h3 class="entity-manager__title">${title}</h3>
      <div class="entity-manager__add">
        <input class="entity-manager__input" type="text" placeholder="New name..." data-new-name />
        ${showColor ? '<input class="entity-manager__color" type="color" value="#F5C518" data-new-color />' : ""}
        <button class="btn btn--small" data-add>Add</button>
        <p class="entity-manager__error" data-error style="display:none"></p>
      </div>
      <ul class="entity-manager__list">
        ${active.map((i) => entityRow(i, showColor, false)).join("")}
        ${archived.length ? '<li class="entity-manager__divider">Archived</li>' : ""}
        ${archived.map((i) => entityRow(i, showColor, true)).join("")}
      </ul>
    </div>
  `;

  const errorEl = container.querySelector("[data-error]");
  const nameInput = container.querySelector("[data-new-name]");

  nameInput.addEventListener("input", () => {
    errorEl.style.display = "none";
  });

  container.querySelector("[data-add]").addEventListener("click", async () => {
    const name = nameInput.value.trim();
    if (!name) return;
    const color = showColor
      ? container.querySelector("[data-new-color]").value
      : undefined;
    try {
      await onAdd({ name, color });
      nameInput.value = "";
      errorEl.style.display = "none";
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = "block";
    }
  });

  container.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === "archive" || action === "unarchive") {
      await onToggleArchive(id, action === "archive");
    } else if (action === "delete") {
      if (
        confirm(
          "Delete this item? Entries referencing it will show a fallback name.",
        )
      ) {
        await onDelete(id);
      }
    } else if (action === "edit") {
      const li = btn.closest("li");
      const nameSpan = li.querySelector("[data-name]");
      const current = nameSpan.textContent;
      const input = document.createElement("input");
      input.type = "text";
      input.value = current;
      input.className = "entity-manager__input";
      nameSpan.textContent = "";
      nameSpan.appendChild(input);
      input.focus();
      input.select();

      const save = async () => {
        const val = input.value.trim();
        if (val && val !== current) {
          const changes = { name: val };
          if (showColor) {
            const colorInput = li.querySelector("[data-entity-color]");
            if (colorInput) changes.color = colorInput.value;
          }
          try {
            await onUpdate(id, changes);
          } catch (err) {
            nameSpan.textContent = current;
            errorEl.textContent = err.message;
            errorEl.style.display = "block";
          }
        } else {
          nameSpan.textContent = current;
        }
      };
      input.addEventListener("blur", save);
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") input.blur();
        if (ev.key === "Escape") nameSpan.textContent = current;
      });
    }
  });
}

function entityRow(item, showColor, isArchived) {
  return `
    <li class="entity-manager__item ${isArchived ? "entity-manager__item--archived" : ""}">
      ${showColor ? `<input type="color" value="${item.color || "#888"}" data-entity-color data-id="${item.id}" class="entity-manager__color entity-manager__color--swatch" />` : ""}
      <span class="entity-manager__name" data-name>${escapeHtml(item.name)}</span>
      <div class="entity-manager__actions">
        <button class="btn btn--icon" data-action="edit" data-id="${item.id}" title="Edit">&#9998;</button>
        <button class="btn btn--icon" data-action="${isArchived ? "unarchive" : "archive"}" data-id="${item.id}" title="${isArchived ? "Unarchive" : "Archive"}">
          ${isArchived ? "&#x21A9;" : "&#x1F4E6;"}
        </button>
        <button class="btn btn--icon btn--danger" data-action="delete" data-id="${item.id}" title="Delete">&#x2715;</button>
      </div>
    </li>
  `;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
