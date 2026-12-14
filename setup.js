(async function () {
  const video = document.getElementById("video");
  const statusEl = document.getElementById("status");
  const enrollBtn = document.getElementById("enrollBtn");
  const params = new URLSearchParams(window.location.search);
  const rawIdx = window.location.href.indexOf("&target=");
  const targetUrl =
    rawIdx !== -1
      ? window.location.href.slice(rawIdx + 8)
      : params.get("target");

  let stream = null;

  function setStatus(text, type) {
    statusEl.textContent = text;
    statusEl.className = "status" + (type ? " " + type : "");
  }

  try {
    await globalThis.FaceHelper.loadFaceModels();
  } catch (err) {
    setStatus("Could not load face models: " + err.message, "err");
    return;
  }

  try {
    setStatus("Starting webcam...");
    stream = await globalThis.FaceHelper.startCamera(video);
    setStatus("Camera ready. Position your face in the frame and click Enroll Face.");
    enrollBtn.disabled = false;
  } catch (err) {
    setStatus("Could not access webcam: " + err.message, "err");
    return;
  }

  enrollBtn.addEventListener("click", async () => {
    enrollBtn.disabled = true;
    const samples = [];
    const needed = 3;

    try {
      while (samples.length < needed) {
        setStatus(`Scanning face (${samples.length + 1}/${needed})... Hold still.`);
        const descriptor = await globalThis.FaceHelper.detectSingleDescriptor(video);
        if (descriptor) {
          samples.push(descriptor);
        }
        await new Promise((r) => setTimeout(r, 450));
      }

      await chrome.storage.local.set({ faceDescriptors: samples });
      globalThis.FaceHelper.stopCamera(stream);
      setStatus("Face enrolled successfully!", "ok");

      if (targetUrl) {
        const settings = await globalThis.NotAuthorised.getSettings();
        const domain = globalThis.NotAuthorised.getMatchingDomain(
          targetUrl,
          settings.protectedDomains
        );
        if (domain) {
          await chrome.runtime.sendMessage({ type: "UNLOCK_DOMAIN", domain });
        } else {
          await chrome.runtime.sendMessage({ type: "SYNC_RULES" });
        }
        setStatus("Face enrolled! Redirecting to your site...", "ok");
        setTimeout(() => {
          window.location.replace(targetUrl);
        }, 900);
      } else {
        await chrome.runtime.sendMessage({ type: "SYNC_RULES" });
        enrollBtn.textContent = "Enrolled (You can close this tab)";
      }
    } catch (err) {
      setStatus("Enrollment failed: " + err.message, "err");
      enrollBtn.disabled = false;
    }
  });

  window.addEventListener("beforeunload", () => {
    globalThis.FaceHelper.stopCamera(stream);
  });
})();
