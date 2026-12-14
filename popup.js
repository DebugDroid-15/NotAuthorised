(async function () {
  const faceBadge = document.getElementById("faceBadge");
  const enabledToggle = document.getElementById("enabledToggle");
  const unlockSelect = document.getElementById("unlockSelect");
  const domainInput = document.getElementById("domainInput");
  const addDomainBtn = document.getElementById("addDomainBtn");
  const domainList = document.getElementById("domainList");
  const lockNowBtn = document.getElementById("lockNowBtn");
  const enrollPageBtn = document.getElementById("enrollPageBtn");

  const {
    normalizeDomain,
    getSettings,
    getFaceDescriptors,
    lockAllDomains
  } = globalThis.NotAuthorised;

  async function render() {
    const [settings, descriptors] = await Promise.all([
      getSettings(),
      getFaceDescriptors()
    ]);

    if (descriptors.length > 0) {
      faceBadge.textContent = "Face Enrolled";
      faceBadge.className = "badge ok";
    } else {
      faceBadge.textContent = "No Face";
      faceBadge.className = "badge";
    }

    enabledToggle.checked = settings.enabled;
    unlockSelect.value = String(settings.unlockMinutes);

    domainList.innerHTML = "";
    for (const domain of settings.protectedDomains) {
      const item = document.createElement("div");
      item.className = "domain-item";

      const label = document.createElement("span");
      label.textContent = domain;

      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-btn";
      removeBtn.textContent = "x";
      removeBtn.title = "Remove " + domain;
      removeBtn.addEventListener("click", async () => {
        const current = await getSettings();
        const updated = current.protectedDomains.filter((d) => d !== domain);
        await chrome.storage.local.set({ protectedDomains: updated });
        render();
      });

      item.appendChild(label);
      item.appendChild(removeBtn);
      domainList.appendChild(item);
    }
  }

  enabledToggle.addEventListener("change", async () => {
    await chrome.storage.local.set({ enabled: enabledToggle.checked });
  });

  unlockSelect.addEventListener("change", async () => {
    await chrome.storage.local.set({ unlockMinutes: Number(unlockSelect.value) });
  });

  async function addDomain() {
    const clean = normalizeDomain(domainInput.value);
    if (!clean) return;
    const settings = await getSettings();
    if (!settings.protectedDomains.includes(clean)) {
      await chrome.storage.local.set({
        protectedDomains: [...settings.protectedDomains, clean]
      });
    }
    domainInput.value = "";
    render();
  }

  addDomainBtn.addEventListener("click", addDomain);
  domainInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addDomain();
  });

  lockNowBtn.addEventListener("click", async () => {
    await lockAllDomains();
    await chrome.runtime.sendMessage({ type: "SYNC_RULES" });
    lockNowBtn.textContent = "Locked!";
    setTimeout(() => {
      lockNowBtn.textContent = "Lock All Now";
    }, 1000);
  });

  enrollPageBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("setup.html") });
  });

  render();
})();
