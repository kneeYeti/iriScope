(function (createEngine) {
  if (typeof module === "object" && module.exports) {
    module.exports = createEngine(require("./cvd-matrices.js"));
  } else {
    globalThis.IRISCOPE_CVD = createEngine(globalThis.IRISCOPE_CVD_MATRICES);
  }
})(function ({ machado, brettel }) {
  function clamp01(value) {
    return Math.max(0, Math.min(1, value));
  }

  function srgbToLinear(value) {
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  }

  function linearToSrgb(value) {
    return value <= 0.0031308
      ? 12.92 * value
      : 1.055 * value ** (1 / 2.4) - 0.055;
  }

  const decodedBytes = Float64Array.from({ length: 256 }, (_, byte) => srgbToLinear(byte / 255));

  function severityIndex(value) {
    return Number.isFinite(value) ? Math.round(clamp01(value) * 10) : 10;
  }

  function encodeByte(value) {
    return Math.round(linearToSrgb(clamp01(value)) * 255);
  }

  function selectTritanProjection(r, g, b) {
    const [nr, ng, nb] = brettel.normal;
    return nr * r + ng * g + nb * b >= 0 ? brettel.nonnegative : brettel.negative;
  }

  function transformPixels(source, output, type, index, start = 0, end = source.length) {
    const isTritan = type === "tritanopia";
    const matrix = isTritan ? null : machado[type]?.[index];
    if (!isTritan && !matrix) throw new RangeError("Unknown CVD model or severity index.");
    if (!isTritan && index === 0) {
      output.set(source.subarray(start, end), start);
      return;
    }

    for (let i = start; i < end; i += 4) {
      const r = decodedBytes[source[i]];
      const g = decodedBytes[source[i + 1]];
      const b = decodedBytes[source[i + 2]];
      const m = matrix || selectTritanProjection(r, g, b);
      output[i] = encodeByte(m[0] * r + m[1] * g + m[2] * b);
      output[i + 1] = encodeByte(m[3] * r + m[4] * g + m[5] * b);
      output[i + 2] = encodeByte(m[6] * r + m[7] * g + m[8] * b);
      output[i + 3] = source[i + 3];
    }
  }

  return {
    clamp01, srgbToLinear, linearToSrgb, severityIndex, selectTritanProjection, transformPixels
  };
});
