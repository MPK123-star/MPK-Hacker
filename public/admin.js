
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
    throw new Error(data.msg || data.message || data.error_description || "Login failed.");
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
    showDashboard();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

document.getElementById("logout-button").addEventListener("click", () => {
  sessionStorage.removeItem(TOKEN_KEY);
  showLogin();
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  uploadMessage.textContent = "Uploading...";

  const token = sessionStorage.getItem(TOKEN_KEY);
  const formData = new FormData();

  formData.append("title", document.getElementById("title").value.trim());
  formData.append("description", document.getElementById("description").value.trim());
  formData.append("category", document.getElementById("category").value.trim());
  formData.append("file", document.getElementById("file").files[0]);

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

    uploadMessage.textContent = "Upload successful!";
    uploadForm.reset();
    await loadAdminResources();

  } catch (error) {
    uploadMessage.textContent = error.message;
  }
});

async function loadAdminResources() {
  manageMessage.textContent = "Loading files...";
  manageList.replaceChildren();

  try {
    const response = await fetch("/api/resources");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not load files.");
    }

    const resources = Array.isArray(data)
      ? data
      : (data.resources || []);

    if (resources.length === 0) {
      manageMessage.textContent = "No files uploaded yet.";
      return;
    }

    manageMessage.textContent = "";

    resources.forEach((resource) => {
      const card = document.createElement("div");
      card.className = "resource-card";

      const title = document.createElement("h3");
      title.textContent = resource.title || "Untitled file";

      const category = document.createElement("p");
      category.textContent = "Category: " + (resource.category || "Other");

      const description = document.createElement("p");
      description.textContent = resource.description || "";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.className = "primary-btn";

      deleteButton.addEventListener("click", async () => {
        const confirmed = confirm(
          `Are you sure you want to delete "${resource.title}"?`
        );

        if (!confirmed) return;

        deleteButton.disabled = true;
        deleteButton.textContent = "Deleting...";

        try {
          const token = sessionStorage.getItem(TOKEN_KEY);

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

      card.append(title, category, description, deleteButton);
      manageList.appendChild(card);
    });

  } catch (error) {
    manageMessage.textContent = error.message;
  }
}

if (sessionStorage.getItem(TOKEN_KEY)) {
  showDashboard();
} else {
  showLogin();
}
