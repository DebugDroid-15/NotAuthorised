(async function () {
  const video = document.getElementById("video");
  const statusEl = document.getElementById("status");
  const domainLabel = document.getElementById("domainLabel");
  const retryBtn = document.getElementById("retryBtn");

  const params = new URLSearchParams(window.location.search);
  const domain = params.get("domain");
  const rawIdx = window.location.href.indexOf("&target=");
  const targetUrl =
    rawIdx !== -1
      ? window.location.href.slice(rawIdx + 8)
      : params.get("target");

  if (domain) {
    domainLabel.textContent = domain;
  }

  function setStatus(text, type) {
    statusEl.textContent = text;
    statusEl.className = "status" + (type ? " " + type : "");
  }

  if (!targetUrl || !domain) {
    setStatus("Invalid lock target.", "err");
    return;
  }

  let stream = null;
  let cancelled = false;

  async function runVerification() {
    retryBtn.classList.remove("visible");
    setStatus("Initializing webcam...");

    try {
      const [settings, savedDescriptors] = await Promise.all([
        globalThis.NotAuthorised.getSettings(),
        globalThis.NotAuthorised.getFaceDescriptors(),
        globalThis.FaceHelper.loadFaceModels()
      ]);

      if (savedDescriptors.length === 0) {
        window.location.replace(
          chrome.runtime.getURL("setup.html") + "?target=" + encodeURIComponent(targetUrl)
        );
        return;
      }

      stream = await globalThis.FaceHelper.startCamera(video);
      setStatus("Authenticating face...");

      const deadline = Date.now() + 15000;
      while (!cancelled && Date.now() < deadline) {
        const liveDescriptor = await globalThis.FaceHelper.detectSingleDescriptor(video);
        if (liveDescriptor) {
          const distance = globalThis.FaceHelper.getBestDistance(
            liveDescriptor,
            savedDescriptors
          );
          if (distance <= settings.matchThreshold) {
            globalThis.FaceHelper.stopCamera(stream);
            stream = null;
            await chrome.runtime.sendMessage({ type: "UNLOCK_DOMAIN", domain });
            setStatus("Authenticated. Opening site...", "ok");
            window.location.replace(targetUrl);
            return;
          }
          setStatus("Face not recognized. Looking for authorized user...", "err");
        }
        await new Promise((r) => setTimeout(r, 350));
      }

      globalThis.FaceHelper.stopCamera(stream);
      stream = null;
      setStatus("Authentication timed out or face did not match.", "err");
      retryBtn.classList.add("visible");
    } catch (err) {
      globalThis.FaceHelper.stopCamera(stream);
      stream = null;
      setStatus("Camera error: " + err.message, "err");
      retryBtn.classList.add("visible");
    }
  }

  retryBtn.addEventListener("click", runVerification);

  window.addEventListener("beforeunload", () => {
    cancelled = true;
    globalThis.FaceHelper.stopCamera(stream);
  });

  runVerification();
})();
