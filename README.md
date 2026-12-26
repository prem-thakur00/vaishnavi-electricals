# Vaishnavi Electricals · Nanded
English and Marathi electrician portfolio. `public/css` contains styles, `public/js` controls navigation, enquiries, language and rendering, `public/js/scenes` contains the four equipment illustrations, `public/vendor` holds Three.js, and `public/assets` contains media, typefaces and lightweight animation frames.

## Release
1. Upload this folder’s **contents** to a private GitHub repository. Keep package.json and vercel.json at the root. Do not upload dist.
2. In Vercel import that repository as Other, root ./, Node 22+, npm run build, output dist. Enable system environment variables. Production uses VERCEL_PROJECT_PRODUCTION_URL. If using a custom domain, set SITE_URL to its full HTTPS origin and redeploy.
3. Verify the production homepage, phone, contact details, photos and publication rights. Check /robots.txt and /sitemap.xml. Preview builds are noindex.
4. In Google Search Console add the exact production URL prefix. Choose HTML tag, copy only its content value to GOOGLE_VERIFICATION in Vercel production, redeploy, then verify. Submit sitemap.xml and request indexing of the homepage. Do not remove verification.

Local preview: run `python3 -m http.server 8080 --directory public`. Build with `npm run build`. No dependencies needed. Three.js r160 is distributed under MIT; see vendor license. Do not list an employer’s address as a storefront.
