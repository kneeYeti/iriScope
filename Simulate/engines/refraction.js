(function () {
  const ACCOMMODATION_CAPACITIES = Object.freeze([1, 4, 8]);
  const DEFAULT_ACCOMMODATION = 8;

  function signedPower(magnitude, sign) {
    if (!Number.isFinite(magnitude) || magnitude < 0 || (sign !== -1 && sign !== 1)) {
      throw new RangeError("Expected a nonnegative magnitude and a refractive sign.");
    }
    return magnitude === 0 ? 0 : sign * magnitude;
  }

  function calculateResidualDefocus(refractivePower, objectVergence, accommodationCapacity) {
    if (!Number.isFinite(refractivePower) || !Number.isFinite(objectVergence) ||
        !Number.isFinite(accommodationCapacity) || objectVergence < 0 || accommodationCapacity < 0) {
      throw new RangeError("Invalid optical parameters.");
    }
    const demand = refractivePower + objectVergence;
    if (!Number.isFinite(demand)) throw new RangeError("Optical demand is not finite.");
    const accommodationUsed = Math.max(0, Math.min(demand, accommodationCapacity));
    return { demand, accommodationUsed, residualDefocus: Math.abs(demand - accommodationUsed) };
  }

  function calculateMyopicFarPoint(refractivePower) {
    if (!Number.isFinite(refractivePower) || refractivePower > 0) {
      throw new RangeError("The myopic far point requires nonpositive refractive power.");
    }
    return refractivePower === 0 ? Infinity : 1 / Math.abs(refractivePower);
  }

  const refraction = {
    ACCOMMODATION_CAPACITIES, DEFAULT_ACCOMMODATION, signedPower, calculateResidualDefocus,
    calculateMyopicFarPoint
  };
  if (typeof module === "object" && module.exports) module.exports = refraction;
  else globalThis.IRISCOPE_REFRACTION = refraction;
})();
