
const resourceList = document.getElementById("resource-list");

document.getElementById("year").textContent =
  new Date().getFullYear();

let allResources = [];

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function renderResources(resources) {
  resourceList.replaceChildren();

  if (!resources.length) {
    resourceList.appendChild(
      createElement("p", "", "No resources found.")
    );
    return;
  }

  resources.forEach(resource => {
    const card = createElement("article", "resource-card");

    const category = createElement(
      "span",
      "resource-category",
      resource.category || "Gaming Resource"
    );

    const title = createElement(
      "h3",
      "resource-title",
      resource.title || "Untitled Resource"
    );

    const description = createElement(
      "p",
      "resource-description",
      resource.description || "Explore this free gaming resource."
    );

    const buttons = createElement("div", "resource-actions");

    const detailsButton = createElement(
      "a",
      "secondary-btn",
      "View Details →"
    );

    detailsButton.href =
      "/resource.html?id=" + encodeURIComponent(resource.id);

    const downloadButton = createElement(
      "a",
      "primary-btn",
      "Download Free →"
    );

    downloadButton.href =
      "/api/download?id=" + encodeURIComponent(resource.id);

    buttons.append(detailsButton, downloadButton);

    card.append(category, title, description, buttons);
    resourceList.appendChild(card);
  });
}

function filterResources() {
  const searchInput = document.getElementById("search");
  const categoryFilter = document.getElementById("category-filter");

  const searchText = searchInput
    ? searchInput.value.toLowerCase().trim()
    : "";

  const selectedCategory = categoryFilter
    ? categoryFilter.value
    : "all";

  const filtered = allResources.filter(resource => {
    const matchesSearch =
      (resource.title || "").toLowerCase().includes(searchText) ||
      (resource.description || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "all" ||
      resource.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  renderResources(filtered);
}

async function loadResources() {
  resourceList.textContent = "Loading resources...";

  try {
    const response = await fetch("/api/resources", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load resources.");
    }

    const data = await response.json();

    allResources = Array.isArray(data.resources)
      ? data.resources
      : [];

    filterResources();

  } catch (error) {
    console.error(error);

    resourceList.textContent =
      "Unable to load resources. Please refresh the page.";
  }
}

const searchInput = document.getElementById("search");
const categoryFilter = document.getElementById("category-filter");

if (searchInput) {
  searchInput.addEventListener("input", filterResources);
}

if (categoryFilter) {
  categoryFilter.addEventListener("change", filterResources);
}

loadResources();
