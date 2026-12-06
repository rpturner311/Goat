# 🐐 Kidder — Find Your Herd

Tinder, but for goats. Swipe right to *baa-yes*, left to *nay*, up to **Super Bleat**.

- **5,000 real goat photos** (domestic goats, ibex, markhor, tur, mountain goats), pulled from iNaturalist under Creative Commons licenses.
- **A profile for every goat**: name, age (plus human years), job, education, bio, dating prompts, interests, red and green flags. The same goat always gets the same profile.
- **Matches**: a right swipe may match (a Super Bleat always does), with a confetti screen and a chat where the goat answers. It's not great at conversation.
- **🌶️ Barnyard mode** (on by default): crude goat-on-goat humor in names, bios, prompts, openers, chat and stats. Tap the pepper for the clean version; the choice is saved.
- Undo, stats with a verdict on your taste in goats, milestone jokes, and progress saved in your browser.

## Run it

It's a static site with no build step.

- Open `index.html` in a browser, **or**
- `python3 -m http.server` and go to http://localhost:8000, **or**
- Turn on GitHub Pages (Settings → Pages → deploy from branch, root folder).

Controls: drag the card, or use the buttons. Keyboard: `←` nay, `→` baa-yes, `↑` super bleat, `Space` open profile, `Backspace` undo, `Esc` close.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | Layout and styling |
| `app.js` | Swipe deck, matches, chat, stats, saved state |
| `profiles.js` | The profile generator (names, bios, prompts…) |
| `data/goats.js` | Photo manifest: URL, credit, license, observation link |
| `scripts/fetch_goats.py` | Rebuilds the manifest: `python3 scripts/fetch_goats.py 5000` |

## Photo credits and licenses

Images are not stored in this repo. They load from iNaturalist's open-data bucket, and each card links to its original
observation and shows the photographer's credit and license. Most photos are **CC BY-NC**, so keep this project
**non-commercial**. The profiles are made up; no goat wrote or approved them.
