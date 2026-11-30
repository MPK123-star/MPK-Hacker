
export async function onRequestPost({ request, env }) {
  try {
    const authHeader = request.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return Response.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);

    const authResponse = await fetch(
      `${env.SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!authResponse.ok) {
      return Response.json(
        { error: "Your login session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const user = await authResponse.json();

    const admins = (env.ADMIN_EMAILS || "")
      .split(",")
      .map(email => email.trim().toLowerCase())
      .filter(Boolean);

    const userEmail = String(user.email || "")
      .trim()
      .toLowerCase();

    if (!userEmail || !admins.includes(userEmail)) {
      return Response.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const form = await request.formData();

    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const category = String(form.get("category") || "").trim();
    const file = form.get("file");

    if (!title || !category || !file || typeof file.size !== "number") {
      return Response.json(
        { error: "Please fill in all required fields and choose a file." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > 50 * 1024 * 1024) {
      return Response.json(
        { error: "File must be smaller than 50 MB and not empty." },
        { status: 400 }
      );
    }

    const allowedExtensions = [
      "apk", "zip", "ini", "cfg", "txt", "json"
    ];

    const extension = (file.name.split(".").pop() || "").toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      return Response.json(
        { error: "This file type is not allowed." },
        { status: 400 }
      );
    }

    const fileKey = `${crypto.randomUUID()}.${extension}`;

    const uploadResponse = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${fileKey}`,
      {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": file.type || "application/octet-stream",
          "x-upsert": "false"
        },
        body: file
      }
    );

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      return Response.json(
        { error: "Storage upload failed: " + error },
        { status: 500 }
      );
    }

    const databaseResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources`,
      {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          title,
          description,
          category,
          file_key: fileKey,
          is_public: true
        })
      }
    );

    if (!databaseResponse.ok) {
      await fetch(
        `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${fileKey}`,
        {
          method: "DELETE",
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
          }
        }
      );

      const error = await databaseResponse.text();
      return Response.json(
        { error: "Database save failed: " + error },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      message: "File uploaded successfully!"
    });

  } catch (error) {
    return Response.json(
      { error: "Server error: " + error.message },
      { status: 500 }
    );
  }
}
