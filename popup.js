(function () {
  const state = {
    tab: "today",
    items: [],
    collections: [],
    query: "",
    collectionFilter: "",
    collectionsPanelOpen: false,
    lastDeleted: null,
    undoTimer: null
  };

  const sectionTitles = {
    today: "Today to revisit",
    queue: "Queue (never opened)",
    library: "Memory Library",
    starred: "Starred memories"
  };

  const gridEl = document.getElementById("grid");
  const itemCountEl = document.getElementById("itemCount");
  const sectionTitleEl = document.getElementById("sectionTitle");
  const emptyStateEl = document.getElementById("emptyState");
  const tabsEl = document.getElementById("tabs");
  const searchInputEl = document.getElementById("searchInput");
  const saveCurrentBtn = document.getElementById("saveCurrent");
  const toastEl = document.getElementById("toast");
  const collectionFilterEl = document.getElementById("collectionFilter");
  const toggleCollectionsEl = document.getElementById("toggleCollections");
  const collectionsPanelEl = document.getElementById("collectionsPanel");
  const newCollectionInputEl = document.getElementById("newCollectionInput");
  const createCollectionBtnEl = document.getElementById("createCollectionBtn");
  const collectionsListEl = document.getElementById("collectionsList");

  let lastToastActionTs = 0;

  function sendMessage(payload) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(payload, (res) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!res || !res.ok) {
          reject(new Error((res && res.error) || "Unknown error"));
          return;
        }
        resolve(res);
      });
    });
  }

  function getClosestFromTarget(target, selector) {
    if (!target) {
      return null;
    }
    const element = target instanceof Element ? target : target.parentElement;
    if (!element || typeof element.closest !== "function") {
      return null;
    }
    return element.closest(selector);
  }

  function eventPathHasId(event, id) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (const node of path) {
      if (node && node.id === id) {
        return true;
      }
    }
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) {
      return false;
    }
    return Boolean(target.closest && target.closest(`#${id}`));
  }

  async function loadCollections() {
    const res = await sendMessage({ type: "REMINICE_GET_COLLECTIONS" });
    state.collections = res.collections || [];
    if (state.collectionFilter && !state.collections.includes(state.collectionFilter)) {
      state.collectionFilter = "";
    }
    renderCollectionFilter();
    renderCollectionsPanel();
  }

  async function loadItems() {
    const res = await sendMessage({ type: "REMINICE_GET_ITEMS" });
    state.items = res.items || [];
    render();
  }

  async function loadAll() {
    await Promise.all([loadCollections(), loadItems()]);
  }

  function renderCollectionFilter() {
    if (!collectionFilterEl) {
      return;
    }
    const prev = state.collectionFilter;
    collectionFilterEl.innerHTML = '<option value="">All collections</option>';
    for (const collection of state.collections) {
      const opt = document.createElement("option");
      opt.value = collection;
      opt.textContent = collection;
      collectionFilterEl.appendChild(opt);
    }
    if (prev && state.collections.includes(prev)) {
      collectionFilterEl.value = prev;
    } else {
      collectionFilterEl.value = "";
      state.collectionFilter = "";
    }
  }

  function renderCollectionsPanel() {
    if (!collectionsPanelEl || !collectionsListEl) {
      return;
    }
    collectionsPanelEl.hidden = !state.collectionsPanelOpen;
    collectionsListEl.innerHTML = "";

    if (!state.collections.length) {
      const empty = document.createElement("div");
      empty.className = "collectionItem";
      empty.textContent = "No collections yet";
      collectionsListEl.appendChild(empty);
      return;
    }

    for (const name of state.collections) {
      const row = document.createElement("div");
      row.className = "collectionItem";

      const label = document.createElement("span");
      label.textContent = name;

      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Delete";
      del.setAttribute("data-collection-delete", name);

      row.appendChild(label);
      row.appendChild(del);
      collectionsListEl.appendChild(row);
    }
  }

  function filteredItems() {
    let items = [...state.items];

    if (state.query.trim()) {
      items = items.filter((item) => ReminiceUtils.matchSearch(item, state.query));
    }

    if (state.collectionFilter) {
      items = items.filter((item) => (item.collection || "") === state.collectionFilter);
    }

    if (state.tab === "today") {
      items.sort((a, b) => (b.revisitScore || 0) - (a.revisitScore || 0));
    }

    if (state.tab === "queue") {
      items = items.filter((x) => !x.lastOpenedAt);
      items.sort((a, b) => (b.revisitScore || 0) - (a.revisitScore || 0));
    }

    if (state.tab === "library") {
      items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    }

    if (state.tab === "starred") {
      items = items.filter((x) => x.starred);
      items.sort((a, b) => (b.revisitScore || 0) - (a.revisitScore || 0));
    }

    return items;
  }

  function render() {
    const items = filteredItems();
    sectionTitleEl.textContent = sectionTitles[state.tab];
    itemCountEl.textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;

    gridEl.innerHTML = "";
    emptyStateEl.hidden = items.length !== 0;

    for (const item of items) {
      const card = document.createElement("article");
      card.className = "card";
      card.setAttribute("data-id", item.id);

      const thumb = item.image || item.favicon || "";
      const currentCollection = item.collection || "Reading Queue";
      const collectionOptions = buildCollectionOptions(currentCollection);

      card.innerHTML = `
        ${thumb ? `<img class="thumb" src="${escapeAttr(thumb)}" alt="thumbnail" />` : `<div class="thumb"></div>`}
        <div class="content">
          <div class="title" title="${escapeAttr(item.title)}">${escapeHtml(item.title || "Untitled")}</div>
          <div class="collectionRow">
            <label class="collectionLabel" for="collection-${escapeAttr(item.id)}">Collection</label>
            <select id="collection-${escapeAttr(item.id)}" class="collectionSelect" data-action="change-collection">
              ${collectionOptions}
            </select>
          </div>
          <div class="meta">
            <span>${escapeHtml(item.domain || "")}</span>
            <span>${Math.max(1, Number(item.readingTime) || 1)} min</span>
          </div>
          <div class="controls">
            <button class="iconBtn ${item.starred ? "active" : ""}" data-action="star">☆ Star</button>
            <button class="iconBtn" data-action="delete">Delete</button>
          </div>
        </div>
      `;

      card.addEventListener("click", () => openItem(item));
      card.querySelector('[data-action="star"]')?.addEventListener("click", (event) => {
        event.stopPropagation();
        onToggleStar(item.id);
      });
      card.querySelector('[data-action="delete"]')?.addEventListener("click", (event) => {
        event.stopPropagation();
        onDelete(item.id);
      });
      card.querySelector('[data-action="change-collection"]')?.addEventListener("change", (event) => {
        event.stopPropagation();
        onChangeCollection(item.id, event.target.value);
      });
      card.querySelector('[data-action="change-collection"]')?.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      card.querySelector('[data-action="change-collection"]')?.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });

      gridEl.appendChild(card);
    }
  }

  function buildCollectionOptions(selectedCollection) {
    const source = state.collections.includes(selectedCollection)
      ? state.collections
      : [...state.collections, selectedCollection];
    return source
      .map((name) => {
        const selected = name === selectedCollection ? " selected" : "";
        return `<option value="${escapeAttr(name)}"${selected}>${escapeHtml(name)}</option>`;
      })
      .join("");
  }

  async function openItem(item) {
    await sendMessage({ type: "REMINICE_MARK_OPENED", id: item.id });
    chrome.tabs.create({ url: item.url });
    await loadItems();
  }

  async function onToggleStar(id) {
    const res = await sendMessage({ type: "REMINICE_TOGGLE_STAR", id });
    state.items = res.items || [];
    render();
  }

  async function onChangeCollection(id, collection) {
    const target = String(collection || "").trim();
    if (!target) {
      return;
    }
    const res = await sendMessage({
      type: "REMINICE_UPDATE_ITEM_FIELDS",
      id,
      patch: { collection: target }
    });
    state.items = res.items || state.items;
    if (!state.collections.includes(target)) {
      state.collections = [...state.collections, target];
      renderCollectionFilter();
      renderCollectionsPanel();
    }
    render();
  }

  async function onDelete(id) {
    const res = await sendMessage({ type: "REMINICE_DELETE_ITEM", id });
    state.items = res.items || [];
    state.lastDeleted = res.deleted || null;
    render();
    if (!state.lastDeleted) {
      hideToast();
      return;
    }
    showUndoToast();
  }

  function showUndoToast() {
    if (!state.lastDeleted) {
      hideToast();
      return;
    }
    toastEl.hidden = false;
    if (state.undoTimer) {
      clearTimeout(state.undoTimer);
    }
    state.undoTimer = setTimeout(() => {
      hideToast();
    }, 5000);
  }

  function hideToast() {
    toastEl.hidden = true;
    state.lastDeleted = null;
    if (state.undoTimer) {
      clearTimeout(state.undoTimer);
      state.undoTimer = null;
    }
  }

  async function undoDelete() {
    if (!state.lastDeleted) {
      hideToast();
      return;
    }
    try {
      const res = await sendMessage({ type: "REMINICE_RESTORE_ITEM", item: state.lastDeleted });
      state.items = res.items || [];
      hideToast();
      render();
    } catch (err) {
      hideToast();
    }
  }

  async function createCollection() {
    const name = String(newCollectionInputEl?.value || "").trim();
    if (!name) {
      return;
    }
    const res = await sendMessage({ type: "REMINICE_ADD_COLLECTION", name });
    state.collections = res.collections || state.collections;
    newCollectionInputEl.value = "";
    renderCollectionFilter();
    renderCollectionsPanel();
  }

  async function deleteCollection(name) {
    const normalized = String(name || "").trim();
    if (!normalized) {
      return;
    }
    const res = await sendMessage({ type: "REMINICE_DELETE_COLLECTION", name: normalized });
    state.collections = res.collections || state.collections;
    if (state.collectionFilter && !state.collections.includes(state.collectionFilter)) {
      state.collectionFilter = "";
    }
    renderCollectionFilter();
    renderCollectionsPanel();
    await loadItems();
  }

  async function saveCurrentPage() {
    saveCurrentBtn.disabled = true;
    const prev = saveCurrentBtn.textContent;
    saveCurrentBtn.textContent = "Saving...";

    try {
      await sendMessage({ type: "REMINICE_SAVE_ACTIVE_FROM_POPUP" });
      saveCurrentBtn.textContent = "Saved";
      await loadItems();
      setTimeout(() => {
        saveCurrentBtn.textContent = prev;
        saveCurrentBtn.disabled = false;
      }, 900);
    } catch (err) {
      saveCurrentBtn.textContent = "Retry";
      saveCurrentBtn.disabled = false;
    }
  }

  function wireEvents() {
    tabsEl.addEventListener("click", (e) => {
      const btn = getClosestFromTarget(e.target, "button[data-tab]");
      if (!btn) {
        return;
      }
      state.tab = btn.dataset.tab;
      for (const b of tabsEl.querySelectorAll("button")) {
        b.classList.toggle("active", b === btn);
      }
      render();
    });

    searchInputEl.addEventListener("input", (e) => {
      state.query = e.target.value || "";
      render();
    });

    collectionFilterEl?.addEventListener("change", (e) => {
      state.collectionFilter = e.target.value || "";
      render();
    });

    toggleCollectionsEl?.addEventListener("click", () => {
      state.collectionsPanelOpen = !state.collectionsPanelOpen;
      renderCollectionsPanel();
    });

    createCollectionBtnEl?.addEventListener("click", createCollection);
    newCollectionInputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        createCollection();
      }
    });

    collectionsListEl?.addEventListener("click", (e) => {
      const btn = getClosestFromTarget(e.target, "button[data-collection-delete]");
      if (!btn) {
        return;
      }
      const name = btn.getAttribute("data-collection-delete");
      deleteCollection(name).catch(() => {});
    });

    saveCurrentBtn.addEventListener("click", saveCurrentPage);
    const handleToastAction = (e) => {
      if (toastEl.hidden) {
        return false;
      }
      if (eventPathHasId(e, "undoDelete")) {
        e.preventDefault();
        e.stopPropagation();
        lastToastActionTs = Date.now();
        undoDelete();
        return true;
      }
      if (eventPathHasId(e, "dismissToast")) {
        e.preventDefault();
        e.stopPropagation();
        lastToastActionTs = Date.now();
        hideToast();
        return true;
      }
      return false;
    };

    document.addEventListener("pointerdown", handleToastAction, true);

    document.addEventListener(
      "click",
      (e) => {
        if (Date.now() - lastToastActionTs < 350) {
          return;
        }
        handleToastAction(e);
      },
      true
    );
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(text) {
    return escapeHtml(text).replace(/`/g, "");
  }

  wireEvents();
  loadAll().catch(() => {
    emptyStateEl.hidden = false;
  });
})();
