/*
 * ─────────────────────────────────────────────────────────────
 *  EVERYTHING PERSONAL LIVES IN THIS FILE.
 *  Edit the words below; the rest of the site adapts on its own.
 * ─────────────────────────────────────────────────────────────
 *
 *  • Paragraphs are plain strings. Keep them as short or long as you like.
 *  • Up to 6 letters fit on the tree (positions are fixed in tree.js).
 *  • Memory photos: put your images in assets/memories/ and change `src`.
 *    Square-ish photos (about 4:5) look best.
 */
window.GIFT_CONTENT = {
  recipient: "my love",          // used in "For ___" on the homepage
  sender: "Yours, always",       // the closing line in the footer
  year: 2027,                    // the year you are welcoming

  opening: {
    line: "A little something for you",
    hint: "tap to open",
    addressedTo: "for you"       // handwriting on the envelope
  },

  letters: [
    {
      label: "A letter for you",
      date: "December, 2026",
      greeting: "My dearest,",
      body: [
        "I wanted to give you something you could keep — not a thing wrapped in paper, but a few words folded carefully, the way people used to when they meant every line.",
        "So here is a small tree, and on it, letters. Open them slowly. There is no right order, and there is no hurry. That is the whole point.",
        "Whatever this winter brings, I hope you read these somewhere warm, and that you feel, even for a minute, exactly how loved you are."
      ],
      signoff: "With all my heart,",
      signature: "Me"
    },
    {
      label: "Things I never said",
      date: "Written late, by lamplight",
      greeting: "Dear you,",
      body: [
        "I never told you that I remember the exact sound of your laugh the first time it was meant for me.",
        "I never told you that on the hard days, it is the thought of you that makes the evening feel like coming home.",
        "And I never told you — not properly — that you make ordinary things feel like the beginning of a story I want to keep reading."
      ],
      signoff: "Now you know.",
      signature: "Me"
    },
    {
      label: "My favourite memories",
      date: "A short list, never finished",
      greeting: "Do you remember…",
      body: [
        "The night we walked further than we meant to, just because neither of us wanted the conversation to end.",
        "The way you looked at the city lights like they had been switched on for you. (Maybe they were.)",
        "Cold hands, warm coffee, and the quiet, easy silence that only happens with the right person.",
        "I keep these like pressed flowers. I take them out when I miss you."
      ],
      signoff: "More to come,",
      signature: "Me"
    },
    {
      label: "A little wish for you",
      date: "On the longest night",
      greeting: "Little one,",
      body: [
        "I wish you mornings that start slowly, and nights that end with someone saying your name gently.",
        "I wish you the courage to want big things, and the peace to love the small ones.",
        "And I wish — selfishly — that I get to be there for as many of them as you will let me."
      ],
      signoff: "Always wishing,",
      signature: "Me"
    },
    {
      label: "For the new year",
      date: "Before midnight",
      greeting: "To the year ahead,",
      body: [
        "Be kind to this person. They carry more than they show, and they give more than they keep.",
        "Bring them new places and old songs, long dinners and early flowers, good news delivered in person.",
        "And when the clock turns, let it find us close — counting down together, and then not counting at all."
      ],
      signoff: "Happy New Year, my love.",
      signature: "Me"
    }
  ],

  // The tiny hidden ornament on the tree reveals this.
  secret: {
    title: "You found it.",
    text: "The smallest ornament on the tree, for the biggest thing I could say: I would choose you in every December, in every year, in every version of the story."
  },

  memories: [
    { src: "assets/memories/first-snow.svg", caption: "first snow",      note: "You caught a snowflake and said it was the best present of the year. I agreed, but I wasn't looking at the snow." },
    { src: "assets/memories/coffee.svg",     caption: "slow mornings",   note: "Two cups, one window, no plans. My favourite kind of Sunday." },
    { src: "assets/memories/city.svg",       caption: "city lights",     note: "We missed the last train and it became the best night of the month." },
    { src: "assets/memories/sea.svg",        caption: "by the sea",      note: "Salt in your hair, sun in your eyes. I still hear the waves when I think of that day." }
  ],

  wish: {
    title: "My wish for you",
    lines: [
      "That this year is gentle with you.",
      "That it brings you rooms full of warm light,",
      "people who make you laugh until you cry,",
      "and quiet moments that feel like home.",
      "And that wherever it takes you —",
      "you never once doubt that you are loved."
    ]
  }
};
