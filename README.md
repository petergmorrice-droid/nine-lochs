# Nine Lochs

Two dads, one wee boat, 240 km. Log your rows, and both of you move the same
boat along nine Scottish lochs from 1 January to 30 April 2027.

## Setting it up

**1. Put the app online (GitHub Pages)**

1. **Settings → Pages → Deploy from a branch**. Pick **main** and the **/docs** folder.
2. After a minute or two the app is at `https://<your-username>.github.io/nine-lochs/`.

This repo is public, which free GitHub Pages needs. Nothing personal is in it: names and rows live
in a separate private repo (step 2). Keep it that way, and never put the key or invite link here.

**2. Launch the boat (one of you, once)**

Open the app and tap **Setting it up for the first time?** It walks you through making:

- a private repo called `rowing-log`, where the log is kept
- a key (a fine-grained access token) that can open that one repo and nothing else

Then add your names and send your crewmate the invite link. They don't need a GitHub account.

**3. Add it to your home screens**

Share → **Add to Home Screen**. On iPhone the home screen app may ask for the invite link once more.

## Good to know

- **The invite link is the key.** Anyone who has it can read and change the log, so only send it to
  each other. If it gets out, delete the key on GitHub, make a new one, and paste it in again.
- **Practice rows** logged before 1 January drop out by themselves when the challenge starts.
- **No signal?** Log anyway. It's kept on your phone and sent when you're back online.
- **Backups:** every change is saved in the `rowing-log` repo's history.

## The rules, as built

- Any other gym session adds 1 km, up to 2 per person per week, Monday to Sunday. More than that
  still goes in the logbook, for 0 km.
- Extra distance carries over from one loch to the next.
- "On track" spreads each month's lochs evenly over its days, only counts days that are finished,
  and treats being within 2 km as on track.

## Along the way

- **Things to find:** three on every loch, at secret distances. Tap a loch to see what you've spotted.
  Don't open `docs/js/finds.js` unless you want spoilers.
- **Souvenirs:** each loch you finish puts something new in the boat.
- **Weather:** picked from the date, so you both get the same sky. It doesn't change any distances.

All of it is worked out from the log and the date, so nothing extra is saved, and fixing a mistake
in the logbook puts everything right by itself.

## Working on it

Plain HTML, CSS and JavaScript in `docs/`, with no build step.

| File | What it does |
|---|---|
| `docs/js/challenge.js` | The rules: lochs, totals, bonuses, pace |
| `docs/js/store.js` | The shared log, kept in the private repo through GitHub's API |
| `docs/js/lochs.js` | Colours, scenery and one-liners for each loch |
| `docs/js/finds.js` | Things to spot, and what comes aboard (spoilers) |
| `docs/js/weather.js` | The day's weather |
| `docs/js/scene.js` | The boat, the crew and Nessie |
| `docs/js/app.js` | Everything else on the page |

```
npm run dev            # http://localhost:8080
npm test               # rules and syncing
npm run test:browser   # the whole app in Chromium (needs Playwright)
```
