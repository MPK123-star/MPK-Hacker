
export async function onRequestGet({ request, env }) {
  try {
    const id = new URL(request.url).searchParams.get("id");

    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      return Response.json(
        { error: "Invalid file ID." },
        { status: 400 }
      );
    }

    const dbResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources?select=id,title,file_key&id=eq.${encodeURIComponent(id)}&is_public=eq.true`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!dbResponse.ok) {
      return Response.json(
        { error: "Could not find file." },
        { status: 404 }
      );
    }

    const resources = await dbResponse.json();
    const resource = resources[0];

    if (!resource) {
      return Response.json(
        { error: "File not found." },
        { status: 404 }
      );
    }

    // Retrieve the file from private Supabase storage.
    const storageResponse = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/authenticated/mpk-hacker-files/${encodeURIComponent(resource.file_key)}`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!storageResponse.ok) {
      return Response.json(
        { error: "File is unavailable." },
        { status: 404 }
      );
    }

    // Count the download after storage successfully returns the file.
    // A statistics error must never prevent the download.
    try {
      const countResponse = await fetch(
        `${env.SUPABASE_URL}/rest/v1/rpc/increment_resource_download`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
          },
          body: JSON.stringify({
            resource_id: id
          })
        }
      );

      if (!countResponse.ok) {
        console.error("Download counter update failed.");
      }
    } catch (countError) {
      console.error("Download counter unavailable.");
    }

    const safeName = (resource.title || "download")
      .replace(/[^a-zA-Z0-9 _-]/g, "")
      .slice(0, 80) || "download";

    return new Response(storageResponse.body, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });

  } catch (error) {
    return Response.json(
      { error: "Download failed." },
      { status: 500 }
    );
  }
}
