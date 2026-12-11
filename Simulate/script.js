(function () {

const params = new URLSearchParams(window.location.search);
const app = window.IRISCOPE_APP || (window.IRISCOPE_APP = {});
const session = app.session || (app.session = {
  image: { kind: "none", file: null, sampleKey: null, metadata: null },
  compareMode: true,
  preferences: { viewingDistance: 1 },
  conditionSettings: {}
});
session.conditionSettings ||= {};
session.image ||= { kind: "none", file: null, sampleKey: null, metadata: null };
session.preferences ||= { viewingDistance: 1 };
session.preferences.viewingDistance ??= 1;
const requestedCondition = params.get("condition") || "myopia";
const initialCondition = window.getIriscopeCondition(requestedCondition).key;
const optics = window.IRISCOPE_OPTICS;
const refraction = window.IRISCOPE_REFRACTION;
const astigmatism = window.IRISCOPE_ASTIGMATISM;

if (params.get("condition") !== initialCondition || params.has("subtype")) {
  const normalizedUrl = new URL(window.location.href);
  normalizedUrl.searchParams.set("condition", initialCondition);
  normalizedUrl.searchParams.delete("subtype");
  window.history.replaceState(window.history.state, "", normalizedUrl.href);
}

const state = {
  condition: initialCondition,
  compareMode: session.compareMode !== false,
  focusHideTimer: null,
  diopterHideTimer: null,
  opticalLabelFrame: null,
  astigmatismFrame: null,
  activeScene: session.image.kind === "sample" ? session.image.sampleKey : null,
  accommodationCapacity: refraction.DEFAULT_ACCOMMODATION,
  cylinderAxis: astigmatism.DEFAULT_AXIS,
  colourSubtype: "deuteranopia",
  colourSeverityIndex: 10,
  objectUrl: null,
  pendingObjectUrl: null,
  imageRequestVersion: 0,
  dragDepth: 0,
  disposed: false,
  eventController: new AbortController(),
  imageFitObserver: null
};

const sampleScenes = {
  phone: {
    label: "Phone Reading",
    source: "../assets/samples/phone-view.jpg",
    alt: "A hand holding a smartphone with its app screen visible.",
    focusLevel: 0
  },
  laptop: {
    label: "Laptop View",
    source: "../assets/samples/laptop-view.png",
    alt: "A laptop displaying a colorful image on its screen.",
    focusLevel: 1
  },
  street: {
    label: "Street Distance",
    source: "../assets/samples/street-view.jpeg",
    alt: "An urban roadway with traffic, road markings, and distant buildings.",
    focusLevel: 2
  }
};

const elements = {
  upload: document.getElementById("upload"),
  original: document.getElementById("original"),
  preview: document.getElementById("preview"),
  simulationDescription: document.getElementById("simulationDescription"),
  cvdPreview: document.getElementById("cvdPreview"),
  cvdRenderStatus: document.getElementById("cvdRenderStatus"),
  cataractPreview: document.getElementById("cataractPreview"),
  cataractRenderStatus: document.getElementById("cataractRenderStatus"),
  originalPanel: document.querySelector(".original-panel"),
  simulatedPanel: document.querySelector(".simulated-panel"),
  workspaceFrame: document.getElementById("imageWorkspaceFrame"),
  compareContainer: document.getElementById("compareContainer"),
  workspaceToolbar: document.getElementById("workspaceToolbar"),
  uploadButton: document.getElementById("uploadButton"),
  changeImageButton: document.getElementById("changeImageButton"),
  activeSampleSelect: document.getElementById("activeSampleSelect"),
  emptyState: document.getElementById("emptyState"),
  compareToggleButton: document.getElementById("compareToggle"),
  diopterSlider: document.getElementById("diopterSlider"),
  focusSlider: document.getElementById("focus"),
  focusHeadingText: document.getElementById("focusHeadingText"),
  focusSliderLabel: document.getElementById("focusSliderLabel"),
  conditionSubtitle: document.getElementById("conditionSubtitle"),
  workspaceCondition: document.getElementById("workspaceCondition"),
  conditionSwitcher: document.getElementById("conditionSwitcher"),
  conditionOptions: document.querySelectorAll("[data-simulator-condition]"),
  conditionLabel: document.getElementById("conditionLabel"),
  diopterUnit: document.getElementById("diopterUnit"),
  severityLabel: document.getElementById("severityLabel"),
  severityHint: document.getElementById("severityHint"),
  diopterText: document.getElementById("diopter"),
  tagText: document.getElementById("tag"),
  description: document.getElementById("description"),
  focusValueLabel: document.getElementById("focusValue"),
  focusCurrentValue: document.getElementById("focusCurrentValue"),
  diopterValueLabel: document.getElementById("diopterValue"),
  sceneStatus: document.getElementById("sceneStatus"),
  sceneAnnouncement: document.getElementById("sceneAnnouncement"),
  focusContainer: document.getElementById("focusContainer"),
  dropZone: document.getElementById("imageWorkspaceFrame"),
  controlContainer: document.getElementById("simulatorControls"),
  simulatorBody: document.querySelector(".adjust-step .simulator-body"),
  visionReadout: document.getElementById("visionReadout"),
  visionControls: document.getElementById("visionControls"),
  prescriptionPresets: document.getElementById("prescriptionPresets"),
  opticalReadouts: document.getElementById("opticalReadouts"),
  opticalPrimaryLabel: document.getElementById("opticalPrimaryLabel"),
  opticalPrimaryValue: document.getElementById("opticalPrimaryValue"),
  residualDefocus: document.getElementById("residualDefocus"),
  advancedOpticalSettings: document.getElementById("advancedOpticalSettings"),
  accommodationSummary: document.getElementById("accommodationSummary"),
  accommodationControls: document.getElementById("accommodationControls"),
  accommodationOptions: document.querySelectorAll('input[name="accommodation"]'),
  astigControls: document.getElementById("astigControls"),
  cylinderAxis: document.getElementById("cylinderAxis"),
  cylinderAxisValue: document.getElementById("cylinderAxisValue"),
  astigPreview: document.getElementById("astigPreview"),
  astigSource: document.getElementById("astigSource"),
  directionalFilter: document.getElementById("directionalAstigmatismFilter"),
  directionalBlur: document.getElementById("directionalAstigmatismBlur"),
  colourBlindnessControls: document.getElementById("colourBlindnessControls"),
  colourModel: document.getElementById("colourModel"),
  colourSeverity: document.getElementById("colourSeverity"),
  colourSeverityValue: document.getElementById("colourSeverityValue"),
  colourSeverityUnavailable: document.getElementById("colourSeverityUnavailable"),
  guideLink: document.getElementById("guideLink"),
  navLinks: document.querySelectorAll("[data-condition-link]"),
  presetButtons: [
    document.getElementById("presetOne"),
    document.getElementById("presetTwo"),
    document.getElementById("presetThree")
  ],
  sampleButtons: document.querySelectorAll(".sample-button"),
  colourSubtypeButtons: document.querySelectorAll("[data-colour-subtype]")
};

const cvdRenderer = window.createIriscopeCvdPreview(
  elements.cvdPreview,
  (visible) => {
    elements.cvdPreview.hidden = !visible;
    elements.simulatedPanel.classList.toggle("cvd-active", visible);
    elements.preview.setAttribute("aria-hidden", String(visible || session.image.kind === "none"));
    if (visible) elements.cvdRenderStatus.textContent = "";
  },
  () => {
    elements.cvdRenderStatus.textContent = "Could not simulate this image. Showing its original colours.";
    elements.sceneAnnouncement.textContent = elements.cvdRenderStatus.textContent;
  }
);

const cataractRenderer = window.createIriscopeCataractPreview(
  elements.cataractPreview,
  (visible) => {
    elements.cataractPreview.hidden = !visible;
    elements.simulatedPanel.classList.toggle("cataract-active", visible);
    updateNativePreviewAccessibility();
    if (visible) elements.cataractRenderStatus.textContent = "";
  },
  () => {
    elements.cataractRenderStatus.textContent = window.location.protocol === "file:"
      ? "Cataract simulation needs a local web server. Open Iriscope over HTTP; showing the original for now."
      : "Could not simulate this image. Showing the original instead.";
    elements.sceneAnnouncement.textContent = elements.cataractRenderStatus.textContent;
  }
);

function clampToInput(value, input) {
  const numericValue = Number(value);
  const fallback = Number(input.defaultValue);
  const min = Number(input.min);
  const max = Number(input.max);
  return String(Math.min(max, Math.max(min, Number.isFinite(numericValue) ? numericValue : fallback)));
}

function restoreConditionSettings(condition) {
  const config = window.getIriscopeCondition(condition);
  const saved = session.conditionSettings[condition] || {};
  const isAstigmatism = condition === "astigmatism";
  elements.diopterSlider.max = isAstigmatism ? astigmatism.MAX_CYLINDER_MAGNITUDE : 20;
  elements.diopterSlider.step = isAstigmatism ? 0.25 : 0.5;
  elements.diopterSlider.value = clampToInput(saved.diopter, elements.diopterSlider);
  state.cylinderAxis = Number.isFinite(saved.cylinderAxis)
    ? Math.round(Number(clampToInput(saved.cylinderAxis, elements.cylinderAxis)))
    : astigmatism.DEFAULT_AXIS;
  const sharesViewingDistance = condition === "myopia" || condition === "hypermetropia";
  const focusLevel = sharesViewingDistance ? session.preferences.viewingDistance : 1;
  elements.focusSlider.value = clampToInput(focusLevel, elements.focusSlider);
  state.accommodationCapacity = refraction.ACCOMMODATION_CAPACITIES.includes(saved.accommodationCapacity)
    ? saved.accommodationCapacity
    : refraction.DEFAULT_ACCOMMODATION;
  state.colourSubtype = config.subtypes?.[saved.colourSubtype]
    ? saved.colourSubtype
    : config.defaultSubtype || "deuteranopia";
  state.colourSeverityIndex = window.IRISCOPE_CVD.severityIndex(saved.colourSeverity);
}

restoreConditionSettings(state.condition);

function getConditionConfig() {
  return window.getIriscopeCondition(state.condition);
}

function getCurrentColourSubtype() {
  const config = getConditionConfig();
  return config.subtypes?.[state.colourSubtype] || config.subtypes?.[config.defaultSubtype];
}

function getFocusText(focusLevel) {
  const level = Number.isFinite(focusLevel) ? focusLevel : 1;
  return formatDistance(optics.vergenceToDistance(optics.sliderToObjectVergence(level)));
}

function formatDistance(distanceM) {
  if (distanceM === Infinity) return "\u221e";
  const isNear = distanceM < 1;
  const distance = isNear ? distanceM * 100 : distanceM;
  return `${Number(distance.toFixed(2))} ${isNear ? "cm" : "m"}`;
}

function distanceValueText(visualValue) {
  if (visualValue === "\u221e") return "Infinity";
  const [value, unit] = visualValue.split(" ");
  return `${value} ${unit === "cm" ? "centimetre" : "metre"}${Number(value) === 1 ? "" : "s"}`;
}

function getOpticalResult(magnitude, focusLevel) {
  const sign = getConditionConfig().refractiveSign;
  if (!sign) return null;
  const power = refraction.signedPower(magnitude, sign);
  const vergence = optics.sliderToObjectVergence(focusLevel);
  return { power, ...refraction.calculateResidualDefocus(power, vergence, state.accommodationCapacity) };
}

function setValueIndicatorCenter(label, wrapper, desiredCenter) {
  const wrapperWidth = wrapper.getBoundingClientRect().width;
  const labelWidth = label.getBoundingClientRect().width || Math.min(48, wrapperWidth);
  const minCenter = labelWidth / 2;
  const maxCenter = Math.max(minCenter, wrapperWidth - minCenter);
  const center = Number.isFinite(desiredCenter) ? desiredCenter : wrapperWidth / 2;
  label.style.left = `${Math.min(maxCenter, Math.max(minCenter, center))}px`;
}

function positionSliderValueLabel(label, slider, value) {
  const wrapper = slider.parentElement;
  const wrapperRect = wrapper.getBoundingClientRect();
  const sliderRect = slider.getBoundingClientRect();
  const minValue = slider.min === "" ? 0 : Number(slider.min);
  const maxValue = slider.max === "" ? 100 : Number(slider.max);
  const range = maxValue - minValue;
  const numericValue = Number(value);
  const progress = range > 0
    ? Math.min(1, Math.max(0, (numericValue - minValue) / range))
    : 0;
  const thumbInset = Math.min(10, sliderRect.width / 2);
  const thumbTravel = Math.max(0, sliderRect.width - thumbInset * 2);
  const thumbCenter = sliderRect.left - wrapperRect.left + thumbInset + thumbTravel * progress;

  setValueIndicatorCenter(label, wrapper, thumbCenter);
}

function updateSliderValuePositions() {
  positionSliderValueLabel(
    elements.focusValueLabel,
    elements.focusSlider,
    Number(elements.focusSlider.value)
  );
  positionSliderValueLabel(
    elements.diopterValueLabel,
    elements.diopterSlider,
    Number(elements.diopterSlider.value)
  );
}

function updateFocusHoverValue(pointerX) {
  const sliderRect = elements.focusSlider.getBoundingClientRect();
  const wrapperRect = elements.focusSlider.parentElement.getBoundingClientRect();
  const thumbInset = 10;
  const usableWidth = Math.max(1, sliderRect.width - thumbInset * 2);
  const progress = Math.min(1, Math.max(0, (pointerX - sliderRect.left - thumbInset) / usableWidth));
  const hoveredLevel = progress * 2;
  elements.focusValueLabel.textContent = getFocusText(hoveredLevel);
  setValueIndicatorCenter(
    elements.focusValueLabel,
    elements.focusSlider.parentElement,
    pointerX - wrapperRect.left
  );
  elements.focusValueLabel.style.opacity = "1";
}

function getCataractStrengthLabel(value) {
  if (value === 0) return "Unaffected";
  if (value === 10) return "Moderate effect";
  if (value === 20) return "Maximum effect";
  return "Illustrative effect";
}

function formatControlValue(diopter) {
  const config = getConditionConfig();
  if (config.refractiveSign) {
    const sign = diopter === 0 ? "" : config.refractiveSign < 0 ? "\u2212" : "+";
    return `${sign}${diopter} D`;
  }
  if (state.condition === "astigmatism") return `${diopter === 0 ? "" : "\u2212"}${diopter} D`;
  return diopter.toFixed(1);
}

function simulationValueText(diopter) {
  if (state.condition === "cataract") {
    return `${diopter.toFixed(1)} of 20, ${getCataractStrengthLabel(diopter).toLowerCase()}`;
  }
  const sign = getConditionConfig().refractiveSign || -1;
  const prefix = !diopter ? "" : sign < 0 ? "minus " : "plus ";
  return `${prefix}${diopter} ${diopter === 1 ? "dioptre" : "dioptres"}`;
}

function updateSimulationDescription() {
  const { diopter, focusLevel } = getCurrentInputs();
  let settings;
  if (state.condition === "colour-blindness") {
    const subtype = getCurrentColourSubtype();
    settings = `${subtype.title}; ${subtype.fullOnly ? "fixed full severity" :
      "model severity " + elements.colourSeverity.getAttribute("aria-valuetext")}`;
  } else if (state.condition === "astigmatism") {
    settings = `${simulationValueText(diopter)} cylinder; axis ${state.cylinderAxis} degrees`;
  } else if (state.condition === "cataract") {
    settings = `illustrative strength ${simulationValueText(diopter)}`;
  } else {
    settings = `${simulationValueText(diopter)}; simulated distance ${distanceValueText(getFocusText(focusLevel))}; assumed focusing capacity ${state.accommodationCapacity} dioptres`;
  }
  elements.simulationDescription.textContent = `${getConditionConfig().title} settings: ${settings}.`;
}

function getCurrentInputs() {
  return {
    diopter: Number(elements.diopterSlider.value),
    focusLevel: Number(elements.focusSlider.value)
  };
}

function saveConditionSettings() {
  const { diopter, focusLevel } = getCurrentInputs();
  const settings = {
    diopter,
    colourSubtype: state.colourSubtype
  };
  if (state.condition === "colour-blindness") settings.colourSeverity = state.colourSeverityIndex / 10;
  if (state.condition === "astigmatism") settings.cylinderAxis = state.cylinderAxis;
  if (getConditionConfig().refractiveSign) settings.accommodationCapacity = state.accommodationCapacity;
  if (state.condition === "myopia" || state.condition === "hypermetropia") {
    session.preferences.viewingDistance = focusLevel;
  }
  session.conditionSettings[state.condition] = settings;
}

function updateNativePreviewAccessibility() {
  elements.preview.setAttribute("aria-hidden", String(session.image.kind === "none" ||
    !elements.cvdPreview.hidden || !elements.astigPreview.hidden || !elements.cataractPreview.hidden));
}

function updateComparePresentation() {
  const hasImage = session.image.kind !== "none";
  elements.workspaceToolbar.hidden = !hasImage;
  elements.compareToggleButton.hidden = !hasImage;
  elements.emptyState.hidden = hasImage;
  elements.workspaceFrame.classList.toggle("has-image", hasImage);
  elements.originalPanel.setAttribute("aria-hidden", String(!hasImage || !state.compareMode));
  updateNativePreviewAccessibility();
  elements.compareContainer.classList.toggle("has-image", hasImage);
  elements.compareContainer.setAttribute(
    "aria-label",
    hasImage ? "Original and simulated image comparison" : "Image upload workspace. Drop an image here or choose an upload or sample."
  );
  elements.compareContainer.classList.toggle("compare-active", state.compareMode);
  elements.compareToggleButton.classList.toggle("is-active", state.compareMode);
  elements.compareToggleButton.setAttribute("aria-expanded", String(state.compareMode));
  elements.compareToggleButton.textContent = state.compareMode ? "Hide comparison" : "Show comparison";
  updatePreviewImageBounds();
}

function renderPreviewSource(src, alt = "Selected image") {
  cvdRenderer.clear();
  cataractRenderer.clear();
  clearDirectionalAstigmatism();
  elements.cvdRenderStatus.textContent = "";
  elements.cataractRenderStatus.textContent = "";
  elements.original.src = src;
  elements.preview.src = src;
  elements.original.alt = `Original image: ${alt}`;
  elements.preview.alt = `Simulated view: ${alt}`;
  elements.cvdPreview.setAttribute("aria-label", elements.preview.alt);
  elements.cataractPreview.setAttribute("aria-label", elements.preview.alt);
  elements.astigPreview.setAttribute("aria-label", elements.preview.alt);
  updateComparePresentation();
  updatePreviewImageBounds();
}

function updatePreviewImageBounds() {
  const naturalImage = elements.preview.naturalWidth ? elements.preview : elements.original;
  if (!naturalImage.naturalWidth || !naturalImage.naturalHeight) return;

  const visiblePanels = [elements.originalPanel, elements.simulatedPanel]
    .filter((panel) => panel.clientWidth > 0 && panel.clientHeight > 0);
  if (!visiblePanels.length) return;

  // Fit both images to the smaller panel so they render at the same scale.
  const sharedWidth = Math.min(...visiblePanels.map((panel) => panel.clientWidth));
  const sharedHeight = Math.min(...visiblePanels.map((panel) => panel.clientHeight));
  const scale = Math.min(
    sharedWidth / naturalImage.naturalWidth,
    sharedHeight / naturalImage.naturalHeight
  );
  const width = naturalImage.naturalWidth * scale;
  const height = naturalImage.naturalHeight * scale;

  [
    [elements.original, elements.originalPanel],
    [elements.preview, elements.simulatedPanel]
  ].forEach(([image, panel]) => {
    if (!panel.clientWidth || !panel.clientHeight) return;
    image.style.position = "absolute";
    image.style.left = `${(sharedWidth - width) / 2}px`;
    image.style.top = `${(sharedHeight - height) / 2}px`;
    image.style.width = `${width}px`;
    image.style.height = `${height}px`;
    image.style.objectFit = "contain";
  });

  const preview = elements.preview;
  if (!preview.naturalWidth || !preview.naturalHeight) return;
  for (const canvas of [elements.cvdPreview, elements.cataractPreview]) {
    for (const property of ["left", "top", "width", "height"]) {
      canvas.style[property] = preview.style[property];
    }
  }
  updateCvdPreview();
  updateAstigmatismPreview();
  updateCataractPreview();
}

function updateCataractPreview() {
  if (state.disposed || state.condition !== "cataract") return;
  const strength = elements.diopterSlider.valueAsNumber;
  if (strength === 0) {
    cataractRenderer.clear();
    elements.cataractRenderStatus.textContent = "";
    return;
  }
  const source = elements.original;
  if (!source.complete || !source.naturalWidth || source.currentSrc !== source.src) return;
  cataractRenderer.enqueue(source, parseFloat(elements.cataractPreview.style.width),
    parseFloat(elements.cataractPreview.style.height), strength);
}

function updateCvdPreview() {
  if (state.disposed || state.condition !== "colour-blindness") return;
  const index = getCurrentColourSubtype()?.fullOnly ? 10 : state.colourSeverityIndex;
  if (index === 0) {
    cvdRenderer.suspend();
    elements.cvdRenderStatus.textContent = "";
    return;
  }

  const source = elements.original;
  if (!source.complete || !source.naturalWidth || source.currentSrc !== source.src) return;
  cvdRenderer.enqueue(source, parseFloat(elements.cvdPreview.style.width),
    parseFloat(elements.cvdPreview.style.height), state.colourSubtype, index);
}

function showAstigmatismPreview(visible) {
  elements.astigPreview.hidden = !visible;
  elements.simulatedPanel.classList.toggle("astig-active", visible);
  elements.preview.setAttribute("aria-hidden", String(visible || !elements.cvdPreview.hidden || session.image.kind === "none"));
}

function cancelAstigmatismFrame() {
  if (state.astigmatismFrame === null) return;
  cancelAnimationFrame(state.astigmatismFrame);
  state.astigmatismFrame = null;
}

function scheduleAstigmatismPreview() {
  // Clear neutral output immediately; only coalesce directional SVG writes.
  if (elements.diopterSlider.valueAsNumber === 0) {
    clearDirectionalAstigmatism();
  } else if (state.astigmatismFrame === null) {
    state.astigmatismFrame = requestAnimationFrame(() => {
      state.astigmatismFrame = null;
      updateAstigmatismPreview();
    });
  }
}

function clearDirectionalAstigmatism() {
  cancelAstigmatismFrame();
  if (elements.astigPreview.hidden && !elements.astigSource.hasAttribute("src")) return;
  showAstigmatismPreview(false);
  elements.astigSource.removeAttribute("src");
  elements.directionalBlur.setAttribute("stdDeviation", "0 0");
}

function updateAstigmatismPreview() {
  cancelAstigmatismFrame();
  if (state.disposed || state.condition !== "astigmatism") return;
  const magnitude = elements.diopterSlider.valueAsNumber;
  if (magnitude === 0) {
    clearDirectionalAstigmatism();
    return;
  }

  const original = elements.original;
  const fit = elements.preview.style;
  const width = parseFloat(fit.width);
  const height = parseFloat(fit.height);
  if (!original.complete || !original.naturalWidth || original.src !== original.currentSrc || !width || !height) return;

  const source = elements.astigSource;
  if (source.src !== original.currentSrc) source.src = original.currentSrc;
  if (!source.complete || source.currentSrc !== original.currentSrc || !source.naturalWidth) return;

  const model = astigmatism.calculateAstigmatism(-magnitude, state.cylinderAxis);
  const box = elements.astigPreview.style;
  box.left = fit.left;
  box.top = fit.top;
  box.width = fit.width;
  box.height = fit.height;
  box.setProperty("--astig-rotation", `${model.rotationDegrees}deg`);
  for (const [key, value] of Object.entries(astigmatism.filterRegion(width, height, model))) {
    elements.directionalFilter.setAttribute(key, value);
  }
  elements.directionalBlur.setAttribute("stdDeviation", `${model.sigmaParallel} ${model.sigmaPerpendicular}`);
  showAstigmatismPreview(true);
}

function setPreviewSource(src, alt = "Selected image") {
  const active = document.activeElement;
  const nextFocus = active === elements.uploadButton || active === elements.upload ? elements.changeImageButton :
    active?.classList.contains("sample-button") ? elements.activeSampleSelect : null;
  state.compareMode = true;
  session.compareMode = true;
  renderPreviewSource(src, alt);
  nextFocus?.focus({ preventScroll: true });
}

function updateSampleButtonState() {
  elements.sampleButtons.forEach((button) => {
    const isActive = button.dataset.scene === state.activeScene;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  elements.activeSampleSelect.value = state.activeScene || "";
}

function updateSceneStatus(message, status = "") {
  elements.sceneStatus.textContent = message;
  elements.sceneStatus.hidden = !status;
  if (status) elements.sceneStatus.dataset.status = status;
  else delete elements.sceneStatus.dataset.status;
  elements.sceneAnnouncement.textContent = message;
}

function updateColourSubtypeState() {
  const config = getConditionConfig();
  const isColourBlindness = state.condition === "colour-blindness";
  const usesDistance = state.condition === "myopia" || state.condition === "hypermetropia";

  if (isColourBlindness && !config.subtypes?.[state.colourSubtype]) {
    state.colourSubtype = config.defaultSubtype || "deuteranopia";
  }

  elements.colourBlindnessControls.hidden = !isColourBlindness;
  elements.visionReadout.hidden = isColourBlindness;
  elements.visionControls.hidden = isColourBlindness;
  elements.focusContainer.classList.toggle("is-hidden", !usesDistance);
  elements.simulatorBody.classList.toggle("single-control", !usesDistance);
  elements.focusSlider.disabled = !usesDistance;
  elements.diopterSlider.disabled = isColourBlindness;
  updateColourSeverityControls();

  elements.colourSubtypeButtons.forEach((button) => {
    const isActive = isColourBlindness && button.dataset.colourSubtype === state.colourSubtype;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  elements.controlContainer.classList.toggle("colour-mode", isColourBlindness);
}

function updateColourSeverityControls() {
  const subtype = getCurrentColourSubtype();
  elements.colourSeverity.disabled = !subtype || Boolean(subtype.fullOnly);
  if (!subtype) return;

  const index = subtype.fullOnly ? 10 : state.colourSeverityIndex;
  const label = index === 0 ? "Unaffected" : index === 10 ? "Full" : "Partial";
  const value = (index / 10).toFixed(1);
  elements.colourModel.textContent = subtype.model;
  elements.colourSeverity.value = value;
  elements.colourSeverity.setAttribute("aria-valuetext", `${value} of 1, ${label.toLowerCase()} simulation`);
  elements.colourSeverityValue.textContent = `${value} (${label})`;
  elements.colourSeverityUnavailable.hidden = !subtype.fullOnly;
  elements.colourSeverity.setAttribute("aria-describedby", subtype.fullOnly
    ? "colourSeverityHelp colourSeverityUnavailable"
    : "colourSeverityHelp");
}

function updateConditionContent() {
  const config = getConditionConfig();
  const optical = Boolean(config.refractiveSign);
  const isAstigmatism = state.condition === "astigmatism";
  const controlCopy = {
    cataract: ["Simulation strength", "0 = unaffected; 10 = moderate effect; 20 = maximum effect."],
    astigmatism: ["Cylindrical refractive power", "Isolated minus cylinder at optical infinity, with zero sphere and relaxed accommodation."],
    "colour-blindness": ["Simulation type", "Choose a colour-vision simulation."]
  }[state.condition] || [
    "Spherical refractive power",
    "One distance is applied to the entire image. The power range is illustrative, not a prescription."
  ];

  elements.conditionSubtitle.textContent = config.title;
  elements.workspaceCondition.textContent = ` for ${config.title}`;
  elements.conditionLabel.textContent = config.title;
  elements.severityLabel.textContent = controlCopy[0];
  elements.severityHint.textContent = controlCopy[1];
  elements.diopterSlider.setAttribute("aria-describedby", state.condition === "cataract" || optical
    ? "severityHint description" : isAstigmatism ? "severityHint" : "description");
  elements.prescriptionPresets.setAttribute("aria-label", isAstigmatism ? "Cylinder power presets" : optical ?
    "Spherical power presets" : "Simulation strength presets");
  elements.diopterUnit.textContent = optical || isAstigmatism ? "D" : "";
  const focusTitle = optical ? "Simulated viewing distance" : "Viewing distance";
  elements.focusHeadingText.textContent = focusTitle;
  elements.focusSliderLabel.textContent = focusTitle;
  elements.opticalReadouts.hidden = !optical;
  elements.advancedOpticalSettings.hidden = !optical;
  elements.accommodationControls.hidden = !optical;
  elements.accommodationControls.disabled = !optical;
  elements.astigControls.hidden = !isAstigmatism;
  elements.cylinderAxis.disabled = !isAstigmatism;
  elements.cylinderAxis.value = state.cylinderAxis;
  updateCylinderAxisLabel();
  elements.controlContainer.classList.toggle("optical-controls", optical);
  elements.controlContainer.classList.toggle("astigmatism-controls", isAstigmatism);
  elements.controlContainer.classList.toggle("cataract-controls", state.condition === "cataract");
  elements.accommodationOptions.forEach(option => {
    option.checked = optical && Number(option.value) === state.accommodationCapacity;
  });

  elements.presetButtons.forEach((button, index) => {
    button.textContent = config.presetLabels[index];
    button.dataset.presetValue = config.presetValues[index];
  });

  elements.compareContainer.classList.toggle("condition-optical", optical);
  if (elements.guideLink) {
    elements.guideLink.href = `../conditions/${state.condition}.html`;
    elements.guideLink.textContent = `About ${config.title}`;
    elements.guideLink.setAttribute("aria-label", `About ${config.title}. Open the educational guide.`);
  }

  elements.conditionOptions.forEach((link) => {
    const isActive = link.dataset.simulatorCondition === state.condition;
    link.classList.toggle("is-current", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
    const checkmark = link.querySelector("span");
    if (checkmark) checkmark.hidden = !isActive;
  });

  elements.navLinks.forEach((link) => {
    const isActive = link.dataset.conditionLink === state.condition;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  document.title = `${config.title} Simulator | Iriscope`;
  updateColourSubtypeState();
}

function closeConditionSwitcher(returnFocus = false) {
  if (!elements.conditionSwitcher?.open) return;
  elements.conditionSwitcher.open = false;
  if (returnFocus) elements.conditionSwitcher.querySelector("summary")?.focus();
}

function setCondition(condition, options = {}) {
  condition = window.getIriscopeCondition(condition).key;
  if (condition === state.condition) {
    closeConditionSwitcher(options.focusOnClose !== false);
    return false;
  }

  const previousFocus = document.activeElement;
  saveConditionSettings();
  if (options.updateHistory !== false) {
    const currentState = window.history.state && typeof window.history.state === "object" ? window.history.state : {};
    window.history.replaceState({ ...currentState, iriscope: true, scrollY: window.scrollY }, "", window.location.href);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("condition", condition);
    nextUrl.searchParams.delete("subtype");
    window.history.pushState({ iriscope: true, scrollY: 0 }, "", nextUrl.href);
    app.cancelPendingNavigation?.();
  }

  state.condition = condition;
  state.activeScene = session.image.kind === "sample" ? session.image.sampleKey : null;
  restoreConditionSettings(condition);
  updateSampleButtonState();
  updateVision();
  const config = getConditionConfig();
  updateSceneStatus(`${config.title} selected. Its previous settings were restored when available.`);
  const menuHadFocus = elements.conditionSwitcher.contains(previousFocus);
  closeConditionSwitcher(options.focusOnClose !== false || menuHadFocus);
  if (previousFocus && !previousFocus.getClientRects().length && document.activeElement === document.body) {
    elements.conditionSwitcher.querySelector("summary").focus();
  }
  return true;
}

function applyPreviewEffects(diopter, optical, deferAstigmatism) {
  if (state.condition !== "astigmatism") clearDirectionalAstigmatism();
  if (state.condition !== "cataract") {
    cataractRenderer.clear();
    if (elements.cataractRenderStatus.textContent) elements.cataractRenderStatus.textContent = "";
  }
  if (state.condition === "colour-blindness") {
    elements.preview.style.filter = "none";
    updateCvdPreview();
    return;
  }

  cvdRenderer.clear();
  elements.cvdRenderStatus.textContent = "";
  if (state.condition === "astigmatism") {
    elements.preview.style.filter = "none";
    if (deferAstigmatism) scheduleAstigmatismPreview();
    else updateAstigmatismPreview();
    return;
  }
  if (optical) {
    const sigma = optics.defocusToBlur(optical.residualDefocus);
    elements.preview.style.filter = sigma === 0 ? "none" : `blur(${sigma}px)`;
    elements.original.style.filter = "none";
    return;
  }

  if (state.condition === "cataract") {
    elements.preview.style.filter = "none";
    updateCataractPreview();
  }

  elements.original.style.filter = "none";
}

function updateSliderLabels(diopter, focusLevel, deferPosition) {
  const focusText = getFocusText(focusLevel);
  const diopterText = formatControlValue(diopter);

  elements.focusValueLabel.textContent = focusText;
  elements.focusCurrentValue.textContent = focusText;
  elements.focusSlider.setAttribute("aria-valuetext", distanceValueText(focusText));

  elements.diopterValueLabel.textContent = diopterText;
  elements.diopterSlider.setAttribute("aria-valuetext", simulationValueText(diopter));
  if (!deferPosition) {
    updateSliderValuePositions();
  } else if (state.opticalLabelFrame === null) {
    // Drag bursts only need one measurement of the final badge positions per frame.
    state.opticalLabelFrame = requestAnimationFrame(() => {
      state.opticalLabelFrame = null;
      updateSliderValuePositions();
    });
  }
}

function revealSliderLabel(label, timerKey) {
  label.style.opacity = "1";
  clearTimeout(state[timerKey]);
  state[timerKey] = setTimeout(() => {
    if (document.activeElement !== (label === elements.focusValueLabel ? elements.focusSlider : elements.diopterSlider)) {
      label.style.opacity = "0";
    }
  }, 1200);
}

function revealFocusValue() {
  elements.diopterValueLabel.style.opacity = "0";
  clearTimeout(state.diopterHideTimer);
  revealSliderLabel(elements.focusValueLabel, "focusHideTimer");
}

function revealDiopterValue() {
  elements.focusValueLabel.style.opacity = "0";
  clearTimeout(state.focusHideTimer);
  revealSliderLabel(elements.diopterValueLabel, "diopterHideTimer");
}

function updateStatusText(diopter, optical) {
  const config = getConditionConfig();
  const isAstigmatism = state.condition === "astigmatism";
  elements.description.hidden = isAstigmatism;

  if (state.condition === "colour-blindness") {
    elements.description.classList.remove("sr-only");
    const subtype = getCurrentColourSubtype();
    elements.description.textContent = subtype?.description || config.describe(diopter);
    return;
  }

  elements.diopterText.textContent = formatControlValue(diopter).replace("D", "").trimEnd();
  if (isAstigmatism) {
    elements.tagText.textContent = diopter === 0 ? "No simulated cylinder blur" : "Directional blur";
    elements.description.textContent = "";
    return;
  }
  if (optical) {
    const isMyopia = config.refractiveSign < 0;
    elements.opticalPrimaryLabel.textContent = isMyopia ? "Estimated relaxed far point" : "Accommodation demand";
    elements.opticalPrimaryValue.textContent = isMyopia
      ? formatDistance(refraction.calculateMyopicFarPoint(optical.power))
      : formatDefocus(optical.demand);
    elements.residualDefocus.textContent = formatDefocus(optical.residualDefocus);
    elements.tagText.textContent = optical.residualDefocus === 0 ? "No simulated blur" : "Simulated blur";
    const summary = `Assumed focusing capacity: ${state.accommodationCapacity} D`;
    if (elements.accommodationSummary.textContent !== summary) elements.accommodationSummary.textContent = summary;
    const explanation = "Even with zero refractive error, nearby objects may appear blurred if the assumed focusing capacity is insufficient.";
    if (elements.description.textContent !== explanation) elements.description.textContent = explanation;
    return;
  }
  elements.tagText.textContent = getCataractStrengthLabel(diopter);
  const description = config.describe(diopter);
  if (elements.description.textContent !== description) elements.description.textContent = description;
  elements.description.classList.remove("sr-only");
}

function formatDefocus(diopters) {
  return `${Number(diopters.toFixed(2))} D`;
}

function updateVision(refreshCondition = true) {
  const { diopter, focusLevel } = getCurrentInputs();
  const optical = getOpticalResult(diopter, focusLevel);

  if (refreshCondition) updateConditionContent();
  updateStatusText(diopter, optical);
  updatePresetSelection(diopter);
  updateSliderLabels(diopter, focusLevel, !refreshCondition);
  updateSimulationDescription();
  applyPreviewEffects(diopter, optical, !refreshCondition);
  saveConditionSettings();
}

function updatePresetSelection(diopter) {
  elements.presetButtons.forEach((button) => {
    const isSelected = state.condition !== "colour-blindness" && Number(button.dataset.presetValue) === diopter;
    button.classList.toggle("is-active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
}

function toggleCompare() {
  state.compareMode = !state.compareMode;
  session.compareMode = state.compareMode;
  updateComparePresentation();
  updateSceneStatus(
    state.compareMode
      ? "Compare mode is on. Original and simulated views are shown side by side."
      : state.condition === "colour-blindness"
        ? `Showing the ${getCurrentColourSubtype()?.title || "colour blindness"} simulation in single-view mode.`
        : state.activeScene
        ? `Showing the ${state.activeScene} sample scene in simulated view.`
        : "Compare mode is off. The simulated view is shown on its own."
  );
}

function setDiopterPreset(value) {
  elements.diopterSlider.value = value;
  updatePower();
}

function updatePower() {
  updateVision(false);
}

function updateCylinderAxisLabel() {
  const axis = state.cylinderAxis;
  elements.cylinderAxisValue.textContent = `${axis}\u00b0`;
  elements.cylinderAxis.setAttribute("aria-valuetext", `${axis} ${axis === 1 ? "degree" : "degrees"}`);
}

function resetVision() {
  if (state.condition === "colour-blindness") {
    const config = getConditionConfig();
    state.colourSubtype = config.defaultSubtype || "deuteranopia";
    state.colourSeverityIndex = 10;
    updateColourSubtypeState();
    updateVision();
    updateSceneStatus("Simulation settings restored to defaults.", "success");
    return;
  }

  elements.diopterSlider.value = 0;
  elements.focusSlider.value = 1;
  state.accommodationCapacity = refraction.DEFAULT_ACCOMMODATION;
  if (state.condition === "astigmatism") state.cylinderAxis = astigmatism.DEFAULT_AXIS;
  if (state.condition === "myopia" || state.condition === "hypermetropia") {
    session.preferences.viewingDistance = 1;
  }
  updateVision();
  updateSceneStatus("Simulation settings restored to defaults.", "success");
}

async function loadSampleScene(sceneKey, options = {}) {
  const scene = sampleScenes[sceneKey];
  if (!scene || state.disposed) return false;

  const requestVersion = ++state.imageRequestVersion;
  if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
  state.pendingObjectUrl = null;
  updateSceneStatus(`Preparing ${scene.label}…`, "loading");

  try {
    await window.IRISCOPE_UPLOAD_VALIDATION.decodeImageSource(new URL(scene.source, window.location.href).href);
  } catch {
    if (!state.disposed && requestVersion === state.imageRequestVersion) {
      if (options.restore) {
        session.image = { kind: "none", file: null, sampleKey: null, metadata: null };
        state.activeScene = null;
        updateComparePresentation();
      }
      updateSampleButtonState();
      updateSceneStatus(`The ${scene.label} sample could not be opened. Please try another image.`, "error");
    }
    return false;
  }

  if (state.disposed || requestVersion !== state.imageRequestVersion) return false;

  const previousObjectUrl = state.objectUrl;
  state.objectUrl = null;
  state.activeScene = sceneKey;
  session.image = {
    kind: "sample",
    file: null,
    sampleKey: sceneKey,
    metadata: { sampleKey: sceneKey, name: scene.label }
  };
  if (!options.restore) applyScenarioFocus(scene.focusLevel);
  updateSampleButtonState();
  if (options.restore) renderPreviewSource(scene.source, scene.alt);
  else setPreviewSource(scene.source, scene.alt);
  if (previousObjectUrl) URL.revokeObjectURL(previousObjectUrl);
  updateSceneStatus(
    options.restore ? `Restored the ${scene.label} sample for this session.` : `Loaded ${scene.label}.`,
    "success"
  );
  updateVision();
  return true;
}

function restoreSessionImage() {
  const image = session.image;
  state.activeScene = image.kind === "sample" ? image.sampleKey : null;

  if (image.kind === "sample" && image.sampleKey) {
    loadSampleScene(image.sampleKey, { restore: true });
  } else if (image.kind === "upload" && image.file) {
    state.objectUrl = URL.createObjectURL(image.blob || image.file);
    renderPreviewSource(state.objectUrl, image.metadata?.name || image.file.name);
    updateSceneStatus(`Restored ${image.metadata?.name || image.file.name} for this session.`, "success");
  }

  updateSampleButtonState();
}

function applyScenarioFocus(focusLevel) {
  if (state.condition !== "myopia" && state.condition !== "hypermetropia") return;
  elements.focusSlider.value = focusLevel;
  session.preferences.viewingDistance = Number(focusLevel);
}

async function loadUploadedImage(file) {
  if (!file) return;
  // A newer selection can supersede both the header read and the native decode.
  const requestVersion = ++state.imageRequestVersion;
  const isCurrent = () => !state.disposed && requestVersion === state.imageRequestVersion;
  if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
  state.pendingObjectUrl = null;

  const validation = window.IRISCOPE_UPLOAD_VALIDATION;
  let objectUrl;
  function reject(code) {
    if (objectUrl && state.pendingObjectUrl === objectUrl) {
      URL.revokeObjectURL(objectUrl);
      state.pendingObjectUrl = null;
    }
    if (isCurrent()) {
      updateSampleButtonState();
      updateSceneStatus(validation.uploadMessages[code], "error");
    }
  }

  updateSampleButtonState();
  updateSceneStatus(`Preparing ${file.name}…`, "loading");
  const { metadata, error } = await validation.preflightUpload(file);
  if (!isCurrent()) return;
  if (error) return reject(error);

  let blob;
  try {
    blob = validation.createDecodeBlob(file, metadata);
    objectUrl = URL.createObjectURL(blob);
    state.pendingObjectUrl = objectUrl;
  } catch {
    return reject("read");
  }
  let probe;
  try {
    probe = await validation.decodeImageSource(objectUrl);
  } catch {
    return reject("decode");
  }
  if (!isCurrent()) return;
  const decodedError = validation.decodedImageError(probe.naturalWidth, probe.naturalHeight);
  if (decodedError) return reject(decodedError);

  state.pendingObjectUrl = null;
  const previousObjectUrl = state.objectUrl;
  state.objectUrl = objectUrl;
  session.image = {
    kind: "upload",
    file,
    blob: blob === file ? null : blob,
    sampleKey: null,
    metadata: { name: file.name, type: file.type, size: file.size, lastModified: file.lastModified }
  };
  state.activeScene = null;
  updateSampleButtonState();
  setPreviewSource(objectUrl, file.name);
  if (previousObjectUrl) URL.revokeObjectURL(previousObjectUrl);
  updateSceneStatus(`Loaded ${file.name}.`, "success");
  updateVision();
}

function addTrackedListener(target, type, handler, options = {}) {
  // Route disposal aborts these listeners, including those on document and window.
  target.addEventListener(type, handler, {
    ...options,
    signal: state.eventController.signal
  });
}

function bindEvents() {
  addTrackedListener(elements.compareToggleButton, "click", toggleCompare);
  addTrackedListener(document.querySelector(".reset-button"), "click", resetVision);
  addTrackedListener(window, "resize", updateSliderValuePositions);
  addTrackedListener(window, "resize", updatePreviewImageBounds);
  addTrackedListener(elements.original, "load", updatePreviewImageBounds);
  addTrackedListener(elements.preview, "load", updatePreviewImageBounds);
  addTrackedListener(elements.astigSource, "load", updateAstigmatismPreview);
  addTrackedListener(elements.cylinderAxis, "input", () => {
    if (state.condition !== "astigmatism") return;
    state.cylinderAxis = elements.cylinderAxis.valueAsNumber;
    updateCylinderAxisLabel();
    updateSimulationDescription();
    scheduleAstigmatismPreview();
    saveConditionSettings();
  });
  if ("ResizeObserver" in window) {
    state.imageFitObserver = new ResizeObserver(updatePreviewImageBounds);
    state.imageFitObserver.observe(elements.originalPanel);
    state.imageFitObserver.observe(elements.simulatedPanel);
  }

  addTrackedListener(elements.uploadButton, "click", () => elements.upload.click());
  addTrackedListener(elements.changeImageButton, "click", () => elements.upload.click());

  addTrackedListener(elements.upload, "change", (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    loadUploadedImage(file);
  });

  elements.conditionOptions.forEach((link) => {
    addTrackedListener(link, "click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setCondition(link.dataset.simulatorCondition);
    });
  });

  addTrackedListener(document, "click", (event) => {
    if (elements.conditionSwitcher.open && !elements.conditionSwitcher.contains(event.target)) {
      closeConditionSwitcher();
    }
  });

  addTrackedListener(elements.conditionSwitcher, "focusout", (event) => {
    if (event.relatedTarget && !elements.conditionSwitcher.contains(event.relatedTarget)) {
      closeConditionSwitcher();
    }
  });

  addTrackedListener(document, "keydown", (event) => {
    if (event.key === "Escape" && elements.conditionSwitcher.open) {
      event.preventDefault();
      closeConditionSwitcher(true);
    }
  });

  addTrackedListener(elements.dropZone, "dragenter", (event) => {
    event.preventDefault();
    state.dragDepth += 1;
    elements.dropZone.classList.add("is-dragging");
  });
  addTrackedListener(elements.dropZone, "dragover", (event) => {
    event.preventDefault();
  });
  addTrackedListener(elements.dropZone, "dragleave", (event) => {
    event.preventDefault();
    state.dragDepth = Math.max(0, state.dragDepth - 1);
    if (state.dragDepth === 0) elements.dropZone.classList.remove("is-dragging");
  });
  addTrackedListener(elements.dropZone, "drop", (event) => {
    event.preventDefault();
    state.dragDepth = 0;
    elements.dropZone.classList.remove("is-dragging");
    loadUploadedImage(event.dataTransfer.files[0]);
  });

  addTrackedListener(elements.diopterSlider, "input", () => {
    updatePower();
    revealDiopterValue();
  });
  addTrackedListener(elements.focusSlider, "input", () => {
    updateVision(!getConditionConfig().refractiveSign);
    revealFocusValue();
  });
  elements.accommodationOptions.forEach(option => {
    if (Number(option.value) === refraction.DEFAULT_ACCOMMODATION) {
      option.labels[0].querySelector("span").textContent += " (default)";
    }
    addTrackedListener(option, "change", () => {
      if (!option.checked || !getConditionConfig().refractiveSign) return;
      state.accommodationCapacity = Number(option.value);
      updateVision(false);
    });
  });
  addTrackedListener(elements.focusSlider, "pointermove", (event) => {
    updateFocusHoverValue(event.clientX);
  });
  addTrackedListener(elements.focusSlider, "pointerleave", (event) => {
    if (event.pointerType === "mouse" || document.activeElement !== elements.focusSlider) {
      elements.focusValueLabel.style.opacity = "0";
    }
  });

  elements.presetButtons.forEach((button) => {
    addTrackedListener(button, "click", () => {
      setDiopterPreset(Number(button.dataset.presetValue));
      revealDiopterValue();
    });
  });

  elements.colourSubtypeButtons.forEach((button) => {
    addTrackedListener(button, "click", () => {
      state.colourSubtype = button.dataset.colourSubtype;
      updateColourSubtypeState();
      updateSceneStatus(`Showing the ${button.textContent} colour blindness simulation.`);
      updateVision();
    });
  });

  addTrackedListener(elements.colourSeverity, "input", () => {
    if (state.condition !== "colour-blindness" || elements.colourSeverity.disabled) return;
    state.colourSeverityIndex = window.IRISCOPE_CVD.severityIndex(elements.colourSeverity.valueAsNumber);
    updateColourSeverityControls();
    updateSimulationDescription();
    updateCvdPreview();
    saveConditionSettings();
  });

  elements.sampleButtons.forEach((button) => {
    addTrackedListener(button, "click", () => {
      loadSampleScene(button.dataset.scene);
    });
  });

  addTrackedListener(elements.activeSampleSelect, "change", () => {
    if (elements.activeSampleSelect.value) loadSampleScene(elements.activeSampleSelect.value);
  });

  addTrackedListener(elements.focusSlider, "focus", () => {
    revealFocusValue();
  });
  addTrackedListener(elements.focusSlider, "blur", () => {
    elements.focusValueLabel.style.opacity = "0";
  });
  addTrackedListener(elements.diopterSlider, "focus", () => {
    revealDiopterValue();
  });
  addTrackedListener(elements.diopterSlider, "blur", () => {
    elements.diopterValueLabel.style.opacity = "0";
  });
}

window.toggleCompare = toggleCompare;
window.setDiopterPreset = setDiopterPreset;
window.resetVision = resetVision;

const simulatorApi = {
  setCondition(condition, options = {}) {
    return setCondition(condition, { updateHistory: false, focusOnClose: false, ...options });
  },
  dispose() {
    if (state.disposed) return;
    state.disposed = true;
    state.eventController.abort();
    state.imageFitObserver?.disconnect();
    cvdRenderer.clear();
    cataractRenderer.clear();
    clearDirectionalAstigmatism();
    if (state.opticalLabelFrame !== null) cancelAnimationFrame(state.opticalLabelFrame);
    if (window.toggleCompare === toggleCompare) delete window.toggleCompare;
    if (window.setDiopterPreset === setDiopterPreset) delete window.setDiopterPreset;
    if (window.resetVision === resetVision) delete window.resetVision;
    state.imageRequestVersion += 1;
    clearTimeout(state.focusHideTimer);
    clearTimeout(state.diopterHideTimer);
    if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
    if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
    state.pendingObjectUrl = null;
    state.objectUrl = null;
    if (app.simulator === simulatorApi) app.simulator = null;
  }
};
app.simulator = simulatorApi;

bindEvents();
updateConditionContent();
updateSampleButtonState();
updateComparePresentation();
restoreSessionImage();
updateVision();
})();
