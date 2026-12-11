(function () {
  const { transformPixels } = window.IRISCOPE_CVD;
  const frameBudgetMs = 8;
  const batchSize = 4096 * 4;

  function srgbContext(canvas) {
    const context = canvas.getContext("2d", { colorSpace: "srgb" });
    if (!context) throw new Error("A Canvas 2D context is unavailable.");
    return context;
  }

  function readSource(image, width, height) {
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    try {
      const context = srgbContext(scratch);
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, width, height);
      return context.getImageData(0, 0, width, height, { colorSpace: "srgb" });
    } finally {
      scratch.width = 0;
      scratch.height = 0;
    }
  }

  function createPreview(canvas, show, reportError) {
    let request = null;
    let work = null;
    let cache = null;
    let frame = null;

    function renderFrame() {
      frame = null;
      if (!request) return;
      const { image, src, width, height, type, index } = request;

      try {
        if (!work || work.request !== request) {
          if (!cache || cache.src !== src || cache.width !== width || cache.height !== height) {
            const context = srgbContext(canvas);
            cache = {
              src, width, height, context,
              source: readSource(image, width, height),
              output: context.createImageData(width, height)
            };
          }
          work = { request, offset: 0 };
        }

        // Only commit a complete frame. A new request replaces any partial work.
        const deadline = performance.now() + frameBudgetMs;
        const source = cache.source.data;
        const output = cache.output.data;
        do {
          const end = Math.min(work.offset + batchSize, source.length);
          transformPixels(source, output, type, index, work.offset, end);
          work.offset = end;
        } while (work.offset < source.length && performance.now() < deadline);

        if (work.offset < source.length) {
          frame = requestAnimationFrame(renderFrame);
          return;
        }

        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        cache.context.putImageData(cache.output, 0, 0);
        show(true);
      } catch {
        clear();
        reportError();
      }
    }

    function enqueue(image, displayWidth, displayHeight, type, index) {
      if (!displayWidth || !displayHeight) return;
      const src = image.currentSrc;
      const width = Math.min(image.naturalWidth, Math.max(1, Math.round(displayWidth)));
      const height = Math.min(image.naturalHeight, Math.max(1, Math.round(displayHeight)));
      if (request?.src === src && request.width === width && request.height === height &&
          request.type === type && request.index === index) return;

      request = { image, src, width, height, type, index };
      if (frame === null) frame = requestAnimationFrame(renderFrame);
    }

    function suspend() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      request = null;
      work = null;
      show(false);
    }

    function clear() {
      if (!request && !work && !cache && canvas.hidden) return;
      suspend();
      cache = null;
      if (canvas.width || canvas.height) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }

    return { enqueue, suspend, clear };
  }

  window.createIriscopeCvdPreview = createPreview;
})();
