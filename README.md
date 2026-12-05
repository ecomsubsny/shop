# NYC Balloon Shop – Website

Home page for NYC Balloon Shop: balloon delivery and event decoration in New York City.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The page (all text and sections) |
| `style.css` | Colors, fonts and layout (desktop, tablet and phone) |
| `script.js` | Mobile menu, FAQ accordion, footer year |
| `images/art/` | Card, hero and price pictures (vector SVG – never pixelated) |
| `fonts/`, `vendor/fontawesome/` | Bundled font and icons |

## Preview

Open `index.html` in any browser, or turn on **GitHub Pages**
(Settings → Pages → Branch: `main`, folder `/root`) to get a live link.

## Things to update

- **Reviews** – the two review cards in `index.html` are placeholders. Replace them with real customer reviews.
- **Inquiry form** – it currently opens the visitor's email app addressed to `nycballoonshop@gmail.com`.
  To receive submissions directly, connect it to a form service (e.g. Formspree) by changing the form's `action`.
- **Social links** – set the Facebook, Instagram, TikTok and YouTube URLs in the footer (`href="#"`).
- **Pictures** – every card, the hero and the price cards use vector illustrations in `images/art/` (SVG, sharp at any size).
  To use a real photo instead, put it in `images/` and change that card's `src="images/art/....svg"` to your photo's file name.
