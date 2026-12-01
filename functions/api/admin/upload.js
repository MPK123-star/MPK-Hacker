
export async function onRequestPost({ request, env }) {
  let uploadedFileKey = null;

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

    // Optional information
    const youtubeUrl = String(form.get("youtube_url") || "").trim();
    const passwordInstructions = String(
      form.get("password_instructions") || ""
    ).trim();

    const installationInstructions = String(
      form.get("installation_instructions") || ""
    ).trim();

    const file = form.get("file");

    if (!title || !category || !file || typeof file.size !== "number") {
      return Response.json(
        { error: "Please fill in all required fields and choose a file." },
        { status: 400 }
      );
    }

    if (
      title.length > 150 ||
      category.length > 80 ||
      description.length > 3000 ||
      passwordInstructions.length > 2000 ||
      installationInstructions.length > 5000
    ) {
      return Response.json(
        { error: "One or more text fields are too long." },
        { status: 400 }
      );
    }

    // Validate optional YouTube link
    if (youtubeUrl) {
      try {
        const parsedUrl = new URL(youtubeUrl);

        const allowedHosts = [
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "youtu.be",
          "www.youtube-nocookie.com"
        ];

        if (
          parsedUrl.protocol !== "https:" ||
          !allowedHosts.includes(parsedUrl.hostname)
        ) {
          throw new Error("Invalid YouTube URL");
        }
      } catch {
        return Response.json(
          { error: "Please enter a valid HTTPS YouTube link." },
          { status: 400 }
        );
      }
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
    uploadedFileKey = fileKey;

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
          is_public: true,

          // Optional fields
          youtube_url: youtubeUrl || null,
          password_instructions: passwordInstructions || null,
          installation_instructions: installationInstructions || null
        })
      }
    );

    if (!databaseResponse.ok) {
      const error = await databaseResponse.text();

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

      uploadedFileKey = null;

      return Response.json(
        { error: "Database save failed: " + error },
        { status: 500 }
      );
    }

    uploadedFileKey = null;

    return Response.json({
      success: true,
      message: "File uploaded successfully!"
    });

  } catch (error) {
    // Clean up storage if an unexpected error occurs after upload
    if (uploadedFileKey) {
      await fetch(
        `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${uploadedFileKey}`,
        {
          method: "DELETE",
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
          }
        }
      ).catch(() => {});
    }

    return Response.json(
      { error: "Server error: " + error.message },
      { status: 500 }
    );
  }
}
