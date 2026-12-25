# Misha Magnusson

Static site. Run `python3 -m http.server 4173 --bind 127.0.0.1 --directory docs`
and open http://127.0.0.1:4173. The Three.js bundle is included for static hosting. Run `npm ci` and `npm run build` after editing `src/cube.js`.

GitHub Pages source: main branch, /docs. The CNAME targets mishamagnusson.com.
Check domain ownership, DNS and HTTPS in Pages before launch.

- Edit projects and experience in docs/app.js. Routes use hashes for direct links.
- Update docs/resume.html separately and print to A4, with browser headers and footers off, as docs/cv.pdf.
- Replace farm.webp with original game imagery. The fallback drawing for devices without WebGL 2
  is a concept diagram. Keep the numbered coordinates in sync if replacing cube.webp.
- Keep private material, original CV and unpublished project details outside the repository.
  Check external profiles for identifying links before publishing.
- Local fonts: Inter and IBM Plex Mono. Licenses are in docs/assets.
