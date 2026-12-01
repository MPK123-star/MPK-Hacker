
export async function onRequestGet({ env }) {
  try {
    const response = await fetch(
      `${env.SUPABASE_URL}/rest/v1/resources?select=id,created_at&is_public=eq.true&order=created_at.desc`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("Could not load resources.");
    }

    const resources = await response.json();

    const baseUrl = "https://mpk-hacker.pages.dev";

    const escapeXml = value =>
      String(value).replace(/[<>&'"]/g, character => ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;"
      })[character]);

    const staticPages = [
      "/",
      "/tutorials.html",
      "/contact.html",
      "/privacy.html"
    ];

    const staticUrls = staticPages.map(path => `
      <url>
        <loc>${baseUrl}${path}</loc>
      </url>
    `);

    const resourceUrls = resources.map(resource => {
      const url =
        `${baseUrl}/resource.html?id=${encodeURIComponent(resource.id)}`;

      const lastmod = resource.created_at
        ? `<lastmod>${escapeXml(new Date(resource.created_at).toISOString())}</lastmod>`
        : "";

      return `
        <url>
          <loc>${escapeXml(url)}</loc>
          ${lastmod}
        </url>
      `;
    });

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        ${staticUrls.join("")}
        ${resourceUrls.join("")}
      </urlset>`;

    return new Response(sitemap, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300"
      }
    });

  } catch (error) {
    return new Response("Could not generate sitemap.", {
      status: 500
    });
  }
}

