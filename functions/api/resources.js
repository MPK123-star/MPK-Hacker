
export async function onRequestGet({ env }) {
  try {
    const response = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources?select=id,title,description,category,created_at,download_count,youtube_url,password_instructions,installation_instructions&is_public=eq.true&order=created_at.desc`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!response.ok) {
      return Response.json(
        { error: "Could not load resources." },
        { status: 500 }
      );
    }

    const resources = await response.json();

    return Response.json(
      { resources },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    return Response.json(
      { error: "Server error." },
      { status: 500 }
    );
  }
}
