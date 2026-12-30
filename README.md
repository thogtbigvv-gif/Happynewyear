# A New Year Letter

A small, quiet New Year greeting in a cozy, romantic vintage style, written in Mongolian (`lang="mn"`). The opening plays by itself from start to finish in about seven seconds: a sealed envelope is set down with a little weight and opens, a flower blooms out of it and fills the screen. Then the flowers grow into a full bouquet and fall away like a curtain, revealing a tree by a winter window with letters hanging from its branches. The whole greeting is that one screen: there is nothing to scroll to below the tree.

Plain HTML, CSS and JavaScript. Nothing to install and no build step.

## Run it

- **Locally:** open `index.html` in a browser, or serve the folder with
  `python3 -m http.server` and visit `http://localhost:8000`.
- **Online:** upload the folder to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Make it yours

All the personal text is in **`js/content.js`**. Every personal field currently holds a neutral placeholder in square brackets, such as `[Захидлын гарчиг]` or `[Нэр]`. Replace each one with your own words.

| Field | What it changes |
| --- | --- |
| `letters` | 4 placeholder letters (up to 6 fit on the tree): `label`, `password`, `date` (leave `""` to hide it), `greeting`, `body` (paragraphs), `signoff`, `signature` |
| `secret` | the note behind the tiny pocket-watch ornament |
| `fireworksText` | the words written across the sky as the fireworks end (empty: none) |

