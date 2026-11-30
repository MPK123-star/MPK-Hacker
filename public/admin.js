
const config = window.MPK_CONFIG;
const loginForm = document.getElementById("login-form");
const uploadForm = document.getElementById("upload-form");
const uploadSection = document.getElementById("upload-section");
const loginMessage = document.getElementById("login-message");
const uploadMessage = document.getElementById("upload-message");

let accessToken = sessionStorage.getItem("mpk_admin_token");

function showDashboard() {
  document.getElementById("login-form").parentElement.hidden =
    Boolean(accessToken);
  uploadSection.hidden = !accessToken;
}

showDashboard();

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.textContent = "Signing in...";

  try {
    if (!config.supabaseUrl || !config.supabaseAnonKey ||
        config.supabaseUrl.includes("YOUR_")) {
      throw new Error("Supabase setup is not complete yet.");
    }

    const response = await fetch(
      config.supabaseUrl + "/auth/v1/token?grant_type=password",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": config.supabaseAnonKey
        },
        body: JSON.stringify({
          email: document.getElementById("email").value,
          password: document.getElementById("password").value
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.msg || result.message || "Login failed.");
    }

    accessToken = result.access_token;
    sessionStorage.setItem("mpk_admin_token", accessToken);
    loginMessage.textContent = "Login successful!";
    showDashboard();

  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  uploadMessage.textContent = "Uploading...";

  try {
    const formData = new FormData();
    formData.append("title", document.getElementById("title").value);
    formData.append("description", document.getElementById("description").value);
    formData.append("category", document.getElementById("category").value);

    const file = document.getElementById("file").files[0];

    if (!file) {
      throw new Error("Please choose a file.");
    }

    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + accessToken
      },
      body: formData
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Upload failed.");
    }

    uploadMessage.textContent = "Upload successful!";
    uploadForm.reset();

  } catch (error) {
    uploadMessage.textContent = error.message;
  }
});

document.getElementById("logout-button").addEventListener("click", () => {
  sessionStorage.removeItem("mpk_admin_token");
  accessToken = null;
  uploadForm.reset();
  loginForm.reset();
  loginMessage.textContent = "Signed out.";
  showDashboard();
});

