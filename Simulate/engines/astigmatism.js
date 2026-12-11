(function (optics) {
  const MAX_CYLINDER_MAGNITUDE = 6;
  const DEFAULT_AXIS = 180;

  function normalizeAxis(axis) {
    if (!Number.isFinite(axis)) throw new TypeError("Invalid cylinder axis.");
    return ((axis % 180) + 180) % 180;
  }

  function calculateAstigmatism(cylinder, axis) {
    if (!Number.isFinite(cylinder) || cylinder > 0 || cylinder < -MAX_CYLINDER_MAGNITUDE) {
      throw new RangeError("Expected minus-cylinder power from -6 D to 0 D.");
    }
    const axisDegrees = normalizeAxis(axis);
    const theta = axisDegrees * Math.PI / 180;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const parallelPower = 0;
    const perpendicularPower = cylinder === 0 ? 0 : cylinder;
    const sigmaParallel = optics.defocusToBlur(Math.abs(parallelPower));
    const sigmaPerpendicular = optics.defocusToBlur(Math.abs(perpendicularPower));
    const parallelVariance = sigmaParallel ** 2;
    const perpendicularVariance = sigmaPerpendicular ** 2;

    // In the front-view TABO convention, axes increase counterclockwise.
    // With browser y pointing down, u=(cos,-sin) and v=(sin,cos).
    return {
      axisDegrees,
      rotationDegrees: axisDegrees === 0 ? 0 : -axisDegrees,
      parallelPower,
      perpendicularPower,
      sigmaParallel,
      sigmaPerpendicular,
      covariance: {
        xx: parallelVariance * cos ** 2 + perpendicularVariance * sin ** 2,
        xy: (perpendicularVariance - parallelVariance) * sin * cos,
        yy: parallelVariance * sin ** 2 + perpendicularVariance * cos ** 2
      }
    };
  }

  function filterRegion(width, height, model) {
    const theta = model.axisDegrees * Math.PI / 180;
    const c = Math.abs(Math.cos(theta));
    const s = Math.abs(Math.sin(theta));
    const rotatedWidth = width * c + height * s;
    const rotatedHeight = width * s + height * c;
    const horizontalPadding = 1;
    const verticalPadding = Math.ceil(4 * model.sigmaPerpendicular) + 1;
    return {
      x: (width - rotatedWidth) / 2 - horizontalPadding,
      y: (height - rotatedHeight) / 2 - verticalPadding,
      width: rotatedWidth + 2 * horizontalPadding,
      height: rotatedHeight + 2 * verticalPadding
    };
  }

  const engine = { MAX_CYLINDER_MAGNITUDE, DEFAULT_AXIS, normalizeAxis, calculateAstigmatism, filterRegion };
  if (typeof module === "object" && module.exports) module.exports = engine;
  else globalThis.IRISCOPE_ASTIGMATISM = engine;
})(typeof module === "object" && module.exports ? require("./optics.js") : globalThis.IRISCOPE_OPTICS);
