
export async function onRequestPost({ request, env }) {
  try {
    const authHeader = request.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return Response.json({ error: "Please sign in." }, { status: 401 });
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
      return Response.json({ error: "Invalid login." }, { status: 401 });
    }

    const user = await authResponse.json();

    const admins = (env.ADMIN_EMAILS || "")
      .split(",")
      .map(email => email.trim().toLowerCase())
      .filter(Boolean);

    const userEmail = String(user.email || "").trim().toLowerCase();

    if (!userEmail || !admins.includes(userEmail)) {
      return Response.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "");

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return Response.json({ error: "Invalid file ID." }, { status: 400 });
    }

    const headers = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
    };

    const lookup = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources?select=id,file_key&id=eq.${encodeURIComponent(id)}`,
      { headers }
    );

    if (!lookup.ok) {
      return Response.json({ error: "Could not find file." }, { status: 500 });
    }

    const rows = await lookup.json();
    const resource = rows[0];

    if (!resource) {
      return Response.json({ error: "File not found." }, { status: 404 });
    }

    // Delete the stored file first.
    const storageDelete = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/mpk-hacker-files/${encodeURIComponent(resource.file_key)}`,
      {
        method: "DELETE",
        headers
      }
    );

    if (!storageDelete.ok) {
      return Response.json(
        { error: "Could not delete stored file. Listing was kept." },
        { status: 500 }
      );
    }

    const dbDelete = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources?id=eq.${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          ...headers,
          Prefer: "return=minimal"
        }
      }
    );

    if (!dbDelete.ok) {
      return Response.json(
        { error: "File was removed from storage, but its listing could not be deleted." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      message: "File deleted successfully."
    });

  } catch (error) {
    return Response.json(
      { error: "Delete failed. Please try again." },
      { status: 500 }
    );
  }
}
