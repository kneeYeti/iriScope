(function () {
document.querySelectorAll("[data-home-copy]").forEach((node) => {
  const conditionKey = node.dataset.homeCopy;
  node.textContent = window.getIriscopeCondition(conditionKey).lensCopy;
});

document.querySelectorAll("[data-home-fact-title]").forEach((node) => {
  const conditionKey = node.dataset.homeFactTitle;
  node.textContent = window.getIriscopeCondition(conditionKey).factTitle;
});

document.querySelectorAll("[data-home-fact-text]").forEach((node) => {
  const conditionKey = node.dataset.homeFactText;
  node.textContent = window.getIriscopeCondition(conditionKey).factText;
});

const lensContainer = document.querySelector(".lens-container");
const lenses = lensContainer?.querySelectorAll("a.lens") || [];
const app = window.IRISCOPE_APP;
let isInViewport = false;
let visibilityObserver = null;
let rippleTimer = null;
let activeRipple = null;

function updateMotionState() {
  lensContainer.classList.toggle("motion-suspended", document.hidden || !isInViewport);
}

if (lensContainer) {
  if ("IntersectionObserver" in window) {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      isInViewport = entry.isIntersecting;
      updateMotionState();
    });
    visibilityObserver.observe(lensContainer);
  } else {
    isInViewport = true;
  }

  document.addEventListener("visibilitychange", updateMotionState);
  updateMotionState();
}

function goTo(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  clearTimeout(rippleTimer);
  activeRipple?.remove();
  const ripple = document.createElement("span");
  ripple.classList.add("ripple");

  const lens = event.currentTarget;
  const destination = lens.href;
  const rect = lens.getBoundingClientRect();
  const x = event.detail ? event.clientX - rect.left : rect.width / 2;
  const y = event.detail ? event.clientY - rect.top : rect.height / 2;

  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;

  lens.appendChild(ripple);
  activeRipple = ripple;

  rippleTimer = setTimeout(() => {
    ripple.remove();
    activeRipple = null;
    rippleTimer = null;
    if (window.IRISCOPE_APP?.navigate && /^https?:$/.test(window.location.protocol)) {
      window.IRISCOPE_APP.navigate(destination);
      return;
    }
    window.location.href = destination;
  }, 400);
}

lenses.forEach((lens) => lens.addEventListener("click", goTo));
if (app) app.homepage = {
  dispose() {
    visibilityObserver?.disconnect();
    document.removeEventListener("visibilitychange", updateMotionState);
    clearTimeout(rippleTimer);
    activeRipple?.remove();
    lenses.forEach((lens) => lens.removeEventListener("click", goTo));
    app.homepage = null;
  }
};
})();
