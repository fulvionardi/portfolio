# Portfolio Website

A static portfolio site with expandable project cards. No build step.

## Running it locally

3D previews (`.glb` models) can't load from a page opened by double-clicking `index.html`, so serve the folder instead:

```
py -m http.server 8000
```

Then open http://localhost:8000. (Everything else also works when opening `index.html` directly.)

## Editing content

- **Projects**: edit `projects.js`. Each entry has a title, summary, skills, year, image, description, highlights and links.
- **Images**: put them in `assets/` and set `image: "assets/your-file.png"` on the project.
- **Name, intro, about, contact**: edit `index.html` (search for "Placeholder").
- **Colors**: set `data-palette` on `<html>` in `index.html` to `marigold` (default, `#FEBD69`), `lavender`, `sage`, `sky`, `rose` or `butter`. The cards use the same colour.
- **Deep links**: `yoursite/#blue-and-go` opens that project card, and opening a card updates the URL so it can be copied. Set each project's `id` in `projects.js` (defaults to a slug of the title). An unknown hash scrolls to the projects section.
