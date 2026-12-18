# A Christmas Letter

A small interactive Christmas and New Year gift, written in Mongolian (`lang="mn"`): a sealed envelope opens, a rose blooms out of it and fills the screen with flowers. Then the flowers drift away and show a Christmas tree with letters hanging from its branches.

Plain HTML, CSS and JavaScript. Nothing to install and no build step.

## Run it

- **Locally:** open `index.html` in a browser, or serve the folder with
  `python3 -m http.server` and visit `http://localhost:8000`.
- **Online:** upload the folder to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Make it yours

All the personal text is in **`js/content.js`**:

| Field | What it changes |
| --- | --- |
| `recipient` | the whole title above the tree, e.g. "Хайртдаа". Mongolian marks "for" with a suffix, so write the name with it: "Сараадаа", "Хонгортоо" |
| `sender` | the closing signature in the footer |
| `year` | the year in the wish section and the countdown |
| `opening` | the line under the first envelope and what is written on it |
| `letters` | up to 6 letters: `label`, `date`, `greeting`, `body` (paragraphs), `signoff`, `signature` |
| `secret` | the note behind the tiny heart ornament |
| `memories` | the photographs on the string: `src`, `caption`, and the `note` on the back |
| `wish` | the New Year wish, one line per entry |

**Photos:** put your pictures in `assets/memories/` and point each `src` at them. Portrait photos at about 4:5 look best. The illustrated SVGs in that folder are placeholders.

**Music:** the music toggle plays a soft music-box version of *Silent Night*, synthesised in the browser, so there is no file to load. It never plays until the visitor presses the toggle. To use your own song, add the file to `assets/` and put this line at the bottom of `content.js`:

```js
window.GIFT_MUSIC_SRC = "assets/our-song.mp3";
```

## What's inside

```
index.html          page structure
css/style.css       all styling and most of the motion
js/content.js       ← your words
js/flowers.js       canvas flower engine (petal sprites, blooming)
js/opening.js       envelope → rose → flower flood → reveal
js/tree.js          the procedurally drawn SVG tree, hanging letters, secret ornament
js/reader.js        envelope-to-letter animation and the secret note
js/music.js         Web Audio music box
js/main.js          wiring: snow, memories, wish, countdown, music toggle
assets/memories/    placeholder photographs
```

## Notes

- Fonts: Cormorant Garamond (text), Bad Script (script lettering) and Caveat (handwriting). All three include the full Mongolian Cyrillic alphabet, Ө ө Ү ү included. If you swap a font, check it has these letters, or those words fall back to a different font.
- The interface text that isn't in `content.js` (progress line, countdown, button and screen-reader labels) is in `index.html`, `js/main.js`, `js/tree.js` and `js/reader.js`.
- Works on phones and desktops, in portrait and landscape.
- Respects the visitor's *reduce motion* setting: the sequence becomes gentle fades.
- Keyboard friendly: Tab to an envelope, Enter to open, Esc to fold the letter away.
- "алгасах ›" (skip) appears during the opening; "дугтуйг дахин нээх" in the footer replays it.
