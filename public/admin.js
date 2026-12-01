
const config = window.MPK_CONFIG;

const loginSection = document.getElementById("login-section");
const uploadSection = document.getElementById("upload-section");
const manageSection = document.getElementById("manage-section");

const loginForm = document.getElementById("login-form");
const uploadForm = document.getElementById("upload-form");
const loginMessage = document.getElementById("login-message");
const uploadMessage = document.getElementById("upload-message");
const manageMessage = document.getElementById("manage-message");
const manageList = document.getElementById("manage-list");

const totalFiles = document.getElementById("admin-total-files");

const TOKEN_KEY = "mpk_admin_token";

function showDashboard() {
  loginSection.hidden = true;
  uploadSection.hidden = false;
  manageSection.hidden = false;

  loadAdminResources();
}

function showLogin() {
  loginSection.hidden = false;
  uploadSection.hidden = true;
  manageSection.hidden = true;
}

async function login(email, password) {
  const response = await fetch(
    `${config.supabaseUrl}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey
      },
      body: JSON.stringify({ email, password })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.msg ||
      data.message ||
      data.error_description ||
      "Login failed."
    );
  }

  sessionStorage.setItem(TOKEN_KEY, data.access_token);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Signing in...";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    await login(email, password);
    loginMessage.textContent = "";
    loginForm.reset();

    showDashboard();

  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

document.getElementById("logout-button").addEventListener("click", () => {
  sessionStorage.removeItem(TOKEN_KEY);
  uploadForm.reset();

  uploadMessage.textContent = "";
  manageMessage.textContent = "";

  showLogin();
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  uploadMessage.textContent = "Uploading your resource...";

  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    uploadMessage.textContent = "Please log in again.";
    showLogin();
    return;
  }

  const selectedFile = document.getElementById("file").files[0];

  if (!selectedFile) {
    uploadMessage.textContent = "Please choose a file.";
    return;
  }

  const formData = new FormData();

  formData.append(
    "title",
    document.getElementById("title").value.trim()
  );

  formData.append(
    "description",
    document.getElementById("description").value.trim()
  );

  formData.append(
    "category",
    document.getElementById("category").value.trim()
  );

  // Optional resource information
  formData.append(
    "youtube_url",
    document.getElementById("youtube-url").value.trim()
  );

  formData.append(
    "password_instructions",
    document.getElementById("password-instructions").value.trim()
  );

  formData.append(
    "installation_instructions",
    document.getElementById("installation-instructions").value.trim()
  );

  formData.append("file", selectedFile);

  try {
    const response = await fetch("/api/admin/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Upload failed.");
    }

    uploadMessage.textContent = "Resource uploaded successfully!";

    uploadForm.reset();

    await loadAdminResources();

  } catch (error) {
    uploadMessage.textContent = error.message;
  }
});

async function loadAdminResources() {
  manageMessage.textContent = "Loading resources...";
  manageList.replaceChildren();

  totalFiles.textContent = "...";

  try {
    const response = await fetch("/api/resources", {
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not load resources.");
    }

    const resources = Array.isArray(data)
      ? data
      : (data.resources || []);

    totalFiles.textContent = resources.length;

    if (resources.length === 0) {
      manageMessage.textContent = "No files uploaded yet.";
      return;
    }

    manageMessage.textContent = "";

    resources.forEach((resource) => {
      const card = document.createElement("article");
      card.className = "resource-card";

      const title = document.createElement("h3");
      title.textContent = resource.title || "Untitled file";

      const category = document.createElement("p");
      category.textContent =
        "Category: " + (resource.category || "Other");

      const description = document.createElement("p");
      description.textContent =
        resource.description || "No description provided.";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.className = "primary-btn";

      deleteButton.addEventListener("click", async () => {
        const confirmed = confirm(
          `Are you sure you want to delete "${resource.title || "this file"}"?`
        );

        if (!confirmed) return;

        deleteButton.disabled = true;
        deleteButton.textContent = "Deleting...";

        try {
          const token = sessionStorage.getItem(TOKEN_KEY);

          if (!token) {
            throw new Error("Please log in again.");
          }

          const deleteResponse = await fetch("/api/admin/delete", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ id: resource.id })
          });

          const result = await deleteResponse.json();

          if (!deleteResponse.ok) {
            throw new Error(result.error || "Delete failed.");
          }

          await loadAdminResources();

        } catch (error) {
          alert(error.message);

          deleteButton.disabled = false;
          deleteButton.textContent = "Delete";
        }
      });

      card.append(
        title,
        category,
        description,
        deleteButton
      );

      manageList.appendChild(card);
    });

  } catch (error) {
    totalFiles.textContent = "--";
    manageMessage.textContent = error.message;
  }
}

// Restore dashboard during the current browser session.
if (sessionStorage.getItem(TOKEN_KEY)) {
  showDashboard();
} else {
  showLogin();
}
