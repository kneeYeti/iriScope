(function () {
const pageCondition = document.body.dataset.condition;
const conditionData = window.getIriscopeCondition(pageCondition);
const guideData = window.IRISCOPE_GUIDES[pageCondition];

document.querySelectorAll(".nav-links a").forEach((link) => {
  if (link.dataset.condition === pageCondition) {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  }
});

document.querySelectorAll("[data-guide-field]").forEach((node) => {
  const field = node.dataset.guideField;
  node.textContent = guideData[field] || "";
});

document.querySelectorAll("[data-guide-image]").forEach((image) => {
  const type = image.dataset.guideImage;
  const prefix = type === "comparison" ? "comparison" : "mechanism";
  image.src = guideData[`${prefix}Image`];
  image.alt = guideData[`${prefix}Alt`];
});

document.querySelectorAll("[data-guide-list]").forEach((list) => {
  const items = guideData[list.dataset.guideList] || [];
  items.forEach((item) => {
    const entry = document.createElement("li");
    entry.textContent = item;
    list.append(entry);
  });
});

const editorialContainer = document.querySelector("[data-guide-editorial]");
guideData.additional.forEach((item) => {
  const row = document.createElement("article");
  row.className = "editorial-row";

  const heading = document.createElement("h3");
  heading.textContent = item.title;
  row.append(heading);

  const content = document.createElement("div");
  content.className = "editorial-copy";
  item.paragraphs.forEach((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    content.append(paragraph);
  });
  row.append(content);
  editorialContainer.append(row);
});

const referenceList = document.querySelector("[data-guide-references]");
guideData.references.forEach((reference) => {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = reference.url;
  link.textContent = reference.title;
  item.append(link);
  referenceList.append(item);
});

const simulatorLink = document.querySelector("[data-guide-simulator]");
simulatorLink.href = `../Simulate/simulate.html?condition=${pageCondition}`;
simulatorLink.setAttribute("aria-label", `Open the ${conditionData.title} vision simulator`);

document.title = `Iriscope | ${guideData.title} guide`;
})();
