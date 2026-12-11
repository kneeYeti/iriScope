(function (createEngine) {
  if (typeof module === "object" && module.exports) {
    module.exports = createEngine(require("./colour-vision.js"));
  } else {
    globalThis.IRISCOPE_CATARACT = createEngine(globalThis.IRISCOPE_CVD);
  }
})(function ({ srgbToLinear, linearToSrgb, clamp01 }) {
  const MAX_STRENGTH = 20;
  const passes = 3;
  const decoded = Float64Array.from({ length: 256 }, (_, i) => srgbToLinear(i / 255));
  const nextByteThreshold = Float64Array.from({ length: 255 }, (_, i) => srgbToLinear((i + 0.5) / 255));
  const encodeBuckets = 4096;
  const encoded = Uint8Array.from({ length: encodeBuckets + 1 }, (_, i) =>
    Math.round(255 * linearToSrgb(i / encodeBuckets)));

  function parameters(value) {
    if (!Number.isFinite(value)) throw new TypeError("Invalid simulation strength.");
    if (value < 0 || value > MAX_STRENGTH) throw new RangeError("Simulation strength must be from 0 to 20.");
    const strength = value / MAX_STRENGTH;
    const scatterWeight = 0.45 * strength;
    return {
      strength, sigmaCore: 6 * strength, sigmaScatter: 40 * strength,
      coreWeight: 1 - scatterWeight, scatterWeight,
      transmission: [1 - 0.08 * strength, 1 - 0.16 * strength, 1 - 0.35 * strength]
    };
  }

  function bufferSigmas(sigma, width, height, displayWidth, displayHeight) {
    if (!Number.isFinite(sigma) || sigma < 0 ||
        ![width, height, displayWidth, displayHeight].every(x => Number.isFinite(x) && x > 0)) {
      throw new RangeError("Invalid blur or preview dimensions.");
    }
    return [sigma * width / displayWidth, sigma * height / displayHeight];
  }

  // Each normalized box has fractional outer taps so three passes match the target variance.
  function boxForSigma(sigma) {
    if (!Number.isFinite(sigma) || sigma < 0) throw new RangeError("Invalid Gaussian sigma.");
    const variance = sigma * sigma / passes;
    const radius = Math.floor((Math.sqrt(1 + 12 * variance) - 1) / 2);
    const count = 2 * radius + 1;
    const end = radius + 1;
    const edge = clamp01((count * (variance - radius * end / 3)) / (2 * (end * end - variance)));
    return { radius, edge, scale: 1 / (count + 2 * edge) };
  }

  function boxPass(source, target, lines, length, lineStride, stride, { radius, edge, scale }) {
    const end = radius + 1;
    const last = length - 1;
    for (let line = 0; line < lines; line++) {
      const base = line * lineStride;
      let r = source[base] * end;
      let g = source[base + 1] * end;
      let b = source[base + 2] * end;
      let a = source[base + 3] * end;
      for (let i = 1; i <= radius; i++) {
        const pos = base + Math.min(i, last) * stride;
        r += source[pos];
        g += source[pos + 1];
        b += source[pos + 2];
        a += source[pos + 3];
      }
      for (let i = 0, pos = base; i < length; i++, pos += stride) {
        const left = base + Math.max(i - end, 0) * stride;
        const right = base + Math.min(i + end, last) * stride;
        target[pos] = (r + edge * (source[left] + source[right])) * scale;
        target[pos + 1] = (g + edge * (source[left + 1] + source[right + 1])) * scale;
        target[pos + 2] = (b + edge * (source[left + 2] + source[right + 2])) * scale;
        target[pos + 3] = (a + edge * (source[left + 3] + source[right + 3])) * scale;
        const expired = base + Math.max(i - radius, 0) * stride;
        r += source[right] - source[expired];
        g += source[right + 1] - source[expired + 1];
        b += source[right + 2] - source[expired + 2];
        a += source[right + 3] - source[expired + 3];
      }
    }
  }

  function gaussian(source, output, scratch, width, height, sx, sy) {
    const row = boxForSigma(sx);
    const column = boxForSigma(sy);
    if (sx === 0 && sy === 0) {
      output.set(source);
      return;
    }
    let current = source;
    let next = scratch;
    function apply(box, lines, length, lineStride, stride) {
      boxPass(current, next, lines, length, lineStride, stride, box);
      current = next;
      next = current === scratch ? output : scratch;
    }
    for (let i = 0; i < passes; i++) {
      if (sx) apply(row, height, width, width * 4, 4);
      if (sy) apply(column, width, height, 4, width * 4);
    }
    if (current !== output) output.set(current);
  }

  function preparePixels(encodedSource) {
    const linear = new Float32Array(encodedSource.length);
    for (let i = 0; i < linear.length; i += 4) {
      const alpha = encodedSource[i + 3] / 255;
      linear[i] = decoded[encodedSource[i]] * alpha;
      linear[i + 1] = decoded[encodedSource[i + 1]] * alpha;
      linear[i + 2] = decoded[encodedSource[i + 2]] * alpha;
      linear[i + 3] = alpha;
    }
    return linear;
  }

  function encodeByte(value) {
    const light = clamp01(value);
    const lower = encoded[Math.floor(light * encodeBuckets)];
    // A bucket spans less than one byte step, even at the steepest part of the curve.
    return light >= nextByteThreshold[lower] ? lower + 1 : lower;
  }

  function createProcessor(bytes, width, height) {
    if (!(bytes instanceof Uint8ClampedArray) || !Number.isInteger(width) || !Number.isInteger(height) ||
        width < 1 || height < 1 || bytes.length !== width * height * 4) {
      throw new RangeError("Invalid source pixels or dimensions.");
    }
    let linear, scratch, core, scatter;
    return function process(value, displayWidth = width, displayHeight = height) {
      const model = parameters(value);
      if (model.strength === 0) return bytes.slice();

      const coreSigma = bufferSigmas(model.sigmaCore, width, height, displayWidth, displayHeight);
      const scatterSigma = bufferSigmas(model.sigmaScatter, width, height, displayWidth, displayHeight);
      linear ||= preparePixels(bytes);
      scratch ||= new Float32Array(linear.length);
      core ||= new Float32Array(linear.length);
      scatter ||= new Float32Array(linear.length);
      const output = new Uint8ClampedArray(bytes.length);
      gaussian(linear, core, scratch, width, height, ...coreSigma);
      gaussian(linear, scatter, scratch, width, height, ...scatterSigma);

      const { coreWeight, scatterWeight, transmission: [red, green, blue] } = model;
      for (let i = 0; i < output.length; i += 4) {
        const alpha = coreWeight * core[i + 3] + scatterWeight * scatter[i + 3];
        output[i + 3] = Math.round(255 * clamp01(alpha));
        if (output[i + 3] === 0) continue;
        // Return to straight alpha for Canvas after filtering premultiplied linear light.
        output[i] = encodeByte((coreWeight * core[i] + scatterWeight * scatter[i]) * red / alpha);
        output[i + 1] = encodeByte((coreWeight * core[i + 1] + scatterWeight * scatter[i + 1]) * green / alpha);
        output[i + 2] = encodeByte((coreWeight * core[i + 2] + scatterWeight * scatter[i + 2]) * blue / alpha);
      }
      return output;
    };
  }

  return { parameters, bufferSigmas, boxForSigma, gaussian, createProcessor };
});
