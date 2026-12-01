
const detailsContainer = document.getElementById("resource-details");

document.getElementById("year").textContent =
  new Date().getFullYear();

function updateSEO(resource) {
  const title = resource.title || "Gaming Resource";
  const description = (
    resource.description ||
    "Explore free gaming resources and downloads on MPK-Hacker."
  ).replace(/\s+/g, " ").trim().slice(0, 155);

  document.title = `${title} | MPK-Hacker`;

  document.getElementById("page-description")
    .setAttribute("content", description);

  document.getElementById("og-title")
    .setAttribute("content", document.title);

  document.getElementById("og-description")
    .setAttribute("content", description);

  const canonical = document.querySelector('link[rel="canonical"]');

  if (canonical) {
    canonical.href = window.location.href;
  }

  const ogUrl = document.querySelector('meta[property="og:url"]');

  if (ogUrl) {
    ogUrl.setAttribute("content", window.location.href);
  }
}

async function loadResourceDetails() {
  const resourceId = new URLSearchParams(
    window.location.search
  ).get("id");

  if (!resourceId) {
    detailsContainer.textContent = "No resource was selected.";
    return;
  }

  try {
    const response = await fetch("/api/resources", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load resources.");
    }

    const data = await response.json();

    const resource = (data.resources || []).find(
      item => item.id === resourceId
    );

    if (!resource) {
      detailsContainer.textContent =
        "Resource not found or no longer available.";
      return;
    }

    updateSEO(resource);

    detailsContainer.replaceChildren();

    function addTextBlock(label, value) {
      if (!value || !value.trim()) return;

      const block = document.createElement("section");
      block.className = "details-block";

      const heading = document.createElement("h2");
      heading.textContent = label;

      const paragraph = document.createElement("p");
      paragraph.textContent = value;

      block.append(heading, paragraph);
      detailsContainer.appendChild(block);
    }

    const category = document.createElement("p");
    category.className = "details-category";
    category.textContent = resource.category || "Gaming Resource";

    const title = document.createElement("h1");
    title.textContent = resource.title || "Untitled Resource";

    const description = document.createElement("p");
    description.textContent =
      resource.description || "No description provided.";

    detailsContainer.append(category, title, description);

    addTextBlock(
      "🔐 Password Information",
      resource.password_instructions
    );

    addTextBlock(
      "📥 Installation Instructions",
      resource.installation_instructions
    );

    if (resource.youtube_url) {
      try {
        const videoUrl = new URL(resource.youtube_url);

        const allowedHosts = [
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "youtu.be",
          "www.youtube-nocookie.com"
        ];

        if (
          videoUrl.protocol === "https:" &&
          allowedHosts.includes(videoUrl.hostname)
        ) {
          const videoSection = document.createElement("section");
          videoSection.className = "details-block";

          const heading = document.createElement("h2");
          heading.textContent = "▶ Video Tutorial";

          const link = document.createElement("a");
          link.href = videoUrl.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Watch Tutorial";

          videoSection.append(heading, link);
          detailsContainer.appendChild(videoSection);
        }
      } catch (error) {
        console.warn("Invalid tutorial link.");
      }
    }

    const count = document.createElement("p");
    count.className = "details-count";
    count.textContent =
      "Downloads: " + (Number(resource.download_count) || 0);

    const actions = document.createElement("div");
    actions.className = "details-actions";

    const download = document.createElement("a");
    download.className = "primary-btn";
    download.href =
      "/api/download?id=" + encodeURIComponent(resource.id);
    download.textContent = "Download Free →";

    actions.appendChild(download);
    detailsContainer.append(count, actions);

  } catch (error) {
    console.error(error);

    detailsContainer.textContent =
      "Something went wrong while loading this resource. Please try again.";
  }
}

loadResourceDetails();
