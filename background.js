importScripts("utils.js", "storage.js", "revisitScore.js");

const MENU_ID = "reminice-save";

function computeMetadataFallback(tab) {
  const domain = ReminiceUtils.getDomain(tab.url || "");
  const title = ReminiceUtils.cleanTitle(tab.title || tab.url || "Untitled");
  const tags = ReminiceUtils.inferTags({
    url: tab.url || "",
    domain,
    title,
    description: ""
  });
  return {
    title,
    description: "",
    image: null,
    favicon: ReminiceUtils.domainFavicon(tab.url || ""),
    domain,
    tags,
    collection: ReminiceUtils.suggestCollection({ domain, tags }),
    readingTime: 3
  };
}

function sanitizeMeta(tab, meta) {
  const fallback = computeMetadataFallback(tab);
  const domain = meta.domain || fallback.domain;
  const title = ReminiceUtils.cleanTitle(meta.title || fallback.title);
  const tags = meta.tags && meta.tags.length
    ? meta.tags
    : ReminiceUtils.inferTags({
        url: tab.url || "",
        domain,
        title,
        description: meta.description || ""
      });

  return {
    title,
    description: meta.description || fallback.description,
    image: meta.image || null,
    favicon: meta.favicon || fallback.favicon,
    domain,
    tags,
    collection: meta.collection || ReminiceUtils.suggestCollection({ domain, tags }),
    readingTime: Number(meta.readingTime) > 0 ? Number(meta.readingTime) : fallback.readingTime
  };
}

async function rebuildScoresAndPersist() {
  const items = await ReminiceStorage.getAllItems();
  const rescored = ReminiceRevisitScore.recalculate(items);
  await ReminiceStorage.setAllItems(rescored);
  return rescored;
}

async function saveItemFromTab(tab, payload = {}) {
  const now = Date.now();
  const normalizedUrl = ReminiceUtils.normalizeUrl(tab.url || "");
  const id = ReminiceUtils.makeItemId(normalizedUrl);
  const cleanedMeta = sanitizeMeta(tab, payload.metadata || {});
  const targetCollection = (cleanedMeta.collection || "Reading Queue").trim();
  await ReminiceStorage.addCollection(targetCollection);

  const item = {
    id,
    url: normalizedUrl,
    title: cleanedMeta.title,
    description: cleanedMeta.description,
    image: cleanedMeta.image,
    favicon: cleanedMeta.favicon,
    domain: cleanedMeta.domain,
    tags: cleanedMeta.tags,
    collection: targetCollection,
    note: payload.note || "",
    readingTime: cleanedMeta.readingTime,
    savedAt: now,
    lastOpenedAt: null,
    starred: Boolean(payload.starred),
    revisitScore: 0
  };

  const result = await ReminiceStorage.upsertItem(item);
  const rescored = await rebuildScoresAndPersist();
  const latest = rescored.find((x) => x.id === id) || result.item;
  return { item: latest, existed: result.existed };
}

function getActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs && tabs[0] ? tabs[0] : null);
    });
  });
}

function requestMetaFromTab(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { type: "REMINICE_GET_METADATA" }, (response) => {
      if (chrome.runtime.lastError) {
        resolve(null);
        return;
      }
      resolve(response && response.metadata ? response.metadata : null);
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Save to Reminisce",
    contexts: ["page"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab || !tab.id) {
    return;
  }
  chrome.tabs.sendMessage(tab.id, { type: "REMINICE_TRIGGER_SAVE_OVERLAY" });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message.type === "REMINICE_GET_COLLECTIONS") {
      const collections = await ReminiceStorage.getCollections();
      sendResponse({ ok: true, collections });
      return;
    }

    if (message.type === "REMINICE_ADD_COLLECTION") {
      const collections = await ReminiceStorage.addCollection(message.name);
      sendResponse({ ok: true, collections });
      return;
    }

    if (message.type === "REMINICE_DELETE_COLLECTION") {
      const deletedName = String(message.name || "").trim();
      const collections = await ReminiceStorage.deleteCollection(deletedName);
      const fallback = collections.includes("Reading Queue") ? "Reading Queue" : collections[0];

      // If deleted collection was in use, move those items to a valid fallback.
      const items = await ReminiceStorage.getAllItems();
      let changed = false;
      for (const item of items) {
        if ((item.collection || "").toLowerCase() === deletedName.toLowerCase()) {
          item.collection = fallback;
          changed = true;
        }
      }
      if (changed) {
        await ReminiceStorage.setAllItems(items);
      }
      sendResponse({ ok: true, collections, fallback });
      return;
    }

    if (message.type === "REMINICE_UPDATE_ITEM_FIELDS") {
      const id = String(message.id || "");
      const patch = message.patch || {};
      if (!id) {
        sendResponse({ ok: false, error: "Missing id" });
        return;
      }
      if (typeof patch.collection === "string" && patch.collection.trim()) {
        await ReminiceStorage.addCollection(patch.collection);
      }
      const updated = await ReminiceStorage.updateItemFields(id, patch);
      if (!updated) {
        sendResponse({ ok: false, error: "Not found" });
        return;
      }
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, items: rescored, item: rescored.find((x) => x.id === id) || updated });
      return;
    }

    if (message.type === "REMINICE_SAVE_PAGE") {
      const tab = sender.tab || (await getActiveTab());
      if (!tab || !tab.url) {
        sendResponse({ ok: false, error: "No active tab" });
        return;
      }
      const result = await saveItemFromTab(tab, message.payload || {});
      sendResponse({ ok: true, ...result });
      return;
    }

    if (message.type === "REMINICE_SAVE_ACTIVE_FROM_POPUP") {
      const tab = await getActiveTab();
      if (!tab || !tab.id || !tab.url) {
        sendResponse({ ok: false, error: "No active tab" });
        return;
      }
      const tabMeta = await requestMetaFromTab(tab.id);
      const result = await saveItemFromTab(tab, {
        note: message.note || "",
        starred: Boolean(message.starred),
        metadata: tabMeta || {}
      });
      sendResponse({ ok: true, ...result });
      return;
    }

    if (message.type === "REMINICE_GET_ITEMS") {
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, items: rescored });
      return;
    }

    if (message.type === "REMINICE_TOGGLE_STAR") {
      const updated = await ReminiceStorage.toggleStar(message.id);
      if (!updated) {
        sendResponse({ ok: false, error: "Not found" });
        return;
      }
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, items: rescored });
      return;
    }

    if (message.type === "REMINICE_DELETE_ITEM") {
      const deleted = await ReminiceStorage.deleteItem(message.id);
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, deleted, items: rescored });
      return;
    }

    if (message.type === "REMINICE_RESTORE_ITEM") {
      if (message.item) {
        await ReminiceStorage.upsertItem(message.item);
      }
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, items: rescored });
      return;
    }

    if (message.type === "REMINICE_MARK_OPENED") {
      await ReminiceStorage.markOpened(message.id, Date.now());
      const rescored = await rebuildScoresAndPersist();
      sendResponse({ ok: true, items: rescored });
      return;
    }

    sendResponse({ ok: false, error: "Unknown message type" });
  })().catch((error) => {
    sendResponse({ ok: false, error: error.message || String(error) });
  });

  return true;
});
