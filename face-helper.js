(function (root) {
  let modelsLoaded = false;

  async function loadFaceModels() {
    if (modelsLoaded) return;
    const modelUrl = "/models";
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
      faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl)
    ]);
    modelsLoaded = true;
  }

  async function startCamera(videoElement) {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: "user"
      },
      audio: false
    });
    videoElement.srcObject = stream;
    await videoElement.play();
    return stream;
  }

  function stopCamera(stream) {
    if (!stream) return;
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }

  async function detectSingleDescriptor(videoElement) {
    if (!videoElement || videoElement.readyState < 2) return null;
    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 320,
      scoreThreshold: 0.5
    });
    const result = await faceapi
      .detectSingleFace(videoElement, options)
      .withFaceLandmarks(true)
      .withFaceDescriptor();

    if (!result || !result.descriptor) return null;
    return Array.from(result.descriptor);
  }

  function getBestDistance(liveDescriptor, savedDescriptors) {
    let best = Infinity;
    for (const saved of savedDescriptors) {
      if (!Array.isArray(saved) || saved.length !== liveDescriptor.length) continue;
      const dist = faceapi.euclideanDistance(liveDescriptor, saved);
      if (dist < best) best = dist;
    }
    return best;
  }

  root.FaceHelper = {
    loadFaceModels,
    startCamera,
    stopCamera,
    detectSingleDescriptor,
    getBestDistance
  };
})(globalThis);