**The pocket watch (countdown added at the owner's request):** tapping the little watch on the tree opens its note, which now counts down to the New Year: days, hours, minutes and seconds until 1 January, 00:00, on the visitor's own clock. It ticks every second while the note is open, and rests at zero on New Year's Day.

**Photographs in the 3rd letter (added at the owner's request):** instead of a written sheet, the third letter is a small stack of old instant photographs held up over the dimmed room, with no paper, title or counter around them (set in its `photos` list in `js/content.js`; 5–6 work best, at most 8). Put the pictures in `assets/photos/` and write each path in `src`; `caption` (a few handwritten words under the photo) and `alt` (a short description for screen readers) are optional. While `src` is empty a plain placeholder "[Зураг 1]" shows. Drag the front photo left or right with a finger or the mouse: it lifts off the pile and turns a little in your hand. Let go far enough (or flick it) and it swings out, further and faster the harder the flick, tipping away in depth, then tucks in at the back, while the next one is lifted toward you and set down in front and the rest shuffle up one after another. Let go too soon and it springs back. The photos never lie in the same neat fan twice: each one gets a slightly different angle every time it is put back, and the ones lower in the pile sit in the shade of those above. Two round arrows sit underneath; the arrow keys work too. Once, a little after the first photo has developed, it is lifted aside a touch and set back, showing the one beneath, so it is clear the photos can be turned. Tap a photo to see it larger: it is drawn up slowly toward you while the room dims, and shown whole in its own shape (the stack crops every photo to a square) on a print with a narrow border; tap outside it, the × or Esc to put it back; tapping beside the stack closes the letter. The stack doesn't loop: at the last photo the right arrow simply rests. How many photos there are is not shown (screen readers still hear "Зураг 2 / 6"). All of it is in `js/polaroids.js`.

**Passcode (added at the owner's request):** a letter can be sealed with a six-digit code in its `password`. Right now only the 4th letter has one (`060813`); the other three open straight away (`password: ""`). Tapping the sealed envelope shows a small cream card with a wax seal on its top edge, the words "Та үүнийг нээхийн тулд нууц үгийг оруулна уу." and six boxes. The letter opens only with the right code. On a phone the keyboard does not jump up by itself: it appears when the boxes are tapped, and then it shows numbers only. With a mouse and keyboard you can type straight away. The cursor moves on by itself, Backspace steps back, and a pasted code fills all six boxes. After the right code the keyboard goes down, the seal lifts off, and then the letter flies in. A wrong code gives the boxes a gentle shake, says "Нууц үг буруу байна. Дахин оролдоно уу." and clears them. A letter that has been opened stays open until the page is reloaded. Any letter can have its own code. The screen never shows the code. But this is a static site: anyone who opens `js/content.js` in the browser can read the codes and the letters, so the passcode is a gentle seal, not real security.

**Music:** the record in the top corner opens a small player: an album cover, a record that slides half out of its sleeve and slowly turns while it plays, play/pause and mute. On a phone the open player sits low, over the empty floor in front of the tree, so it never covers the star or the letters; on a wider screen it opens under the record. Nothing plays until the visitor presses play. By default it plays a soft music-box *Silent Night* (public domain), synthesised in the browser with a faint record crackle, so there is no file to load. To use your own song, add the file to `assets/` and put these lines at the bottom of `content.js`:

```js
window.GIFT_MUSIC_SRC = "assets/our-song.mp3";
window.GIFT_MUSIC_TITLE = "…";   // optional: the title shown in the player
```

`window.GIFT_MUSIC_SUBTITLE` sets the line under the title (for example the artist). The site is currently set to play *Mystery of Love* (Sufjan Stevens) from `assets/music/mystery-of-love.mp3`. The file is in the repository at the owner's choice. It is a copyrighted recording, so keep that in mind if the repository stays public. If that file can't be loaded, the player switches to the music box. The album cover is `assets/music/cover.jpg` (original artwork painted with the site's own flower engine); replace it with any square image to change it.

**Fireworks (added at the owner's request):** tap the star on top of the tree. The room goes dark and a short Japanese-style *hanabi* show plays for about 13 seconds, then the room returns (about 15 seconds in all). The first shell is already climbing as the room darkens. Shells overlap from the start, build quickly, and end with a barrage across the whole sky and one enormous golden kamuro whose streams hang and fade. Shell types: huge gold chrysanthemums with a white-hot heart, wide two-layer peonies, golden willows, palms, glittering brocade crowns, rings with a second burst inside, double-break and multi-break shells, in gold, champagne, warm white, deep red and rose, with a rare sea-green accent. The look comes from long-exposure layers: long trails really fade on canvases that keep the last moment, rather than being made of thousands of particles, so the shells can be very large and still run smoothly on a phone. The amount of detail adapts to the screen and to how fast the device is drawing. Sound is synthesised in the browser: the mortar's thump and the rising hiss, a boom that lands as the burst's light peaks (a beat later and softer for the far ones), deeper for bigger shells, an echo, and crackle and sizzle timed to what's on screen. It starts only from the tap, follows the music player's mute button, and if the browser can't play audio, the show runs silently. The round **×** button in the top corner (or Esc) ends it at any moment; while the show runs, keyboard focus stays on that button. No two shows are the same: each run takes the score and varies it. The whole show may be mirrored, shells shift a little in time and place, some swap for a related kind (crossettes that split into small crosses, peonies split into two colours) or a neighbouring colour, some launch at a slant and the finale fans out, and one or two small extra shells fill the quiet moments. Shells that answer each other across the sky stay a matching pair. Bursts open with a soft bloom of light rather than a hard white flash, and the sky brightens only faintly. Shells differ in size and height, and about a third burst far behind the others: smaller, higher, finer and quieter. Most bursts are a slightly tilted oval, as a sphere seen from below. Each burst leaves smoke that hangs in the sky, nearly invisible in the dark and lit up by the bursts after it, and a big burst throws a soft pool of its colour on the sky around it and on the ground below. At the end the last trails keep fading while the sky slowly gives the room back. With *reduce motion*, a few still, softly fading bursts appear instead. All of it lives in `js/fireworks.js`; the order of the shells is the `SHOW` list near the top.

## What's inside

```
index.html          page structure
css/style.css       all styling and most of the motion
js/content.js       ← your words
js/flowers.js       canvas flower engine (petal sprites, blooming)
js/opening.js       envelope → rose → flower flood → curtain fall
js/tree.js          the procedurally drawn SVG tree, hanging letters, secret ornament
js/reader.js        envelope-to-letter animation and the secret note
js/polaroids.js     the stack of photographs in the 3rd letter
js/postcard.js      the turnable photo postcard in the 4th letter
assets/photos/      the photographs for the 3rd letter
js/lock.js          the six-digit passcode in front of each letter
js/music.js         music: Web Audio music box, optional song file, one shared player
js/fireworks.js     the star's fireworks show: canvas sparks and synthesised sound
js/main.js          wiring: snow, the music corner, the star, opening → tree
assets/music/       album cover
```

## Notes

- Palette: deep wine `#51252F`, burgundy `#67313B` and muted wine `#793F49`. These three are the room itself: muted wine at its heart, burgundy, then deep wine at the edges, with warm candlelight from the tree, soft shadows and a fine grain; warm cream `#E9D8C8`, dusty rose `#A77B70`, muted champagne `#D6B98D`, soft beige `#C69B82` and forest green `#344137` as accents. They are CSS variables at the top of `css/style.css`.
- Fonts: Cormorant Garamond (headings and display), EB Garamond (the letters), Manrope (labels) and Bad Script (handwritten greetings and signatures). All four include the full Mongolian Cyrillic alphabet, Ө ө Ү ү included. If you swap a font, check it has these letters, or those words fall back to a different font.
- The interface text that isn't in `content.js` (button and screen-reader labels) is in `index.html`, `js/main.js`, `js/tree.js` and `js/reader.js`.
- Works on phones, tablets (iPad) and desktops, in portrait and landscape.
- Respects the visitor's *reduce motion* setting: the opening becomes a short fade (under two seconds) and letters simply fade in.
- Keyboard friendly: Tab to the star or an envelope, Enter to open, Esc to fold the letter away. The envelope then closes and floats back to its branch.
- After every letter has been read, the little pocket watch on the tree glows faintly. It holds the secret note.
- The New Year's moment: at midnight on 1 January (the visitor's own clock) the fireworks start by themselves, with the new year's number over the first bursts. Someone who opens the page in the first ten minutes of the year sees it too. A letter being read is not taken away: the show waits until it is folded. If the countdown note is open, the year arrives on it and the note then makes way for the sky. Through January the note shows the year ("Шинэ он гарлаа") instead of a countdown, and the watch on the tree rests at midnight; from February it counts down to the next year again.
- On phones the envelopes and the pocket watch answer to a touch over at least 44 px around them, though they are drawn smaller. Held sideways, the whole tree fits on the screen.
- Music: the song starts loading when the player is opened, so play is quick. While it is still on its way a thin ring turns round the play button. The fade-in starts when the song is really heard, not when play is pressed, and swells evenly over about two and a half seconds; the records come up to their even speed with it and run down with the fade-out, and stand still while the song is loading. If nothing can be played, the controls give way to a short note instead of a dead button. It fades in and out rather than cutting, and steps back to a lower volume while the fireworks play. iPhones and iPads don't let a web page set a song's volume, so there it simply starts and stops; the built-in music box fades and steps back everywhere.
- Letters: each opens as a sheet of warm cream stationery: an even tone with a fine grain and barely-there clouding, a fine gilt frame just inside the edge and warm light from above, a soft aged edge and thin gilt flourishes in the corners. The greeting and signature are handwritten (Bad Script), the letter itself is set in EB Garamond with indented paragraphs, and the closing sits to the right as in a hand-written letter. A long letter scrolls inside the sheet, its words fading softly at the top and bottom edges. The letter's `label` appears small at the top; leave it empty to hide it.
- Small touches: the gifts under the tree give a little hop when tapped (the lid lifts and a few gold sparks fly); now and then a bauble catches the light; a few motes of gold dust drift up through the tree's glow, which breathes very slightly like candlelight. A letter's lines appear one after another as it unfolds, under a small wax seal on its top edge. In the photo letter each photo is held by a strip of old tape, develops like an instant print the first time it reaches the front (in one even motion, slow at first and easing out at the end), and the front one floats a little as if held in a hand. A touch on the room itself, away from the letters, the star and the buttons, lets a little snowflake float up from that spot. All of it rests under *reduce motion*.
- The fourth letter is a photo postcard: the photograph on one side, the writing on the other. It turns in any direction with a finger or the mouse, carries on a little when let go, stays the way it was left, and squares itself up if it comes to rest askew. The round button under it (or a double tap) brings the front back; with a keyboard, the arrows turn it, Enter flips it and Home resets it. Its words are the letter's `greeting`, `body`, `signoff`, `signature` and `date` in `content.js`; its photograph is `postcard.src` (replace `assets/photos/postcard.jpg`, or change the path). A short message suits the card best: a long one is set smaller and scrolls.
- On a tablet or a computer the letter sheet is drawn larger, with its words a size up; on a phone it fills the width as before. Its close button answers to a 44 px touch.
- Smoothness: every transition only fades or moves GPU layers. The tree lights twinkle on their own layers, and the flower flood paints most blooms from pre-rendered images. At the end the pile comes apart from the top down: the flowers lying on its surface become loose blooms and let go first, falling further and growing a little as they pass the camera; those beneath follow, drift less and recede; the field underneath opens slightly and fades last. Meanwhile the tree comes out of the falling flowers a little near and large and settles into place, its lights come on as it lands, and the snow is already falling before the last flowers have gone. That field is redrawn without the loose blooms, so no flower is ever seen twice, and a flower only comes loose when everything drawn over it does too, so the layering never jumps. The blooms are drawn once while the field holds still, then only moved and faded. The snow is three layers of flakes drawn once into tiles, handed to the page as plain pictures, that the GPU slides down with a slow sway. While a letter, the passcode, the note or the sky covers the room, the room's endless small motions (the swaying envelopes, sparkles, glints, dust, snow) rest where they are and go on when it is uncovered. The letter's lines arrive with a fade and a small rise only, with no blur, so they never arrive in steps. The flower flood draws a little under the screen's full sharpness (soft flowers, growing toward the viewer), which takes a third to a half of the drawing off a phone. The star's glow and the twinkling sparkles are separate small layers, so they never repaint the tree drawing.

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
- Захидлын доорх "нугалаад хадгалах" товч (дээд буланд байгаа × хангалттай) · No "нугалаад хадгалах" (fold and keep) button under a letter; the × in its corner closes it.
- Захидлын цаасан дээрх хоёр нугалаасны зураас (бичвэрийг хэрчих мэт харагдсан) · No fold lines across the letter paper (they read as cuts through the words).
- Зүрх хэлбэртэй чимэглэл, хэт олон зүрх, сарнай · No heart ornament, no excess hearts or roses.
- Модны доорх хэсгүүд: хуучин хэвлэсэн зургууд (Дурсамж), "Шинэ оны ерөөл" ба тоолуур, төгсгөлийн "Шинэ оны мэнд хүргэе / [Нэр]", "дугтуйг дахин нээх", доош гүйлгэх тэмдэг · Nothing below the tree: no old prints (memories), no New Year wish or countdown below the tree (the only countdown is inside the pocket watch's note, at the owner's request), no closing line or signature, no replay link, no scroll cue.
- Лаа, том арын он, олсон дээр өлгөсөн зураг (хавчаар), галерейн тор · No candle, giant background year, photos on a string with pegs, or gallery grid.
- Хүйтэн хөх, саарал өнгө; хэт их алт; модон байшин, фермийн загвар · No cold blue/grey palette, excess gold, or wooden-cabin / farmhouse look.
- Шинэ боломж (feature) нэмэхгүй — байгаа зүйлээ л сайжруулна · No new features; only refine what exists. (Exceptions the owner asked for themselves: the fireworks, the song, the letter passcode, the fireworks × button, the pocket watch's New Year countdown and the photographs in the 3rd letter.)

