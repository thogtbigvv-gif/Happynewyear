# A Christmas Letter

A small, quiet New Year greeting in a cozy, romantic vintage style, written in Mongolian (`lang="mn"`). The opening plays by itself from start to finish in about six seconds: a sealed envelope opens, a flower blooms out of it and fills the screen. Then the flowers grow into a full bouquet, soften and dissolve into a tree by a winter window with letters hanging from its branches. Below the tree are a few old printed photographs, a short New Year wish and a closing line.

Plain HTML, CSS and JavaScript. Nothing to install and no build step.

## Run it

- **Locally:** open `index.html` in a browser, or serve the folder with
  `python3 -m http.server` and visit `http://localhost:8000`.
- **Online:** upload the folder to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Make it yours

All the personal text is in **`js/content.js`**. Every personal field currently holds a neutral placeholder in square brackets, such as `[Захидлын гарчиг]` or `[Нэр]`. Replace each one with your own words.

| Field | What it changes |
| --- | --- |
| `sender` | the signature in the footer; leave it `""` to hide it |
| `year` | the new year: rolls over in the wish section and drives the countdown |
| `letters` | 4 placeholder letters (up to 6 fit on the tree): `label`, `date` (leave `""` to hide it), `greeting`, `body` (paragraphs), `signoff`, `signature` |
| `secret` | the note behind the tiny pocket-watch ornament |
| `memories` | the old prints: `src`, `caption`, and the `note` written on the back (tap a print to turn it over). Set `memories: []` to remove the section entirely |
| `wish` | the New Year wish, one line per entry |

**Photos:** put your pictures in `assets/memories/` and point each `src` at them. Square crops look best; a soft faded, slightly warm print effect is added automatically. The `placeholder-*.svg` files in that folder are abstract stand-ins and can be deleted once you add your own.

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
js/main.js          wiring: snow, old prints, year roll, wish, countdown, music toggle
assets/memories/    placeholder images
```

## Notes

- Palette: deep wine `#51252F`, burgundy `#67313B` and muted wine `#793F49` for the room; warm cream `#E9D8C8`, dusty rose `#A77B70`, muted champagne `#D6B98D`, soft beige `#C69B82` and forest green `#344137` as accents. They are CSS variables at the top of `css/style.css`.
- Fonts: Cormorant Garamond (headings and display), Manrope (reading text and labels) and Bad Script (signatures and photo notes only). All three include the full Mongolian Cyrillic alphabet, Ө ө Ү ү included. If you swap a font, check it has these letters, or those words fall back to a different font.
- The interface text that isn't in `content.js` (hint line, countdown, button and screen-reader labels) is in `index.html`, `js/main.js`, `js/tree.js` and `js/reader.js`.
- Works on phones and desktops, in portrait and landscape.
- Respects the visitor's *reduce motion* setting: the opening becomes a short fade (under two seconds) and letters simply fade in.
- Keyboard friendly: Tab to an envelope, Enter to open, Esc to fold the letter away. The envelope then closes and floats back to its branch.
- After every letter has been read, the little pocket watch on the tree glows faintly. It holds the secret note.
- "дугтуйг дахин нээх" in the footer replays the opening.

## Хасагдсан, дахин нэмэхгүй зүйлс · Removed on purpose — do not add back

Эдгээрийг эзэн нь шаардлагагүй гэж үзээд хассан. Дараа засвар хийхдээ буцааж бүү нэмээрэй.
The owner decided these are unnecessary. Do not bring them back in later changes.

**Нэмэлт бичиг · Extra text**
- "Чамд" гэх мэт хаяглалт, гарчиг: модны дээрх нэр, нээлтийн дугтуй дээрх бичиг · No "Чамд"-style headings or addresses (above the tree or on the opening envelope).
- Нээлтийн доорх мөр ("Шинэ жил гарахын өмнөхөн") · No line of text under the opening envelope.
- Модны дээрх "2026 — 2027" · No year line above the tree.
- "дугтуй дээр дарж нээгээрэй", "дарж нээгээрэй" зэрэг заавар · No instruction hints.
- Захидал нээгдэхэд дугтуйн дээрх гарчиг · No title on the envelope as a letter opens.
- Дугтуй, чимэглэлийн хажуугийн тайлбар бичиг, хэдэн захидал уншсаныг харуулах мөр · No labels beside envelopes and no visible "N letters read" progress text.
- Шинэ бичиг, үг, жишээ захидал, дурсамж бүү зохио — бүх хувийн үгийг эзэн нь өөрөө бичнэ · Never write letters, memories or sample messages; the owner writes all personal text.

**Нээлт · Opening**
- "Алгасах" товч байхгүй — нээлт эхнээс нь дуустал өөрөө тоглоно · No skip button; the opening always plays in full by itself.
- Шат бүрт дарж үргэлжлүүлэх шаардлагагүй · No clicking to advance each stage.

**Чимэглэл ба хэсгүүд · Decoration and sections**
- Зүрх хэлбэртэй чимэглэл, хэт олон зүрх, сарнай · No heart ornament, no excess hearts or roses.
- Лаа, том арын он, олсон дээр өлгөсөн зураг (хавчаар), галерейн тор · No candle, giant background year, photos on a string with pegs, or gallery grid.
- Хүйтэн хөх, саарал өнгө; хэт их алт; модон байшин, фермийн загвар · No cold blue/grey palette, excess gold, or wooden-cabin / farmhouse look.
- Шинэ боломж (feature) нэмэхгүй — байгаа зүйлээ л сайжруулна · No new features; only refine what exists.

