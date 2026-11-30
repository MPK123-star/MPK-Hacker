
export async function onRequestPost({ request, env }) {
  let uploadedKey = null;

  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return Response.json({ error: "Please sign in." }, { status: 401 });
    }

    const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`
      }
    });

    if (!userResponse.ok) {
      return Response.json({ error: "Invalid login." }, { status: 401 });
    }

    const user = await userResponse.json();
    const admins = (env.ADMIN_EMAILS || "")
      .split(",")
      .map(email => email.trim().toLowerCase());

    if (!admins.includes(String(user.email || "").trim().toLowerCase())) {
      return Response.json({ error: "Admin access required." }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const category = String(form.get("category") || "").trim();

    if (!file || typeof file === "string" || !title || !category) {
      return Response.json({ error: "Complete all required fields." }, { status: 400 });
    }

    if (file.size > 50 * 1024 * 1024) {
      return Response.json({ error: "Maximum file size is 50 MB." }, { status: 400 });
    }

    const extension = (file.name || "").split(".").pop().toLowerCase();
    const allowed = ["apk", "zip", "ini", "cfg", "txt", "json"];

    if (!allowed.includes(extension)) {
      return Response.json({ error: "File type not allowed." }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const key = `${id}.${extension}`;
    uploadedKey = key;

    const uploadResponse = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${key}`,
      {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/octet-stream",
          "x-upsert": "false"
        },
        body: file
      }
    );

    if (!uploadResponse.ok) {
      return Response.json({ error: "Storage upload failed." }, { status: 500 });
    }

    const dbResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/resources`, {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({
        id,
        title,
        description,
        category,
        file_key: key,
        is_public: true
      })
    });

    if (!dbResponse.ok) {
      await fetch(
        `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${key}`,
        {
          method: "DELETE",
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
          }
        }
      );

      return Response.json({ error: "Could not save resource details." }, { status: 500 });
    }

    return Response.json({ success: true, id });

  } catch (error) {
    return Response.json({ error: "Upload failed. Check server settings." }, { status: 500 });
  }
}
