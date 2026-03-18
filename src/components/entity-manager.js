let activeMenu = null;
let outsideClickHandler = null;

function closeContextMenu() {
  if (activeMenu) {
    activeMenu.remove();
    activeMenu = null;
  }
  if (outsideClickHandler) {
    document.removeEventListener("click", outsideClickHandler);
    outsideClickHandler = null;
  }
}

function openContextMenu(
  triggerBtn,
  { id, isArchived, item, onEdit, onDelete, onToggleArchive },
) {
  closeContextMenu();

  const menu = document.createElement("div");
  menu.className = "entity-manager__context-menu";
  menu.innerHTML = `
    <button class="entity-manager__context-menu-item" data-cm-edit>Edit</button>
    <button class="entity-manager__context-menu-item" data-cm-archive>${isArchived ? "Unarchive" : "Archive"}</button>
    <button class="entity-manager__context-menu-item entity-manager__context-menu-item--danger" data-cm-delete>Delete</button>
  `;

  document.body.appendChild(menu);
  activeMenu = menu;

  const rect = triggerBtn.getBoundingClientRect();
  const menuWidth = 160;
  let left = rect.left;
  if (left + menuWidth > window.innerWidth) {
    left = rect.right - menuWidth;
  }
  menu.style.top = `${rect.bottom + 4}px`;
  menu.style.left = `${left}px`;

  menu.querySelector("[data-cm-edit]").addEventListener("click", () => {
    closeContextMenu();
    onEdit(item);
  });

  menu.querySelector("[data-cm-archive]").addEventListener("click", () => {
    closeContextMenu();
    onToggleArchive(id, !isArchived);
  });

  menu.querySelector("[data-cm-delete]").addEventListener("click", () => {
    closeContextMenu();
    openDeleteConfirmModal(item, { isArchived, onDelete, onToggleArchive });
  });

  outsideClickHandler = (e) => {
    if (!menu.contains(e.target)) closeContextMenu();
  };
  setTimeout(() => document.addEventListener("click", outsideClickHandler), 0);
}

function openDeleteConfirmModal(
  item,
  { isArchived, onDelete, onToggleArchive },
) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <button class="modal__header-action modal__header-action--cancel" data-del-cancel>Cancel</button>
        <span class="modal__title">DELETE</span>
        <span></span>
      </div>
      <div class="modal__body">
        <p class="delete-confirm__warning">
          Deleting is permanent — historical entries will show a fallback name.
          Consider archiving instead: archived items are hidden from new entries but kept in reports.
        </p>
        <div class="delete-confirm__actions">
          ${!isArchived ? `<button class="btn btn--ghost" data-del-archive>Archive instead</button>` : ""}
          <button class="btn delete-confirm__delete-btn" data-del-confirm>Delete anyway</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();

  overlay.querySelector("[data-del-cancel]").addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  const archiveBtn = overlay.querySelector("[data-del-archive]");
  if (archiveBtn) {
    archiveBtn.addEventListener("click", () => {
      onToggleArchive(item.id, true);
      close();
    });
  }

  overlay.querySelector("[data-del-confirm]").addEventListener("click", () => {
    onDelete(item.id);
    close();
  });
}

export function renderEntityManager(
  container,
  {
    title,
    entityLabel,
    items,
    showColor = false,
    onAdd,
    onEdit,
    onDelete,
    onToggleArchive,
  },
) {
  const itemsMap = new Map(items.map((i) => [i.id, i]));
  const active = items.filter((i) => !i.archived);
  const archived = items.filter((i) => i.archived);

  container.innerHTML = `
    <div class="entity-manager">
      <div class="entity-manager__header">
        <h3 class="entity-manager__title">${title}</h3>
        <button class="btn btn--small entity-manager__new-btn" data-em-add>+ New ${entityLabel}</button>
      </div>
      <ul class="entity-manager__list">
        ${active.map((i) => entityRow(i, showColor, false)).join("")}
        ${archived.length ? '<li class="entity-manager__divider">Archived</li>' : ""}
        ${archived.map((i) => entityRow(i, showColor, true)).join("")}
      </ul>
    </div>
  `;

  container.querySelector("[data-em-add]").addEventListener("click", () => {
    onAdd();
  });

  container.querySelectorAll("[data-em-menu]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.emMenu;
      const item = itemsMap.get(id);
      const isArchived = item ? item.archived : false;
      openContextMenu(btn, {
        id,
        isArchived,
        item,
        onEdit,
        onDelete,
        onToggleArchive,
      });
    });
  });
}

function entityRow(item, showColor, isArchived) {
  return `
    <li class="entity-manager__item ${isArchived ? "entity-manager__item--archived" : ""}" data-item-id="${item.id}">
      ${showColor ? `<span class="entity-manager__bullet" style="background:${item.color || "#888"}"></span>` : ""}
      <span class="entity-manager__name">${escapeHtml(item.name)}</span>
      <button class="btn btn--icon entity-manager__menu-btn" data-em-menu="${item.id}">&#8943;</button>
    </li>
  `;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
