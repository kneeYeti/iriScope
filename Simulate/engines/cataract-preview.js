(function () {
  function readPixels(image, width, height) {
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    try {
      const context = scratch.getContext("2d", { colorSpace: "srgb" });
      if (!context) throw new Error("A Canvas 2D context is unavailable.");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, width, height);
      return context.getImageData(0, 0, width, height, { colorSpace: "srgb" }).data;
    } finally {
      scratch.width = scratch.height = 0;
    }
  }

  function createPreview(canvas, show, reportError) {
    let worker = null;
    let cached = null;
    let desired = null;
    let active = null;
    let frame = null;
    let nextId = 0;
    let failed = false;

    function clear() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      if (worker) worker.terminate();
      worker = cached = desired = active = null;
      failed = false;
      if (!canvas.hidden) show(false);
      if (canvas.width || canvas.height) canvas.width = canvas.height = 0;
    }

    function fail() {
      clear();
      failed = true;
      reportError();
    }

    function onResult({ data }, sender) {
      if (worker !== sender || !active) return;
      if (!data || !Number.isSafeInteger(data.id)) {
        fail();
        return;
      }
      if (data.id !== active.id) return;
      const finished = active;
      active = null;
      if (data.failed) {
        fail();
        return;
      }
      try {
        if (finished === desired) {
          const { width, height } = finished;
          if (!(data.output instanceof Uint8ClampedArray) || data.output.length !== width * height * 4) {
            throw new Error("Invalid worker result");
          }
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          const context = canvas.getContext("2d", { colorSpace: "srgb" });
          context.putImageData(new ImageData(data.output, width, height, { colorSpace: "srgb" }), 0, 0);
          show(true);
        } else {
          schedule();
        }
      } catch {
        fail();
      }
    }

    function start() {
      frame = null;
      if (!desired || active) return;
      const { image, src, width, height, value, displayWidth, displayHeight, id } = desired;
      try {
        if (!worker) {
          const sender = new Worker("engines/cataract-worker.js");
          worker = sender;
          sender.onmessage = (event) => onResult(event, sender);
          sender.onmessageerror = () => { if (worker === sender) fail(); };
          sender.onerror = () => { if (worker === sender) fail(); };
        }
        const job = { width, height, value, displayWidth, displayHeight, id };
        const transfers = [];
        if (cached?.src !== src || cached.width !== width || cached.height !== height) {
          job.pixels = readPixels(image, width, height);
          transfers.push(job.pixels.buffer);
          cached = { src, width, height };
        }
        active = desired;
        worker.postMessage(job, transfers);
      } catch {
        fail();
      }
    }

    function schedule() {
      if (!active && frame === null) frame = requestAnimationFrame(start);
    }

    function enqueue(image, displayWidth, displayHeight, value) {
      if (!(displayWidth > 0 && displayHeight > 0) || failed) return;
      const src = image.currentSrc;
      const width = Math.min(image.naturalWidth, Math.max(1, Math.round(displayWidth)));
      const height = Math.min(image.naturalHeight, Math.max(1, Math.round(displayHeight)));
      if (desired?.src === src && desired.displayWidth === displayWidth &&
          desired.displayHeight === displayHeight && desired.value === value) return;

      // Keep at most one in-flight job and one latest request, including during a drag.
      desired = { image, src, width, height, displayWidth, displayHeight, value, id: ++nextId };
      schedule();
    }

    return { enqueue, clear };
  }

  window.createIriscopeCataractPreview = createPreview;
})();
