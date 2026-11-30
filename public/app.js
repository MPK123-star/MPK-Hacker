
const resourceList = document.getElementById("resource-list");

document.getElementById("year").textContent =
  new Date().getFullYear();

async function loadResources() {
  resourceList.innerHTML = "<p>Loading resources...</p>";

  try {
    const response = await fetch("/api/resources");

    if (!response.ok) {
      throw new Error("Could not load resources.");
    }

    const result = await response.json();
    const resources = Array.isArray(result)
      ? result
      : result.resources || [];

    resourceList.innerHTML = "";

    if (resources.length === 0) {
      resourceList.innerHTML =
        "<p>No files available yet. Check back soon!</p>";
      return;
    }

    resources.forEach((file) => {
      const card = document.createElement("article");
      card.className = "resource-card";

      const title = document.createElement("h3");
      title.textContent = file.title || file.name || "Gaming Resource";

      const description = document.createElement("p");
      description.textContent =
        file.description || "Gaming resource available for download.";

      const category = document.createElement("p");
      category.textContent = "Category: " + (file.category || "General");

      const download = document.createElement("a");
      download.textContent = "Download Free";
      download.href =
        "/api/download?id=" + encodeURIComponent(file.id);
      download.setAttribute("aria-label", "Download " + title.textContent);

      card.append(title, description, category, download);
      resourceList.appendChild(card);
    });

  } catch (error) {
    resourceList.innerHTML =
      "<p>Unable to load files right now. Please try again later.</p>";
    console.error(error);
  }
}

loadResources();
