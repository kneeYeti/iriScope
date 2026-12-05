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
if (lensContainer) {
  let isInViewport = false;
  let visibilityObserver = null;

  const updateMotionState = () => {
    if (!lensContainer.isConnected) {
      visibilityObserver?.disconnect();
      document.removeEventListener("visibilitychange", updateMotionState);
      return;
    }

    lensContainer.classList.toggle("motion-suspended", document.hidden || !isInViewport);
  };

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

function goTo(condition, event) {
  const conditionData = window.getIriscopeCondition(condition);
  const ripple = document.createElement("span");
  ripple.classList.add("ripple");

  const lens = event.currentTarget;
  const rect = lens.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;

  lens.appendChild(ripple);

  setTimeout(() => {
    ripple.remove();
    const destination = conditionData.entryTarget === "guide"
      ? `../conditions/${encodeURIComponent(condition)}.html`
      : `../Simulate/simulate.html?condition=${encodeURIComponent(condition)}`;

    if (window.IRISCOPE_APP?.navigate) {
      window.IRISCOPE_APP.navigate(destination);
      return;
    }

    if (conditionData.entryTarget === "guide") {
      window.location.href = `../conditions/${encodeURIComponent(condition)}.html`;
      return;
    }

    window.location.href = `../Simulate/simulate.html?condition=${encodeURIComponent(condition)}`;
  }, 400);
}

window.goTo = goTo;
})();
