# Gaid

A trip planner for Yogyakarta that builds days you can really follow. The interface is in Indonesian.

Introduction: https://yonaa.github.io/gaid/

Demo: https://yonaa.github.io/gaid/demo/

**This is a demo.** Places, coordinates and roads are real. Hotels, places to eat, the travel agency and all prices are invented or estimated. Check opening hours and tickets with the official source before you go. Nothing is booked.

## What it does

Five sections: a bar at the bottom on a phone, a rail at the side on a wide screen.

- **Explore (`Jelajah`):** places that suit your trip, six ready-made plans, and search by name, area or interest.
- **New plan:** one question per screen (where you stay, how long, who, what you like), then swipe suggested places, then a summary per day.
- **Saved (`Simpanan`):** plans and places you kept. Saved places come first when you choose.
- **Trip (`Perjalanan`):** the day as numbered steps beside a map with the same numbers. Tap a drive for the route parts, tap a photo for details. It checks opening hours, closed days, travel time, lunch, sunset and how long the day gets. Places that do not fit are listed with the reason. `Edit` shows every day in one list: drag to reorder, or tap the handle for more.
  - **Today:** running late or raining? See what each choice does to the rest of the day before you pick one.
  - **Cost:** estimate per person against your limit, with ways to save.
- **Offers (`Penawaran`):** for travel agents. Add your name, your own cost per item (or keep the example estimate) and margin, then send the customer a link to a branded page. The link holds the whole offer and needs no server. It carries the selling price, never the cost or margin.
- **You (`Kamu`):** your plans, things to check before you leave, display settings, photo credits, and the research and business model (`Riset`).

## How far to trust it

- Travel time comes from real roads without traffic, plus an estimated delay by hour. It is not live traffic.
- Each place says where its opening hours come from: OpenStreetMap, an article, or an estimate.
- Anyone with an offer link can open it, and an old link keeps the old offer.
- Trips are saved in your browser only.

## Files

`data/*.txt` places, food and stays · `data/build.py` makes `src/data.js` · `src/engine.js` scheduling and cost · `src/app.js` interface

```sh
./build.sh                                   # makes demo/index.html; photos stay in img/
JSDOM_PATH=/path/to/jsdom node smoke.js      # click-through test
JSDOM_PATH=/path/to/jsdom node smoke-density.js
```

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. This covers coordinates, some opening hours, `data/map.json` and `data/matrix.json` (travel times worked out with [OSRM](https://project-osrm.org/)).
- Photos from Wikimedia Commons, cropped and resized. Each keeps its own Creative Commons or public domain licence: see `data/photos.json`, or the photo credit in the app.
- Typeface: Libre Franklin, SIL Open Font License.
