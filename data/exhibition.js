/* ==========================================================================
   YOUR GALLERY — exhibition data

   THIS IS THE FILE YOU EDIT TO CHANGE WHAT HANGS IN THE GALLERY.
   Each work below becomes a framed artwork with a museum label, automatically.
   No 3D code needs to change. (Tip: ask Claude, or your preferred AI assistant,
   to edit this file for you. See SETUP.md.)

   THE FIFTEEN WALL SLOTS, in the order a visitor walks past them (this order
   gives the exhibit numbers 01-15 shown on the labels):
     01 'left-3'    02 'left-2'    03 'left-1'          the hall's left wall
     04 'rotunda-9' 05 'rotunda-4' 06 'rotunda-5' 07 'rotunda-6'
     08 'rotunda-main'  (the big screen, best for a film or a wide piece)
     09 'rotunda-1' 10 'rotunda-2' 11 'rotunda-3' 12 'rotunda-7'   round the domed rotunda
     13 'right-3'   14 'right-4'   15 'right-2'         back along the hall's right wall
   Any slot with no work shows a quiet "Coming soon" placeholder (slot 12 is
   left empty below so you can see one). Exhibit numbers follow the walls, not
   the order of this list.

   FIELDS
     id             a short unique name, lowercase, no spaces (e.g. 'first-light')
     slot           which wall slot it hangs in (see above)
     title          shown on the label
     creator        the artist, filmmaker or maker
     medium         short, e.g. 'Digital painting' or 'Film · 18 min'. Leave '' to hide.
     type           'image' or 'video'
     media          the file, e.g. 'assets/first-light.jpg' (JPG/PNG for images, MP4 for video)
     poster         videos only: a still picture shown before the film plays
     description    a paragraph about the work. Long text gets a READ MORE button.
                    Put *asterisks* around words to make them italic.
     supportUrl     the creator's own support link (shop, Patreon, website, X...).
                    Leave '' and the label says "SUPPORT SOON".
     hideSupport    optional: true removes the SUPPORT button for this work
     xHandle        optional, e.g. '@artist'
     collectibleUrl optional: a print, edition or store page

   PICTURES: landscape images (about 3:2) fit the walls best; the big screen is
   16:9. Keep each image under about 1 MB (2000 px wide is plenty) so the
   gallery loads quickly. Videos: MP4 (H.264), ideally under 50 MB each.
   ========================================================================== */

const exhibition = {
  /* THE NAME AND LABELS shown around the gallery (site.js puts them in place). */
  site: {
    name: 'MY GALLERY',                       // the big name: loading screen, top-left logo, and engraved above the rotunda arch
    eyebrow: 'YOUR NAME',                     // the small line above the name (your name, studio or organisation)
    exhibitionLabel: 'EXHIBITION 01 · TITLE', // top-right corner
    tagline: 'WATCH FREELY. SUPPORT THE CREATORS.',  // the bottom bar and loading screen
    pageTitle: 'My Gallery: A Virtual Exhibition'    // the browser tab
  },

  title: 'Exhibition Title',
  works: [
    {
      id: 'sample-01',
      slot: 'left-3',              // exhibit 01: the hall, left wall, nearest the entrance
      title: 'Sample Work 01',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-01.jpg',
      description: 'A short paragraph about the work. Put *asterisks* around a word to make it italic.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-02',
      slot: 'left-2',              // exhibit 02: the hall, left wall
      title: 'Sample Work 02',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-02.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-03',
      slot: 'left-1',              // exhibit 03: the hall, left wall, nearest the rotunda
      title: 'Sample Work 03',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-03.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-04',
      slot: 'rotunda-9',              // exhibit 04: rotunda, just left of the entrance
      title: 'Sample Work 04',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-04.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-05',
      slot: 'rotunda-4',              // exhibit 05: rotunda
      title: 'Sample Work 05',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-05.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-06',
      slot: 'rotunda-5',              // exhibit 06: rotunda
      title: 'Sample Work 06',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-06.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-07',
      slot: 'rotunda-6',              // exhibit 07: rotunda, beside the big screen
      title: 'Sample Work 07',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-07.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-film',
      slot: 'rotunda-main',              // exhibit 08: the big screen opposite the rotunda entrance
      title: 'Sample Film',
      creator: 'Artist Name',
      medium: 'Film · 10 sec',
      type: 'video',
      media: 'assets/sample-film.mp4',
      poster: 'assets/sample-film-poster.jpg',
      description: 'A placeholder film on the big screen. Replace the .mp4 and the poster image with your own. Videos play in the room when a visitor clicks them.',
      supportUrl: '',
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-09',
      slot: 'rotunda-1',              // exhibit 09: rotunda, beside the big screen
      title: 'Sample Work 09',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-09.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-10',
      slot: 'rotunda-2',              // exhibit 10: rotunda
      title: 'Sample Work 10',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-10.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-11',
      slot: 'rotunda-3',              // exhibit 11: rotunda
      title: 'Sample Work 11',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-11.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-13',
      slot: 'right-3',              // exhibit 13: the hall, right wall, nearest the rotunda
      title: 'Sample Work 13',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-13.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-14',
      slot: 'right-4',              // exhibit 14: the hall, right wall
      title: 'Sample Work 14',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-14.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    },
    {
      id: 'sample-15',
      slot: 'right-2',              // exhibit 15: the hall, right wall, nearest the entrance
      title: 'Sample Work 15',
      creator: 'Artist Name',
      medium: 'Medium, e.g. Oil on canvas',
      type: 'image',
      media: 'assets/sample-15.jpg',
      description: 'A short paragraph about the work.',
      supportUrl: '',          // the artist's own link, e.g. 'https://example.com/shop'
      xHandle: '',
      collectibleUrl: ''
    }
  ],

  /* THE EXHIBITION STATEMENT: the wall panel on the hall's left wall, just before the arch into the rotunda.
     `intro`, `body` and `closing` appear on the panel. The button opens the full text, which lives in
     data/statement.html. To remove the panel entirely, delete its line in index.html (search for "statement-panel"). */
  statement: {
    kicker: 'EXHIBITION 01',
    title: 'EXHIBITION TITLE',
    subtitle: 'A subtitle for your exhibition',
    intro: 'An opening question or sentence that draws the visitor in.',
    body: [
      'A paragraph introducing the exhibition: what it is about, and why these works belong together.',
      'A second paragraph: what the visitor might look for as they walk the gallery.'
    ],
    closing: 'A closing line that stays with the visitor.',
    button: 'READ THE FULL STATEMENT'
  }
};
