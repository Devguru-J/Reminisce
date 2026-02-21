(function (global) {
  const TRACKING_PARAMS = new Set([
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "fbclid",
    "ref",
    "source"
  ]);

  const NEWS_DOMAINS = [
    "nytimes.com",
    "bbc.com",
    "cnn.com",
    "wsj.com",
    "theguardian.com",
    "reuters.com",
    "bloomberg.com"
  ];

  function normalizeUrl(rawUrl) {
    try {
      const url = new URL(rawUrl);
      url.hash = "";

      const kept = [];
      for (const [key, value] of url.searchParams.entries()) {
        const lower = key.toLowerCase();
        if (!TRACKING_PARAMS.has(lower) && !lower.startsWith("utm_")) {
          kept.push([key, value]);
        }
      }
      kept.sort((a, b) => a[0].localeCompare(b[0]));
      url.search = "";
      for (const [key, value] of kept) {
        url.searchParams.append(key, value);
      }

      if ((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443")) {
        url.port = "";
      }

      if (url.pathname !== "/") {
        url.pathname = url.pathname.replace(/\/$/, "");
      }

      return url.toString();
    } catch (err) {
      return rawUrl;
    }
  }

  function stableHash(input) {
    let hash = 5381;
    for (let i = 0; i < input.length; i += 1) {
      hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
    }
    return `r_${(hash >>> 0).toString(16)}`;
  }

  function makeItemId(url) {
    return stableHash(normalizeUrl(url));
  }

  function getDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (err) {
      return "";
    }
  }

  function cleanTitle(title) {
    if (!title) {
      return "Untitled";
    }
    const separators = [" | ", " - ", " — ", " :: "];
    for (const sep of separators) {
      if (title.includes(sep)) {
        const parts = title.split(sep).map((p) => p.trim()).filter(Boolean);
        if (parts.length > 1) {
          const first = parts[0];
          if (first.length >= 8) {
            return first;
          }
        }
      }
    }
    return title.trim();
  }

  function stripTags(text) {
    return (text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function estimateReadingTime(text) {
    const cleaned = stripTags(text);
    const words = cleaned ? cleaned.split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(words / 200));
  }

  function inferTags({ url = "", domain = "", title = "", description = "" }) {
    const haystack = `${url} ${domain} ${title} ${description}`.toLowerCase();
    const tags = new Set();

    if (haystack.includes("github")) {
      tags.add("dev");
      tags.add("code");
    }
    if (haystack.includes("medium")) {
      tags.add("article");
      tags.add("learning");
    }
    if (haystack.includes("youtube") || haystack.includes("youtu.be")) {
      tags.add("video");
    }
    if (haystack.includes("figma")) {
      tags.add("design");
      tags.add("inspiration");
    }
    if (NEWS_DOMAINS.some((d) => domain.endsWith(d))) {
      tags.add("news");
    }

    if (/tutorial|guide|how to|deep dive/i.test(haystack)) {
      tags.add("learning");
    }
    if (/product|ux|ui|design/i.test(haystack)) {
      tags.add("design");
    }
    if (/ai|machine learning|llm|gpt/i.test(haystack)) {
      tags.add("ai");
    }

    if (tags.size === 0) {
      tags.add("reading");
    }

    return Array.from(tags).slice(0, 5);
  }

  function suggestCollection({ domain = "", tags = [] }) {
    const tagSet = new Set(tags);
    if (domain.includes("youtube") || tagSet.has("video")) {
      return "Watch later";
    }
    if (domain.includes("github") || tagSet.has("dev") || tagSet.has("code")) {
      return "Dev";
    }
    if (domain.includes("figma") || tagSet.has("design") || tagSet.has("inspiration")) {
      return "Inspiration";
    }
    if (tagSet.has("news")) {
      return "Articles";
    }
    return "Reading Queue";
  }

  function domainFavicon(url) {
    try {
      const host = new URL(url).origin;
      return `${host}/favicon.ico`;
    } catch (err) {
      return null;
    }
  }

  function includesRelativeTimeKeyword(query, timestamp) {
    const q = query.toLowerCase();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const ageDays = (now - timestamp) / day;

    if (q.includes("today") && ageDays <= 1) {
      return true;
    }
    if (q.includes("yesterday") && ageDays > 1 && ageDays <= 2) {
      return true;
    }
    if (q.includes("last week") && ageDays <= 14 && ageDays > 7) {
      return true;
    }
    if (q.includes("this week") && ageDays <= 7) {
      return true;
    }
    if (q.includes("last month") && ageDays <= 60 && ageDays > 30) {
      return true;
    }

    return false;
  }

  function matchSearch(item, query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      return true;
    }

    const joined = [
      item.title,
      item.domain,
      (item.tags || []).join(" "),
      item.note || "",
      item.collection || ""
    ]
      .join(" ")
      .toLowerCase();

    return joined.includes(q) || includesRelativeTimeKeyword(q, item.savedAt || 0);
  }

  global.ReminiceUtils = {
    cleanTitle,
    domainFavicon,
    estimateReadingTime,
    getDomain,
    inferTags,
    makeItemId,
    matchSearch,
    normalizeUrl,
    stableHash,
    suggestCollection
  };
})(typeof self !== "undefined" ? self : window);
