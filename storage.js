(function (global) {
  const STORAGE_KEY = "reminice_items";

  function getRaw() {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (res) => {
        const items = res[STORAGE_KEY] || {};
        resolve(items);
      });
    });
  }

  function setRaw(itemsById) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: itemsById }, () => resolve());
    });
  }

  async function getItemsById() {
    return getRaw();
  }

  async function getAllItems() {
    const byId = await getRaw();
    return Object.values(byId);
  }

  async function setAllItems(items) {
    const byId = {};
    for (const item of items) {
      byId[item.id] = item;
    }
    await setRaw(byId);
    return items;
  }

  async function getItem(id) {
    const byId = await getRaw();
    return byId[id] || null;
  }

  async function upsertItem(item) {
    const byId = await getRaw();
    const existing = byId[item.id];
    const merged = existing
      ? {
          ...existing,
          ...item,
          savedAt: existing.savedAt,
          note: item.note !== undefined && item.note !== "" ? item.note : existing.note || "",
          tags: Array.from(new Set([...(item.tags || []), ...(existing.tags || [])])).slice(0, 8)
        }
      : item;

    byId[item.id] = merged;
    await setRaw(byId);
    return { item: merged, existed: Boolean(existing) };
  }

  async function deleteItem(id) {
    const byId = await getRaw();
    const deleted = byId[id] || null;
    delete byId[id];
    await setRaw(byId);
    return deleted;
  }

  async function markOpened(id, timestamp) {
    const byId = await getRaw();
    if (!byId[id]) {
      return null;
    }
    byId[id].lastOpenedAt = timestamp || Date.now();
    await setRaw(byId);
    return byId[id];
  }

  async function toggleStar(id) {
    const byId = await getRaw();
    if (!byId[id]) {
      return null;
    }
    byId[id].starred = !byId[id].starred;
    await setRaw(byId);
    return byId[id];
  }

  async function searchItems(query) {
    const all = await getAllItems();
    return all.filter((item) => ReminiceUtils.matchSearch(item, query));
  }

  global.ReminiceStorage = {
    deleteItem,
    getAllItems,
    getItem,
    getItemsById,
    markOpened,
    searchItems,
    setAllItems,
    toggleStar,
    upsertItem
  };
})(typeof self !== "undefined" ? self : window);
