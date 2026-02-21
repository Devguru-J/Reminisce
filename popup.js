(function () {
  const state = {
    tab: "today",
    items: [],
    query: "",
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

  async function loadItems() {
    const res = await sendMessage({ type: "REMINICE_GET_ITEMS" });
    state.items = res.items || [];
    render();
  }

  function filteredItems() {
    let items = [...state.items];

    if (state.query.trim()) {
      items = items.filter((item) => ReminiceUtils.matchSearch(item, state.query));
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

      card.innerHTML = `
        ${thumb ? `<img class="thumb" src="${escapeAttr(thumb)}" alt="thumbnail" />` : `<div class="thumb"></div>`}
        <div class="content">
          <div class="title" title="${escapeAttr(item.title)}">${escapeHtml(item.title || "Untitled")}</div>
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

      gridEl.appendChild(card);
    }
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
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(text) {
    return escapeHtml(text).replace(/`/g, "");
  }

  wireEvents();
  loadItems().catch(() => {
    emptyStateEl.hidden = false;
  });
})();
