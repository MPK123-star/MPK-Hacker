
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

function createResourceControls() {
  const section = document.getElementById("resources");
  const controls = createElement("div", "resource-controls");

  const search = document.createElement("input");
  search.type = "search";
  search.id = "resource-search";
  search.placeholder = "Search gaming resources...";
  search.setAttribute("aria-label", "Search resources");

  const category = document.createElement("select");
  category.id = "category-filter";
  category.setAttribute("aria-label", "Filter by category");

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All Categories";
  category.appendChild(allOption);

  const count = createElement(
    "p",
    "resource-count",
    "Loading resources..."
  );
  count.id = "resource-count";

  controls.append(search, category, count);
  section.insertBefore(controls, resourceList);

  search.addEventListener("input", filterResources);
  category.addEventListener("change", filterResources);
}

function updateCategories() {
  const categoryFilter = document.getElementById("category-filter");

  const categories = [
    ...new Set(
      allResources.map(file =>
        String(file.category || "General").trim()
      )
    )
  ].sort();

  categoryFilter.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All Categories";
  categoryFilter.appendChild(allOption);

  categories.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categoryFilter.appendChild(option);
  });
}

function filterResources() {
  const searchValue = document
    .getElementById("resource-search")
    .value.trim()
    .toLowerCase();

  const selectedCategory =
    document.getElementById("category-filter").value;

  const filtered = allResources.filter(file => {
    const title = String(file.title || file.name || "").toLowerCase();
    const description = String(file.description || "").toLowerCase();
    const category = String(file.category || "General").trim();

    const matchesSearch =
      title.includes(searchValue) ||
      description.includes(searchValue) ||
      category.toLowerCase().includes(searchValue);

    const matchesCategory =
      selectedCategory === "all" ||
      category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  renderResources(filtered);

  document.getElementById("resource-count").textContent =
    `Showing ${filtered.length} of ${allResources.length} resources`;
}

function renderResources(resources) {
  resourceList.replaceChildren();

  if (resources.length === 0) {
    resourceList.appendChild(
      createElement(
        "p",
        "empty-message",
        "No matching resources found. Try another search."
      )
    );
    return;
  }

  resources.forEach(file => {
    const card = createElement("article", "resource-card");

    const categoryBadge = createElement(
      "span",
      "resource-category",
      file.category || "General"
    );

    const title = createElement(
      "h3",
      "",
      file.title || file.name || "Gaming Resource"
    );

    const description = createElement(
      "p",
      "",
      file.description || "Gaming resource available for download."
    );

    // View Details page
    const details = createElement(
      "a",
      "secondary-btn",
      "View Details →"
    );

    details.href =
      "/resource.html?id=" + encodeURIComponent(file.id);

    // Direct download remains available
    const download = createElement(
      "a",
      "primary-btn",
      "Download Free →"
    );

    download.href =
      "/api/download?id=" + encodeURIComponent(file.id);

    download.setAttribute(
      "aria-label",
      "Download " + title.textContent
    );

    card.append(
      categoryBadge,
      title,
      description,
      details,
      download
    );

    resourceList.appendChild(card);
  });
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

    const result = await response.json();

    allResources = Array.isArray(result)
      ? result
      : result.resources || [];

    updateCategories();
    filterResources();

  } catch (error) {
    resourceList.textContent =
      "Unable to load files right now. Please try again later.";

    document.getElementById("resource-count").textContent =
      "Resources unavailable";

    console.error(error);
  }
}

createResourceControls();
loadResources();
