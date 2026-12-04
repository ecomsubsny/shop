# NYC Balloon Shop – Website

Home page for NYC Balloon Shop: balloon delivery and event decoration in New York City.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The page (all text and sections) |
| `style.css` | Colors, fonts and layout (desktop, tablet and phone) |
| `script.js` | Mobile menu, FAQ accordion, footer year |
| `images/` | Balloon photos (one file per card – replace with your own photos using the same file name) |
| `fonts/`, `vendor/fontawesome/` | Bundled font and icons |

## Preview

Open `index.html` in any browser, or turn on **GitHub Pages**
(Settings → Pages → Branch: `main`, folder `/root`) to get a live link.

## Things to update

- **Reviews** – the two review cards in `index.html` are placeholders. Replace them with real customer reviews.
- **Inquiry form** – it currently opens the visitor's email app addressed to `nycballoonshop@gmail.com`.
  To receive submissions directly, connect it to a form service (e.g. Formspree) by changing the form's `action`.
- **Social links** – set the Facebook, Instagram, TikTok and YouTube URLs in the footer (`href="#"`).
- **Photos** – the current images were taken from the design mockup; full-size photos will look sharper.
- **Illustrated cards** – cards without a photo yet (holidays, corporate openings, school, religious events, etc.) show a balloon illustration.
  To use a photo instead, replace that card's `<div class="art" …>…</div>` with `<img src="images/your-photo.jpg" alt="">`.
