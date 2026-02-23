(function () {
  const BTN_HOST_ID = "reminice-floating-btn-host";
  const OVERLAY_HOST_ID = "reminice-save-overlay-host";

  function getPageMetadata() {
    const url = location.href;
    const domain = ReminiceUtils.getDomain(url);
    const title = ReminiceUtils.cleanTitle(document.title || "Untitled");
    const description =
      document.querySelector('meta[name="description"]')?.content ||
      document.querySelector('meta[property="og:description"]')?.content ||
      "";
    const image = document.querySelector('meta[property="og:image"]')?.content || null;
    const favicon =
      document.querySelector('link[rel="icon"]')?.href ||
      document.querySelector('link[rel="shortcut icon"]')?.href ||
      ReminiceUtils.domainFavicon(url);

    const tags = ReminiceUtils.inferTags({ url, domain, title, description });
    const collection = ReminiceUtils.suggestCollection({ domain, tags });
    const textSample = (document.body?.innerText || "").slice(0, 50000);
    const readingTime = ReminiceUtils.estimateReadingTime(textSample || title);

    return {
      url,
      domain,
      title,
      description,
      image,
      favicon,
      tags,
      collection,
      readingTime
    };
  }

  function removeNodeById(id) {
    const node = document.getElementById(id);
    if (node) {
      node.remove();
    }
  }

  function injectFloatingButton() {
    if (document.getElementById(BTN_HOST_ID)) {
      return;
    }

    const host = document.createElement("div");
    host.id = BTN_HOST_ID;
    host.style.position = "fixed";
    host.style.bottom = "18px";
    host.style.right = "18px";
    host.style.zIndex = "2147483646";

    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        .btn {
          font-family: ui-sans-serif, -apple-system, Segoe UI, sans-serif;
          border: none;
          border-radius: 999px;
          padding: 10px 14px;
          cursor: pointer;
          background: linear-gradient(135deg, #0f172a, #1e293b);
          color: #fff;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
          font-size: 12px;
          font-weight: 700;
        }
        .btn:hover { transform: translateY(-1px); }
      </style>
      <button class="btn" title="Save to Reminisce">Save to Reminisce</button>
    `;

    shadow.querySelector(".btn")?.addEventListener("click", () => openSaveOverlay());
    document.documentElement.appendChild(host);
  }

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

  async function getCollections() {
    try {
      const res = await sendMessage({ type: "REMINICE_GET_COLLECTIONS" });
      return Array.isArray(res.collections) ? res.collections : [];
    } catch (err) {
      return ["Reading Queue", "Watch later", "Dev", "Inspiration", "Articles"];
    }
  }

  function populateCollectionOptions(select, collections, preferred) {
    if (!select) {
      return;
    }
    select.innerHTML = "";
    for (const name of collections) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    }
    if (!collections.includes(preferred)) {
      const option = document.createElement("option");
      option.value = preferred;
      option.textContent = preferred;
      select.appendChild(option);
    }
    select.value = preferred;
  }

  async function openSaveOverlay() {
    removeNodeById(OVERLAY_HOST_ID);

    const metadata = getPageMetadata();
    const collections = await getCollections();
    let selectedCollection = metadata.collection;
    let note = "";
    let starred = false;

    const host = document.createElement("div");
    host.id = OVERLAY_HOST_ID;
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.zIndex = "2147483647";

    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        .backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.25);
          display: flex;
          align-items: flex-start;
          justify-content: flex-end;
          padding: 24px;
          box-sizing: border-box;
          font-family: ui-sans-serif, -apple-system, Segoe UI, sans-serif;
        }
        .card {
          width: min(360px, 92vw);
          background: #fff;
          color: #111827;
          border-radius: 14px;
          box-shadow: 0 14px 36px rgba(2, 6, 23, 0.2);
          border: 1px solid #e5e7eb;
          padding: 14px;
          animation: rise .15s ease-out;
        }
        @keyframes rise { from { opacity: 0; transform: translateY(6px);} to { opacity: 1; transform: translateY(0);} }
        h3 {
          margin: 0 0 12px;
          font-size: 16px;
          color: #065f46;
        }
        .meta { font-size: 12px; color: #6b7280; margin-bottom: 8px; }
        .tag-wrap { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0 12px; }
        .tag {
          background: #eef2ff;
          color: #3730a3;
          border-radius: 999px;
          padding: 4px 8px;
          font-size: 11px;
          font-weight: 700;
        }
        label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px; color: #374151; }
        select, textarea {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          padding: 8px;
          font-size: 12px;
          box-sizing: border-box;
          font-family: inherit;
          margin-bottom: 10px;
          background: #fff;
          color: #111827;
        }
        textarea { min-height: 66px; resize: vertical; }
        .row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
          font-size: 12px;
          color: #111827;
        }
        .actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
        }
        button {
          border: none;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 12px;
          cursor: pointer;
          font-weight: 700;
        }
        .cancel {
          background: #f3f4f6;
          color: #111827;
        }
        .save {
          background: #0f766e;
          color: #fff;
        }
        .hint { font-size: 11px; color: #6b7280; margin-top: 6px; }
      </style>
      <div class="backdrop">
        <div class="card" role="dialog" aria-label="Save to Reminisce" aria-modal="true">
          <h3>Saved to Reminisce ✓</h3>
          <div class="meta">${escapeHtml(metadata.title)}</div>

          <label>Auto Tags</label>
          <div class="tag-wrap" id="tags"></div>

          <label for="collection">Collection</label>
          <select id="collection"></select>

          <div class="row" style="gap:8px;justify-content:unset;">
            <input id="newCollection" type="text" placeholder="New collection" style="flex:1;border:1px solid #d1d5db;border-radius:8px;padding:8px;font-size:12px;" />
            <button id="addCollection" class="cancel" type="button">Add</button>
          </div>

          <div class="row">
            <span>☆ Favorite</span>
            <input id="star" type="checkbox" aria-label="Favorite" />
          </div>

          <label for="note">Add note...</label>
          <textarea id="note" placeholder="What should future-you remember?"></textarea>

          <div class="actions">
            <button class="cancel" id="cancel">Cancel</button>
            <button class="save" id="save">Save</button>
          </div>
          <div class="hint">Enter to save, ESC to close</div>
        </div>
      </div>
    `;

    const tagWrap = shadow.getElementById("tags");
    metadata.tags.forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "tag";
      chip.textContent = tag;
      tagWrap?.appendChild(chip);
    });

    const collectionSelect = shadow.getElementById("collection");
    populateCollectionOptions(collectionSelect, collections, selectedCollection);
    collectionSelect?.addEventListener("change", (e) => {
      selectedCollection = e.target.value;
    });

    async function addCollectionFromInput() {
      const input = shadow.getElementById("newCollection");
      const name = String(input?.value || "").trim();
      if (!name) {
        return false;
      }
      try {
        const res = await sendMessage({ type: "REMINICE_ADD_COLLECTION", name });
        const next = Array.isArray(res.collections) ? res.collections : collections;
        selectedCollection = name;
        populateCollectionOptions(collectionSelect, next, selectedCollection);
        input.value = "";
        return true;
      } catch (err) {
        // no-op in page context; keep save flow uninterrupted
        return false;
      }
    }

    shadow.getElementById("addCollection")?.addEventListener("click", async () => {
      await addCollectionFromInput();
    });

    shadow.getElementById("newCollection")?.addEventListener("keydown", async (event) => {
      if (event.key !== "Enter") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      await addCollectionFromInput();
    });

    shadow.getElementById("note")?.addEventListener("input", (e) => {
      note = e.target.value;
    });

    shadow.getElementById("star")?.addEventListener("change", (e) => {
      starred = e.target.checked;
    });

    function closeOverlay() {
      removeNodeById(OVERLAY_HOST_ID);
      document.removeEventListener("mousedown", outsideListener, true);
      document.removeEventListener("keydown", keyListener, true);
    }

    function outsideListener(event) {
      const path = event.composedPath();
      if (!path.includes(host)) {
        closeOverlay();
      }
    }

    function keyListener(event) {
      const activeId = event.target && event.target.id ? event.target.id : "";
      if (event.key === "Enter" && activeId === "newCollection") {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlay();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        submit();
      }
    }

    function submit() {
      const payload = {
        note: String(note || "").trim(),
        starred,
        metadata: {
          ...metadata,
          collection: selectedCollection,
          tags: metadata.tags
        }
      };

      sendMessage({ type: "REMINICE_SAVE_PAGE", payload })
        .then(() => closeOverlay())
        .catch(() => closeOverlay());
    }

    shadow.getElementById("cancel")?.addEventListener("click", closeOverlay);
    shadow.getElementById("save")?.addEventListener("click", submit);

    document.addEventListener("mousedown", outsideListener, true);
    document.addEventListener("keydown", keyListener, true);

    document.documentElement.appendChild(host);
    shadow.getElementById("note")?.focus();
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "REMINICE_TRIGGER_SAVE_OVERLAY") {
      openSaveOverlay();
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "REMINICE_GET_METADATA") {
      sendResponse({ ok: true, metadata: getPageMetadata() });
      return;
    }
  });

  injectFloatingButton();
})();
