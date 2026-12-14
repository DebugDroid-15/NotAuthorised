importScripts("config.js");

const {
  DEFAULT_SETTINGS,
  normalizeDomain,
  getSettings,
  getFaceDescriptors,
  unlockDomain
} = globalThis.NotAuthorised;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getValidUnlockedMap() {
  const { unlockedDomains } = await chrome.storage.session.get({ unlockedDomains: {} });
  const now = Date.now();
  const valid = {};
  let changed = false;

  for (const [domain, expiresAt] of Object.entries(unlockedDomains || {})) {
    if (expiresAt === "session" || (typeof expiresAt === "number" && expiresAt > now)) {
      valid[domain] = expiresAt;
    } else {
      changed = true;
    }
  }

  if (changed) {
    await chrome.storage.session.set({ unlockedDomains: valid });
  }
  return valid;
}

let syncing = Promise.resolve();

function syncRules() {
  syncing = syncing.then(async () => {
    const [settings, descriptors, unlockedMap, existingRules] = await Promise.all([
      getSettings(),
      getFaceDescriptors(),
      getValidUnlockedMap(),
      chrome.declarativeNetRequest.getDynamicRules()
    ]);

    const removeRuleIds = existingRules.map((r) => r.id);
    const addRules = [];

    if (settings.enabled) {
      const hasFace = descriptors.length > 0;
      let nextId = 1;

      for (const rawDomain of settings.protectedDomains) {
        const domain = normalizeDomain(rawDomain);
        if (!domain || unlockedMap[domain]) continue;

        const redirectPage = hasFace
          ? chrome.runtime.getURL("lock.html") + `?domain=${encodeURIComponent(domain)}&target=\\0`
          : chrome.runtime.getURL("setup.html") + `?domain=${encodeURIComponent(domain)}&target=\\0`;

        addRules.push({
          id: nextId++,
          priority: 1,
          action: {
            type: "redirect",
            redirect: {
              regexSubstitution: redirectPage
            }
          },
          condition: {
            regexFilter: `^https?://([^/]+\\.)?${escapeRegex(domain)}(/.*)?$`,
            resourceTypes: ["main_frame"]
          }
        });
      }
    }

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules
    });
  }).catch((err) => {
    console.error("NotAuthorised syncRules error:", err);
  });

  return syncing;
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(["protectedDomains", "faceDescriptors"]);
  if (!Array.isArray(existing.protectedDomains)) {
    await chrome.storage.local.set(DEFAULT_SETTINGS);
  }

  await syncRules();

  const descriptors = Array.isArray(existing.faceDescriptors) ? existing.faceDescriptors : [];
  if (descriptors.length === 0) {
    await chrome.tabs.create({ url: chrome.runtime.getURL("setup.html") });
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await chrome.storage.session.set({ unlockedDomains: {} });
  await syncRules();
});

chrome.storage.onChanged.addListener(() => {
  syncRules();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith("relock:")) {
    await syncRules();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "UNLOCK_DOMAIN" && msg.domain) {
    (async () => {
      const settings = await getSettings();
      await unlockDomain(msg.domain, settings.unlockMinutes);
      if (settings.unlockMinutes > 0) {
        await chrome.alarms.create(`relock:${msg.domain}`, {
          delayInMinutes: settings.unlockMinutes
        });
      }
      await syncRules();
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg && msg.type === "SYNC_RULES") {
    syncRules().then(() => sendResponse({ ok: true }));
    return true;
  }
});

syncRules();
