(function () {
  const OPTICAL_REFERENCE = Object.freeze({
    pupilDiameterM: 0.003,
    screenDistanceM: 0.60,
    assumedCssPixelsPerInch: 96,
    metresPerInch: 0.0254
  });

  function sliderToObjectVergence(value) {
    if (!Number.isFinite(value)) throw new TypeError("Invalid viewing-distance value.");
    const s = Math.max(0, Math.min(2, value));
    return s <= 1 ? 5 - 3 * s : 4 - 2 * s;
  }

  function vergenceToDistance(vergence) {
    if (!Number.isFinite(vergence) || vergence < 0) throw new RangeError("Invalid object vergence.");
    return vergence === 0 ? Infinity : 1 / vergence;
  }

  function defocusToAngularDiameter(defocus) {
    if (!Number.isFinite(defocus)) throw new TypeError("Invalid defocus.");
    return OPTICAL_REFERENCE.pupilDiameterM * Math.abs(defocus);
  }

  function defocusToBlur(defocus) {
    const angle = defocusToAngularDiameter(defocus);
    if (angle >= Math.PI) throw new RangeError("Defocus outside the reference projection domain.");
    const { screenDistanceM, metresPerInch, assumedCssPixelsPerInch } = OPTICAL_REFERENCE;
    const pixelSizeM = metresPerInch / assumedCssPixelsPerInch;
    const discDiameterPx = 2 * screenDistanceM * Math.tan(angle / 2) / pixelSizeM;
    // A uniform disc of radius r has per-axis variance r^2 / 4.
    return discDiameterPx / 4;
  }

  const optics = {
    OPTICAL_REFERENCE, sliderToObjectVergence, vergenceToDistance, defocusToAngularDiameter, defocusToBlur
  };
  if (typeof module === "object" && module.exports) module.exports = optics;
  else globalThis.IRISCOPE_OPTICS = optics;
})();
