(function (root) {
  const DEFAULT_DOMAINS = [
    "chatgpt.com",
    "chat.openai.com",
    "gemini.google.com",
    "instagram.com",
    "mail.google.com"
  ];

  const DEFAULT_SETTINGS = {
    enabled: true,
    unlockMinutes: 15,
    matchThreshold: 0.5,
    protectedDomains: DEFAULT_DOMAINS
  };

  function normalizeDomain(input) {
    return String(input || "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/^www\./, "");
  }

  function getMatchingDomain(urlString, protectedDomains) {
    let parsed;
    try {
      parsed = new URL(urlString);
    } catch {
      return null;
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    for (const raw of protectedDomains || []) {
      const domain = normalizeDomain(raw);
      if (!domain) continue;
      if (host === domain || host.endsWith("." + domain)) {
        return domain;
      }
    }
    return null;
  }

  async function getSettings() {
    const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
    return {
      enabled: Boolean(stored.enabled),
      unlockMinutes: Number(stored.unlockMinutes) >= 0 ? Number(stored.unlockMinutes) : 15,
      matchThreshold: Number(stored.matchThreshold) || 0.5,
      protectedDomains: Array.isArray(stored.protectedDomains)
        ? stored.protectedDomains
        : DEFAULT_DOMAINS
    };
  }

  async function getFaceDescriptors() {
    const { faceDescriptors } = await chrome.storage.local.get({ faceDescriptors: [] });
    return Array.isArray(faceDescriptors) ? faceDescriptors : [];
  }

  async function isDomainUnlocked(domain) {
    const { unlockedDomains } = await chrome.storage.session.get({ unlockedDomains: {} });
    const expiresAt = unlockedDomains[domain];
    if (!expiresAt) return false;
    if (expiresAt === "session") return true;
    return Date.now() < Number(expiresAt);
  }

  async function unlockDomain(domain, unlockMinutes) {
    const { unlockedDomains } = await chrome.storage.session.get({ unlockedDomains: {} });
    const value = unlockMinutes === 0 ? "session" : Date.now() + unlockMinutes * 60 * 1000;
    unlockedDomains[domain] = value;
    await chrome.storage.session.set({ unlockedDomains });
  }

  async function lockAllDomains() {
    await chrome.storage.session.set({ unlockedDomains: {} });
  }

  root.NotAuthorised = {
    DEFAULT_DOMAINS,
    DEFAULT_SETTINGS,
    normalizeDomain,
    getMatchingDomain,
    getSettings,
    getFaceDescriptors,
    isDomainUnlocked,
    unlockDomain,
    lockAllDomains
  };
})(globalThis);
