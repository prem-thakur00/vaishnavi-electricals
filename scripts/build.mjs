import { rmSync, cpSync, readFileSync, writeFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
let html = readFileSync("public/index.html", "utf8");
const domain =
  process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
const live =
  domain &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");
if (live) {
  const url = new URL(domain.includes("://") ? domain : `https://${domain}`);
  if (url.protocol !== "https:") throw Error("Use an HTTPS production domain");
  const base = url.origin + "/";
  html = html
    .replace('href="./" rel="canonical"', `href="${base}" rel="canonical"`)
    .replace(
      "<head>",
      `<head><meta property="og:url" content="${base}"><meta property="og:image" content="${base}share-preview.jpg"><meta name="twitter:image" content="${base}share-preview.jpg">`,
    )
    .replace('"@type": "WebSite",', `"@type":"WebSite","url":"${base}",`);
  writeFileSync(
    "dist/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}</loc></url></urlset>`,
  );
  writeFileSync(
    "dist/robots.txt",
    `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`,
  );
  if (process.env.GOOGLE_VERIFICATION) {
    const token = process.env.GOOGLE_VERIFICATION;
    if (!/^[\w-]+$/.test(token)) throw Error("Use the verification token only");
    html = html.replace(
      "<head>",
      `<head><meta name="google-site-verification" content="${token}">`,
    );
  }
} else {
  if (process.env.VERCEL_ENV === "production")
    throw Error("Set SITE_URL to your production URL");
  html = html.replace("<head>", '<head><meta name="robots" content="noindex">');
  writeFileSync("dist/robots.txt", "User-agent: *\nDisallow: /\n");
}
writeFileSync("dist/index.html", html);
