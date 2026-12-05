(function () {
console.log("Iriscope JS loaded");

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
const initialCondition = window.IRISCOPE_CONDITIONS?.[requestedCondition] ? requestedCondition : "myopia";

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
  activeScene: session.image.kind === "sample" ? session.image.sampleKey : null,
  colourSubtype: "deuteranopia",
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

console.log("Condition:", state.condition);

const elements = {
  upload: document.getElementById("upload"),
  original: document.getElementById("original"),
  preview: document.getElementById("preview"),
  originalPanel: document.querySelector(".original-panel"),
  simulatedPanel: document.querySelector(".simulated-panel"),
  simulatedOverlay: document.getElementById("simulatedOverlay"),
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
  conditionSubtitle: document.getElementById("conditionSubtitle"),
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
  focusContainer: document.getElementById("focusContainer"),
  dropZone: document.getElementById("imageWorkspaceFrame"),
  controlContainer: document.getElementById("simulatorControls"),
  simulatorBody: document.querySelector(".adjust-step .simulator-body"),
  visionReadout: document.getElementById("visionReadout"),
  visionControls: document.getElementById("visionControls"),
  colourBlindnessControls: document.getElementById("colourBlindnessControls"),
  colourSubtypeLabel: document.getElementById("colourSubtypeLabel"),
  astigmatismBlur: document.getElementById("astigmatismBlur"),
  astigmatismGhostA: document.getElementById("astigmatismGhostA"),
  astigmatismGhostB: document.getElementById("astigmatismGhostB"),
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
  elements.diopterSlider.value = clampToInput(saved.diopter, elements.diopterSlider);
  const sharesViewingDistance = condition === "myopia" || condition === "hypermetropia";
  const focusLevel = sharesViewingDistance ? session.preferences.viewingDistance : 1;
  elements.focusSlider.value = clampToInput(focusLevel, elements.focusSlider);
  state.colourSubtype = config.subtypes?.[saved.colourSubtype]
    ? saved.colourSubtype
    : config.defaultSubtype || "deuteranopia";
}

restoreConditionSettings(state.condition);

function getConditionConfig() {
  return window.getIriscopeCondition(state.condition);
}

function getCurrentColourSubtype() {
  const config = getConditionConfig();
  return config.subtypes?.[state.colourSubtype] || config.subtypes?.[config.defaultSubtype];
}

function getBaseBlur(diopter) {
  return diopter * 0.4 + diopter * diopter * 0.02;
}

function getBlurAmount(diopter, focusLevel) {
  const config = getConditionConfig();
  const baseBlur = getBaseBlur(diopter);

  if (state.condition === "cataract") {
    return baseBlur * 0.8 + 1.2 * Math.min(1, diopter / 2);
  }

  if (state.condition === "astigmatism") {
    return baseBlur * 0.9 * 0.55;
  }

  return baseBlur * getFocusMultiplier(focusLevel);
}

function getFocusText(focusLevel) {
  const level = Math.min(2, Math.max(0, Number.isFinite(focusLevel) ? focusLevel : 1));
  if (level === 2) return "Far (∞)";

  const distance = level <= 1
    ? 20 + 30 * level
    : 50 + 80 * (level - 1);
  return `${Math.round(distance)} cm`;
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

function getFocusMultiplier(focusLevel) {
  const multipliers = getConditionConfig().focusBlurMultipliers;
  const lowerIndex = Math.floor(focusLevel);
  const upperIndex = Math.min(lowerIndex + 1, multipliers.length - 1);
  const progress = focusLevel - lowerIndex;
  return multipliers[lowerIndex] + (multipliers[upperIndex] - multipliers[lowerIndex]) * progress;
}

function getSeverityTag(diopter) {
  return diopter === 0 ? "Baseline" : "Illustrative effect";
}

function formatControlValue(diopter) {
  const config = getConditionConfig();
  const value = diopter.toFixed(1);
  const usesDiopters = state.condition === "myopia" || state.condition === "hypermetropia";
  return usesDiopters ? `${config.signPrefix}${value}D` : value;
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
  if (state.condition === "myopia" || state.condition === "hypermetropia") {
    session.preferences.viewingDistance = focusLevel;
  }
  session.conditionSettings[state.condition] = settings;
}

function updateComparePresentation() {
  const hasImage = session.image.kind !== "none";
  elements.workspaceToolbar.hidden = !hasImage;
  elements.compareToggleButton.hidden = !hasImage;
  elements.emptyState.hidden = hasImage;
  elements.workspaceFrame.classList.toggle("has-image", hasImage);
  elements.original.setAttribute("aria-hidden", String(!hasImage));
  elements.preview.setAttribute("aria-hidden", String(!hasImage));
  elements.compareContainer.classList.toggle("has-image", hasImage);
  elements.compareContainer.setAttribute(
    "aria-label",
    hasImage ? "Original and simulated image comparison" : "Image upload workspace. Drop an image here or choose an upload or sample."
  );
  elements.compareContainer.classList.toggle("compare-active", state.compareMode);
  elements.compareToggleButton.classList.toggle("is-active", state.compareMode);
  elements.compareToggleButton.setAttribute("aria-pressed", String(state.compareMode));
  elements.compareToggleButton.textContent = state.compareMode ? "Hide comparison" : "Show comparison";
  updatePreviewImageBounds();
}

function renderPreviewSource(src, alt = "Selected image") {
  elements.original.src = src;
  elements.preview.src = src;
  elements.original.alt = `Original image: ${alt}`;
  elements.preview.alt = `Simulated view: ${alt}`;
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
  elements.simulatedOverlay.style.inset = "auto";
  elements.simulatedOverlay.style.left = preview.style.left;
  elements.simulatedOverlay.style.top = preview.style.top;
  elements.simulatedOverlay.style.width = preview.style.width;
  elements.simulatedOverlay.style.height = preview.style.height;
}

function setPreviewSource(src, alt = "Selected image") {
  state.compareMode = true;
  session.compareMode = true;
  renderPreviewSource(src, alt);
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
}

function updateColourSubtypeState() {
  const config = getConditionConfig();
  const isColourBlindness = state.condition === "colour-blindness";
  const usesDistance = state.condition === "myopia" || state.condition === "hypermetropia";

  if (isColourBlindness && !config.subtypes?.[state.colourSubtype]) {
    state.colourSubtype = config.defaultSubtype || "deuteranopia";
  }

  const currentSubtype = getCurrentColourSubtype();

  elements.colourBlindnessControls.hidden = !isColourBlindness;
  elements.visionReadout.hidden = isColourBlindness;
  elements.visionControls.hidden = isColourBlindness;
  elements.focusContainer.classList.toggle("is-hidden", !usesDistance);
  elements.simulatorBody.classList.toggle("single-control", !usesDistance);
  elements.focusSlider.disabled = !usesDistance;
  elements.diopterSlider.disabled = isColourBlindness;
  elements.compareContainer.classList.toggle("condition-colour-blindness", isColourBlindness);
  elements.colourSubtypeLabel.textContent = currentSubtype?.title || config.title;

  elements.colourSubtypeButtons.forEach((button) => {
    const isActive = isColourBlindness && button.dataset.colourSubtype === state.colourSubtype;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  elements.controlContainer.classList.toggle("colour-mode", isColourBlindness);
}

function updateConditionContent() {
  const config = getConditionConfig();
  const controlCopy = {
    myopia: ["Severity (D)", "Illustrative blur strength; not a calibrated clinical prediction."],
    hypermetropia: ["Severity (D)", "Illustrative blur strength; not a calibrated clinical prediction."],
    cataract: ["Cloudiness level", "Illustrative effect-strength scale; not a measured percentage."],
    astigmatism: ["Distortion intensity", "Illustrative scale; not a cylindrical dioptre measurement."],
    "colour-blindness": ["Simulation type", "Choose a colour-vision simulation."]
  }[state.condition] || ["Severity", "Increase the value to strengthen the effect."];

  elements.conditionSubtitle.textContent = config.title;
  elements.conditionLabel.textContent = config.title;
  elements.severityLabel.textContent = controlCopy[0];
  elements.severityHint.textContent = controlCopy[1];
  elements.diopterUnit.textContent = state.condition === "myopia" || state.condition === "hypermetropia" ? "D" : "";
  elements.focusContainer.setAttribute("aria-label", "Viewing distance control");

  elements.presetButtons.forEach((button, index) => {
    button.textContent = config.presetLabels[index];
    button.dataset.presetValue = config.presetValues[index];
  });

  elements.compareContainer.classList.toggle("condition-cataract", state.condition === "cataract");
  elements.compareContainer.classList.toggle("condition-astigmatism", state.condition === "astigmatism");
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

  document.title = `Iriscope | ${config.title} Simulator`;
  updateColourSubtypeState();
}

function closeConditionSwitcher(returnFocus = false) {
  if (!elements.conditionSwitcher?.open) return;
  elements.conditionSwitcher.open = false;
  if (returnFocus) elements.conditionSwitcher.querySelector("summary")?.focus();
}

function setCondition(condition, options = {}) {
  if (!window.IRISCOPE_CONDITIONS?.[condition]) condition = "myopia";
  if (condition === state.condition) {
    closeConditionSwitcher(options.focusOnClose !== false);
    return false;
  }

  saveConditionSettings();
  if (options.updateHistory !== false) {
    const currentState = window.history.state && typeof window.history.state === "object" ? window.history.state : {};
    window.history.replaceState({ ...currentState, iriscope: true, scrollY: window.scrollY }, "", window.location.href);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("condition", condition);
    nextUrl.searchParams.delete("subtype");
    window.history.pushState({ iriscope: true, scrollY: 0 }, "", nextUrl.href);
  }

  state.condition = condition;
  state.activeScene = session.image.kind === "sample" ? session.image.sampleKey : null;
  restoreConditionSettings(condition);
  updateSampleButtonState();
  updateVision();
  const config = getConditionConfig();
  updateSceneStatus(`${config.title} selected. Its previous settings were restored when available.`);
  closeConditionSwitcher(options.focusOnClose !== false);
  return true;
}

function resetCataractOverlay() {
  elements.compareContainer.style.setProperty("--cataract-haze", 0);
  elements.compareContainer.style.setProperty("--cataract-haze-soft", 0);
  elements.compareContainer.style.setProperty("--cataract-glare", 0);
}

function resetAstigmatismOverlay() {
  elements.compareContainer.style.setProperty("--astigmatism-streak", 0);
  elements.compareContainer.style.setProperty("--astigmatism-sheen", 0);
  elements.compareContainer.style.setProperty("--astigmatism-angle", "-10deg");
}

function resetAstigmatismFilter() {
  elements.astigmatismBlur.setAttribute("stdDeviation", "0 0");
  elements.astigmatismGhostA.setAttribute("dx", "0");
  elements.astigmatismGhostA.setAttribute("dy", "0");
  elements.astigmatismGhostB.setAttribute("dx", "0");
  elements.astigmatismGhostB.setAttribute("dy", "0");
}

function applyPreviewEffects(diopter, focusLevel) {
  const blurAmount = getBlurAmount(diopter, focusLevel);

  if (state.condition === "colour-blindness") {
    const subtype = getCurrentColourSubtype();
    elements.preview.style.filter = subtype?.cssFilter || "none";
    resetCataractOverlay();
    resetAstigmatismFilter();
    resetAstigmatismOverlay();
  } else if (state.condition === "cataract") {
    const baselineFade = Math.max(0, 1 - diopter / 2);
    const brightness = Math.max(0.55, 0.92 - diopter * 0.015 + 0.08 * baselineFade * baselineFade);
    const contrast = Math.max(0.64, 1 - diopter * 0.018);
    const saturation = Math.max(0.62, 1 - diopter * 0.012);
    const haze = Math.max(0, Math.min(0.42, 0.08 + diopter * 0.018) - 0.08 * baselineFade);
    const hazeSoft = haze * 0.55;
    const glare = Math.max(0, Math.min(0.38, 0.08 + diopter * 0.015) - 0.08 * baselineFade);

    elements.preview.style.filter = diopter === 0
      ? "none"
      : `blur(${blurAmount}px) brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) sepia(${0.12 * Math.min(1, diopter / 2)})`;
    elements.compareContainer.style.setProperty("--cataract-haze", haze);
    elements.compareContainer.style.setProperty("--cataract-haze-soft", hazeSoft);
    elements.compareContainer.style.setProperty("--cataract-glare", glare);
    resetAstigmatismFilter();
    resetAstigmatismOverlay();
  } else if (state.condition === "astigmatism") {
    if (diopter === 0) {
      elements.preview.style.filter = "none";
      resetAstigmatismFilter();
      resetAstigmatismOverlay();
      resetCataractOverlay();
    } else {
      const axisScale = 0.6;
      const effectRamp = Math.min(1, diopter / 1.5);
      const xBlur = blurAmount * 1.35;
      const yBlur = blurAmount * 0.28;
      const ghostOffset = Math.max(0.4 * effectRamp, diopter * 0.34 * axisScale);
      const streakOpacity = Math.min(0.11, (0.015 + diopter * 0.012) * effectRamp);
      const sheenOpacity = Math.min(0.12, (0.02 + diopter * 0.01) * effectRamp);
      const axisAngle = "-10deg";

      elements.astigmatismBlur.setAttribute("stdDeviation", `${xBlur.toFixed(2)} ${yBlur.toFixed(2)}`);
      elements.astigmatismGhostA.setAttribute("dx", ghostOffset.toFixed(2));
      elements.astigmatismGhostA.setAttribute("dy", (ghostOffset * 0.2).toFixed(2));
      elements.astigmatismGhostB.setAttribute("dx", (-ghostOffset * 0.55).toFixed(2));
      elements.astigmatismGhostB.setAttribute("dy", (-ghostOffset * 0.12).toFixed(2));

      elements.preview.style.filter = `url(#astigmatismFilter) contrast(${Math.max(0.9, 1 - diopter * 0.01)})`;
      elements.compareContainer.style.setProperty("--astigmatism-streak", streakOpacity);
      elements.compareContainer.style.setProperty("--astigmatism-sheen", sheenOpacity);
      elements.compareContainer.style.setProperty("--astigmatism-angle", axisAngle);
      resetCataractOverlay();
    }
  } else {
    elements.preview.style.filter = `blur(${blurAmount}px)`;
    resetCataractOverlay();
    resetAstigmatismFilter();
    resetAstigmatismOverlay();
  }

  elements.original.style.filter = "none";
}

function updateSliderLabels(diopter, focusLevel) {
  const focusText = getFocusText(focusLevel);
  const diopterText = formatControlValue(diopter);

  elements.focusValueLabel.textContent = focusText;
  elements.focusCurrentValue.textContent = focusText;
  elements.focusSlider.setAttribute("aria-valuetext", focusText);

  elements.diopterValueLabel.textContent = diopterText;
  elements.diopterSlider.setAttribute("aria-valuetext", diopterText);
  updateSliderValuePositions();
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

function updateStatusText(diopter) {
  const config = getConditionConfig();

  if (state.condition === "colour-blindness") {
    elements.description.classList.remove("sr-only");
    const subtype = getCurrentColourSubtype();
    elements.description.textContent = subtype?.description || config.describe(diopter);
    return;
  }

  elements.diopterText.textContent = formatControlValue(diopter).replace("D", "");
  elements.tagText.textContent = getSeverityTag(diopter);
  const description = diopter === 0
    ? "Baseline image; no simulation effect is applied."
    : `Illustrative effect: ${config.describe(diopter)}`;
  elements.description.textContent = description;
  elements.description.classList.toggle(
    "sr-only",
    state.condition === "myopia" &&
      diopter < 0.5 &&
      diopter === 0
  );
}

function updateVision() {
  const { diopter, focusLevel } = getCurrentInputs();

  updateConditionContent();
  updateStatusText(diopter);
  updatePresetSelection(diopter);
  updateSliderLabels(diopter, focusLevel);
  applyPreviewEffects(diopter, focusLevel);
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
  updateVision();
}

function resetVision() {
  if (state.condition === "colour-blindness") {
    const config = getConditionConfig();
    state.colourSubtype = config.defaultSubtype || "deuteranopia";
    updateColourSubtypeState();
    updateVision();
    updateSceneStatus("Simulation settings restored to defaults.", "success");
    return;
  }

  elements.diopterSlider.value = 0;
  elements.focusSlider.value = 1;
  if (state.condition === "myopia" || state.condition === "hypermetropia") {
    session.preferences.viewingDistance = 1;
  }
  updateVision();
  updateSceneStatus("Simulation settings restored to defaults.", "success");
}

async function decodeImageSource(src) {
  const probe = new Image();
  if (typeof probe.decode === "function") {
    probe.src = src;
    await probe.decode();
    return;
  }

  await new Promise((resolve, reject) => {
    probe.onload = resolve;
    probe.onerror = reject;
    probe.src = src;
  });
}

async function loadSampleScene(sceneKey, options = {}) {
  const scene = sampleScenes[sceneKey];
  if (!scene || state.disposed) return false;

  const requestVersion = ++state.imageRequestVersion;
  if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
  state.pendingObjectUrl = null;
  updateSceneStatus(`Preparing ${scene.label}…`, "loading");

  try {
    await decodeImageSource(new URL(scene.source, window.location.href).href);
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
    state.objectUrl = URL.createObjectURL(image.file);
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
  // A newer selection can finish decoding before this one.
  const requestVersion = ++state.imageRequestVersion;
  if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
  state.pendingObjectUrl = null;

  if (file.type && !file.type.startsWith("image/")) {
    updateSampleButtonState();
    updateSceneStatus("This image format is not supported. Please select an image file.", "error");
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  state.pendingObjectUrl = objectUrl;
  updateSampleButtonState();
  updateSceneStatus(`Preparing ${file.name}…`, "loading");

  try {
    const probe = new Image();
    if (typeof probe.decode === "function") {
      probe.src = objectUrl;
      await probe.decode();
    } else {
      await new Promise((resolve, reject) => {
        probe.onload = resolve;
        probe.onerror = reject;
        probe.src = objectUrl;
      });
    }
  } catch {
    URL.revokeObjectURL(objectUrl);
    if (state.pendingObjectUrl === objectUrl) state.pendingObjectUrl = null;
    if (!state.disposed && requestVersion === state.imageRequestVersion) {
      updateSampleButtonState();
      updateSceneStatus("This image could not be opened. Please try another file.", "error");
    }
    return;
  }

  if (state.disposed || requestVersion !== state.imageRequestVersion) {
    URL.revokeObjectURL(objectUrl);
    return;
  }

  state.pendingObjectUrl = null;
  const previousObjectUrl = state.objectUrl;
  state.objectUrl = objectUrl;
  session.image = {
    kind: "upload",
    file,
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
  addTrackedListener(window, "resize", updateSliderValuePositions);
  addTrackedListener(window, "resize", updatePreviewImageBounds);
  addTrackedListener(elements.original, "load", updatePreviewImageBounds);
  addTrackedListener(elements.preview, "load", updatePreviewImageBounds);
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
    updateVision();
    revealDiopterValue();
  });
  addTrackedListener(elements.focusSlider, "input", () => {
    updateVision();
    revealFocusValue();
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
