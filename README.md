# Your own virtual gallery: start here

This folder is a complete 3D gallery that runs in a web browser. It has a long sunlit hall and a domed rotunda, with 15 wall spaces for pictures and films. Visitors can walk through it on a computer, phone, tablet or VR headset. There is no app to install and no account to sign up for.

The gallery comes filled with **sample pictures and placeholder text**. You swap in your own work, rename it, and put it online.

You don't need to know how to code. Every change is made by editing a few plain text files, and an AI assistant such as Claude can make those edits for you (see **Using an AI assistant** below).

Built with VALENCE, the gallery engine behind Fourthbranch's virtual exhibitions (https://fourthbranch.io).

---

## What's in the folder

| You'll edit these | What they hold |
|---|---|
| `data/exhibition.js` | **The main file.** The gallery's name, every artwork on the walls (title, artist, description, support link), and the short wall statement. |
| `data/statement.html` | The full exhibition statement that opens from the wall panel ("Read the full statement"). |
| `assets/` | Your pictures and films. The `sample-...` files are placeholders you can delete. |
| `index.html` | Only the link-preview lines near the top (see step 5). |
| `og-image.jpg` | The picture shown when someone shares your gallery's link. |
| `favicon...`, `icon-...`, `apple-touch-icon.png` | The little icon in the browser tab (optional to change). |

Everything else is the engine that draws the building, lights and labels. You can leave it alone.

---

## Step 1: Try it on your computer

Double-clicking `index.html` **won't work**. Browsers block a page opened straight from a file from loading its own pictures and text. You need a tiny local web server, and it's one line:

**Mac:** open the Terminal app and type `cd ` (with a space), drag this folder into the window, and press Return. Then run:

```
python3 -m http.server 8000
```

