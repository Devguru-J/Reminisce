(function (global) {
  const STORAGE_KEY = "reminice_items";
  const COLLECTIONS_KEY = "reminice_collections";
  const DEFAULT_COLLECTIONS = ["Reading Queue", "Watch later", "Dev", "Inspiration", "Articles"];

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

  function normalizeCollectionName(name) {
    return String(name || "").trim().replace(/\s+/g, " ");
  }

  function uniqueCollections(input) {
    const seen = new Set();
    const out = [];
    for (const name of input || []) {
      const normalized = normalizeCollectionName(name);
      if (!normalized) {
        continue;
      }
      const key = normalized.toLowerCase();
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      out.push(normalized);
    }
    return out;
  }

  function getCollectionsRaw() {
    return new Promise((resolve) => {
      chrome.storage.local.get([COLLECTIONS_KEY], (res) => {
        resolve(Array.isArray(res[COLLECTIONS_KEY]) ? res[COLLECTIONS_KEY] : null);
      });
    });
  }

  function setCollectionsRaw(collections) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [COLLECTIONS_KEY]: collections }, () => resolve());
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

  async function updateItemFields(id, patch) {
    const byId = await getRaw();
    const current = byId[id];
    if (!current) {
      return null;
    }

    const next = { ...current };
    if (Object.prototype.hasOwnProperty.call(patch, "collection")) {
      const collection = normalizeCollectionName(patch.collection);
      if (collection) {
        next.collection = collection;
      }
    }
    if (Object.prototype.hasOwnProperty.call(patch, "note")) {
      next.note = String(patch.note || "");
    }

    byId[id] = next;
    await setRaw(byId);
    return next;
  }

  async function getCollections() {
    const stored = await getCollectionsRaw();
    if (!stored) {
      return DEFAULT_COLLECTIONS.slice();
    }
    const merged = uniqueCollections([...DEFAULT_COLLECTIONS, ...stored]);
    return merged.length ? merged : DEFAULT_COLLECTIONS.slice();
  }

  async function setCollections(collections) {
    const safe = uniqueCollections(collections);
    const next = safe.length ? safe : DEFAULT_COLLECTIONS.slice();
    await setCollectionsRaw(next);
    return next;
  }

  async function addCollection(name) {
    const normalized = normalizeCollectionName(name);
    if (!normalized) {
      return getCollections();
    }
    const existing = await getCollections();
    const next = uniqueCollections([...existing, normalized]);
    await setCollectionsRaw(next);
    return next;
  }

  async function deleteCollection(name) {
    const normalized = normalizeCollectionName(name);
    const existing = await getCollections();
    const next = existing.filter((x) => x.toLowerCase() !== normalized.toLowerCase());
    await setCollectionsRaw(next.length ? next : DEFAULT_COLLECTIONS.slice());
    return next.length ? next : DEFAULT_COLLECTIONS.slice();
  }

  async function normalizeItemCollections(fallbackCollection) {
    const byId = await getRaw();
    const fallback = normalizeCollectionName(fallbackCollection) || "Reading Queue";
    let changed = false;
    Object.keys(byId).forEach((id) => {
      const current = normalizeCollectionName(byId[id].collection);
      if (!current) {
        byId[id].collection = fallback;
        changed = true;
      }
    });
    if (changed) {
      await setRaw(byId);
    }
    return Object.values(byId);
  }

  global.ReminiceStorage = {
    addCollection,
    deleteItem,
    deleteCollection,
    getAllItems,
    getCollections,
    getItem,
    getItemsById,
    markOpened,
    normalizeItemCollections,
    searchItems,
    setCollections,
    setAllItems,
    toggleStar,
    updateItemFields,
    upsertItem
  };
})(typeof self !== "undefined" ? self : window);
