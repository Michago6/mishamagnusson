# Misha Magnusson

Static site. Run `python3 -m http.server 4173 --bind 127.0.0.1 --directory docs`
and open http://127.0.0.1:4173. The Three.js bundle is included for static hosting. Run `npm ci` and `npm run build` after editing `src/cube.js`.

GitHub Pages serves `/docs` from `main` at [mishamagnusson.com](https://mishamagnusson.com).

- Edit CV entries and projects in [docs/app.js](docs/app.js). Use `#cv` for the full CV or `#cv/farm` for Harvest Valley.
- Update docs/resume.html separately and print to A4, with browser headers and footers off, as docs/cv.pdf.
- The homepage normally renders the interactive cube from [src/cube.js](src/cube.js).
  When WebGL 2 is unavailable, the exploded view uses [docs/assets/cube.webp](docs/assets/cube.webp).
  If you change the drawing's layout, update the pin and line positions in the `parts` array in [docs/app.js](docs/app.js).
- Keep private material, original CV and unpublished project details outside the repository.
  Check external profiles for identifying links before publishing.
- Local fonts: Inter and IBM Plex Mono. Licenses are in docs/assets.