(If your Mac offers to install "command line developer tools", say yes and run the line again once they've installed.) Then open **http://localhost:8000** in your browser. Press Control+C in Terminal when you're done.

**Windows:** install Python from python.org if you don't have it. Open the folder, type `cmd` in the address bar, press Enter, then run `python -m http.server 8000` and open http://localhost:8000.

**Or:** if you use VS Code, the free "Live Server" extension does the same with one click.

After any change, refresh the page (on a Mac, Cmd+Shift+R forces a full refresh).

---

## Step 2: Give it your name

Open `data/exhibition.js` in any text editor (TextEdit in plain-text mode, Notepad, VS Code). Near the top you'll find:

```js
site: {
  name: 'MY GALLERY',                       // the big name, also engraved above the rotunda arch
  eyebrow: 'YOUR NAME',                     // the small line above it
  exhibitionLabel: 'EXHIBITION 01 · TITLE', // top-right corner
  tagline: 'WATCH FREELY. SUPPORT THE CREATORS.',
  pageTitle: 'My Gallery: A Virtual Exhibition'    // the browser tab
},
```

Change the words between the quote marks and keep the quote marks and commas. Save, then refresh the browser.

---

## Step 3: Hang your work

1. Put your image (JPG or PNG) or film (MP4) in the `assets/` folder. Use simple file names with no spaces, such as `river-at-dawn.jpg`.
2. In `data/exhibition.js`, find the sample work in the slot where you want it and change its details:

```js
{
  id: 'river-at-dawn',            // short unique name, no spaces
  slot: 'left-3',                 // which wall space (the list is at the top of the file)
  title: 'River at Dawn',
  creator: 'Jane Doe',
  medium: 'Oil on canvas',
  type: 'image',                  // 'image' or 'video'
  media: 'assets/river-at-dawn.jpg',
  description: 'A paragraph about the work. Put *asterisks* around words for italics.',
  supportUrl: 'https://janedoe.com/shop',   // the artist's own link, or '' for none yet
  xHandle: '',
  collectibleUrl: ''
},
```

For a **film**, use `type: 'video'`, point `media` at the `.mp4` file, and add `poster: 'assets/your-still.jpg'` for the picture shown before it plays. The big screen in the rotunda (`rotunda-main`) is the best place for one.

The top of `exhibition.js` lists all **15 slots**, in the order visitors walk past them (that order sets the exhibit numbers 01-15). Delete a work and its slot shows a quiet "Coming soon" sign; slot 12 is left empty in the sample so you can see one.

**Picture tips:** landscape pictures (about 3:2) fit the walls best, and the big screen is 16:9. Keep images to about 2000 pixels wide and under 1 MB each, so the gallery loads fast on phones. Keep films under about 50 MB each if you can.

---

## Step 4: Write your exhibition statement

There are two places:

- **The wall panel:** the `statement:` section at the bottom of `data/exhibition.js` (title, subtitle, a few short paragraphs).
- **The full text:** `data/statement.html`, which opens when a visitor presses "Read the full statement". It's simple HTML: `<h2>` for a heading, `<p>` for a paragraph, `<em>` for italics, `<strong>` for bold.

If you don't want a statement at all, open `index.html`, find the line containing `statement-panel`, and delete it.

---

## Using an AI assistant (the easy way)

You can ask Claude (claude.ai) or another AI chatbot to make these edits for you:

1. Open a chat and **attach** `data/exhibition.js`, or paste in its contents.
2. Describe what you want in plain words.
3. Copy what it gives back into the file (or download its version), save, and refresh your browser.

Example requests:

> "Here's my gallery's exhibition.js. Rename the gallery to 'North Light' with 'Studio Halden' as the small line above it. Change the exhibition label to 'EXHIBITION 01 · WINTER'."

> "Replace sample works 01 to 06 with these six paintings. Each title, artist, medium and description is below. The image files are named painting-1.jpg to painting-6.jpg and are in the assets folder."

> "Here's my artist statement. Turn it into data/statement.html in the same format as the attached file, and write a shorter version for the wall panel in exhibition.js."

> "Remove the SUPPORT button from the film in slot rotunda-main."

If something breaks after an edit (the gallery doesn't load, or a picture is missing), show the assistant the file again and describe what you see. A missing comma or quote mark is the usual cause, and it's quick to spot.

If you use an AI tool that can work with files on your computer (such as Claude's desktop app), you can point it at this whole folder and ask for changes directly.

---

## Step 5: Put it online

The gallery is a set of plain files, so it works on almost any web host. Upload **the whole folder's contents** and keep the subfolders (`assets/`, `data/`, `vendor/`) as they are.

- **Your existing web host** (SiteGround, Bluehost, GoDaddy, cPanel...): use its File Manager or FTP to upload into a folder or subdomain, for example `yoursite.com/gallery/`.
- **Netlify** (free): sign up at netlify.com and drag the folder onto "Netlify Drop". You get a web address in about a minute.
- **GitHub Pages** or **Cloudflare Pages** (free): good if you're comfortable with GitHub. GitHub refuses files over 100 MB, so keep films smaller than that.

**Link previews:** near the top of `index.html`, replace `YOUR-WEBSITE.com` with your gallery's real address in the lines that mention it. Then the link shows a picture (`og-image.jpg`) and your title when it's shared on social media or in messages. Replace `og-image.jpg` with a 1200 × 630 screenshot of your own gallery.

**Show it inside another page** (a WordPress page, Squarespace or Wix embed block, and so on):

```html
<iframe src="https://YOUR-WEBSITE.com/gallery/" style="width:100%;height:80vh;border:0"
        allow="fullscreen; xr-spatial-tracking; autoplay" allowfullscreen></iframe>
```

### When you update it later

Browsers like to remember old copies of files. Before uploading changes, run this once in the folder (Mac or Linux Terminal):

```
sh update-version.sh
```

It stamps every file with a new version number, so visitors get the new version straight away. Upload `index.html` and `version.txt` along with whatever you changed. On Windows, ask your AI assistant: "Update the ?v= numbers in index.html and the number in version.txt to today's date and time as YYYYMMDDHHMM."

If your host has a cache (many do), clear it after uploading.

---

## Visiting in a VR headset

The gallery works in a Meta Quest or any other WebXR headset: open the page in the headset's browser and press the headset button. **Left thumbstick** walks, **right thumbstick** turns, and the **trigger** clicks what the controller's beam points at. The walls still stop you. (The code for this is `vr.js`; you shouldn't need to touch it.)

---

## Handy extras

Add these to the end of the page address to try them out:

- `?fx=low`: turns off the heavier lighting effects for older computers and phones.
- `?trees=off`: hides the two olive trees by the rotunda arch.
- `?debug=1`: shows a small troubleshooting panel.

The sun and moon button (top right) switches between day and night.

---

## Troubleshooting

- **The page stays on the loading screen or is blank:** usually a typo in `data/exhibition.js`, such as a missing comma, quote mark or bracket. Show the file to your AI assistant and ask it to find the error.
- **A picture doesn't appear:** check the `media:` path matches the file name exactly, including capital letters (`Sunset.JPG` and `sunset.jpg` are different on most web hosts).
- **Your changes don't show online:** run `update-version.sh`, upload `index.html` and `version.txt` too, clear your host's cache, and hard-refresh.
- **It's slow on phones:** make the images and films smaller, or share the link with `?fx=low` on the end.

---

## Rights and credit

- **Your content is yours to clear.** Only hang work you made, or work you have the creator's permission to show. That includes films, music in films, and photographs of other people's work.
- **Support links** take visitors straight to the artist's own page. The gallery handles no money itself.
- **License:** the gallery code is MIT licensed (see `LICENSE`). You may use, change and share it, including commercially, as long as you keep the copyright notice. A small "Built with VALENCE · Fourthbranch" link sits in the bottom bar, and keeping it there is appreciated.
