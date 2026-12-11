# Quillhive website

Static site: plain HTML, CSS and JavaScript, with Three.js (loaded from a CDN) for the 3D honeycomb on the home page. No build tools are needed to host it.

## Editing
- Page content lives in `_src/pages/*.html`. The shared header, footer, icons and contact details are in `_src/build.py`.
- After editing, run `python _src/build.py` to regenerate `index.html`, `services.html`, `work.html`, `about.html` and `contact.html`.
- Styles: `assets/css/style.css`. 3D hero: `assets/js/hive3d.js`. Menu, animations and contact form: `assets/js/main.js`.

## Preview locally
`python -m http.server 8765` in this folder, then open http://localhost:8765

## Publish on GitHub Pages
Replace the files in the `QuillHive_Labs_` repository with the contents of this folder and push. Folders starting with `_` are not published.
Old links like `/services` keep working, because GitHub Pages serves `services.html` for them.

## Contact form
The form has no server. "Send on WhatsApp" opens WhatsApp with the message filled in for 0312 6592340, and "Send by email" opens the visitor's email app addressed to quillhivelabs@gmail.com.
