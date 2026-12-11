importScripts("cvd-matrices.js", "colour-vision.js", "cataract.js");

let source;

self.onmessage = ({ data }) => {
  if (!data || !Number.isSafeInteger(data.id) || data.id < 1) return;
  const { id, pixels, width, height, value, displayWidth, displayHeight } = data;
  try {
    const count = width * height * 4;
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
        !Number.isSafeInteger(count) ||
        !Number.isFinite(displayWidth) || displayWidth <= 0 || width > Math.max(1, Math.round(displayWidth)) ||
        !Number.isFinite(displayHeight) || displayHeight <= 0 || height > Math.max(1, Math.round(displayHeight)) ||
        !Number.isFinite(value) || value < 0 || value > 20) throw new Error("Invalid render request");

    let next = source;
    if (pixels !== undefined) {
      if (!(pixels instanceof Uint8ClampedArray) || pixels.length !== count) throw new Error("Invalid pixel buffer");
      next = { width, height, process: self.IRISCOPE_CATARACT.createProcessor(pixels, width, height) };
    }
    if (!next || next.width !== width || next.height !== height) throw new Error("No matching source");
    const output = next.process(value, displayWidth, displayHeight);
    source = next;
    self.postMessage({ id, output }, [output.buffer]);
  } catch {
    self.postMessage({ id, failed: true });
  }
};
