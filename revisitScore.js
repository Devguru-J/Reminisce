(function (global) {
  const DAY_MS = 24 * 60 * 60 * 1000;

  function daysBetween(ts, now) {
    if (!ts) {
      return 0;
    }
    return Math.max(0, (now - ts) / DAY_MS);
  }

  function calcRecentTagBoost(item, allItems, now) {
    const itemTags = new Set(item.tags || []);
    if (itemTags.size === 0) {
      return 0;
    }

    const hasRecentMatch = allItems.some((other) => {
      if (other.id === item.id) {
        return false;
      }
      if (!other.savedAt || now - other.savedAt > 7 * DAY_MS) {
        return false;
      }
      return (other.tags || []).some((tag) => itemTags.has(tag));
    });

    return hasRecentMatch ? 10 : 0;
  }

  function calculate(item, allItems, now = Date.now()) {
    const daysSinceSaved = daysBetween(item.savedAt, now);
    const neverOpened = !item.lastOpenedAt;
    const daysSinceLastOpen = neverOpened ? 0 : daysBetween(item.lastOpenedAt, now);
    const recentTagInterestBoost = calcRecentTagBoost(item, allItems, now);

    const score =
      daysSinceSaved * 0.6 +
      (item.starred ? 15 : 0) +
      (neverOpened ? 20 : 0) +
      daysSinceLastOpen * 0.8 +
      recentTagInterestBoost;

    return Number(score.toFixed(2));
  }

  function recalculate(items, now = Date.now()) {
    return items.map((item) => ({
      ...item,
      revisitScore: calculate(item, items, now)
    }));
  }

  global.ReminiceRevisitScore = {
    calculate,
    recalculate
  };
})(typeof self !== "undefined" ? self : window);
