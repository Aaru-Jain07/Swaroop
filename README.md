# Swaroop स्वरूप

**Machines speak before they break.** Swaroop is an XR digital twin of a motor and pump. It hears a part wearing out, shows it inside the machine, says how many days are left, and picks the cheapest day to fix it. English and Hindi.

![Landing page](docs/hero.jpg)

## Run it

```bash
python dev_server.py      # http://localhost:8000  (or: npm start)
npm test                  # 30 checks
```

Needs Node 18+. There is nothing to install. The packed scripts in `web/dist` are included; after editing `web/js`, run `npm i && npm run build`. Without Node the site still runs; only `/api` is missing.

**Deploy:** push to GitHub, import the repo in Vercel, keep every default. `vercel.json` sets up the site and the API.

## 90-second judge tour

**Short on time?** Press **Watch the demo** in the app: about 80 seconds, nine scenes, wear to repair, playing itself on the real controls.

1. **Landing:** a working hall seen from above. Scroll to the mechanic at Pump 2, touch a part to see its signal, tap to hear it. Then the casing turns to glass, a drawing becomes the real machine and comes apart. **The same month, twice** compares a breakdown with a planned repair, using the engine's own prices.
2. **Machine:** drag the day slider and watch the bearing wear out, fail and get repaired. Try X-ray, Pull apart and Heat.
   **Vibration** puts today's machine beside the same machine on day 0, in slow motion, with the real movement enlarged by the amount printed on screen. **Why it thinks so** shows the readings behind the answer and why six other causes were turned down.
   Press **Factory** to see all three pumps, the people at work and the casting line their water cools. Floor bands and hanging boards show each pump's state. When a pump is locked off, the line stops and the line workers stop too.
3. **Repair plan:** every coming day has a price in rupees. Change your costs and the best day moves. Approve it, then do the repair with your own hands: tap the bolts, drag the guard, casing, impeller and housing off, change the bearing.
4. **Run cheaper:** the best pump speed for each hour, from pump physics and the power price.
5. **Check a real machine:** open a real recording of a broken bearing, or your own.
6. **View in AR:** the pump at full size on an AR-capable Android phone (Chrome), or the whole walkable factory in a Quest headset. Grab parts with the controllers; the knock gets louder as you lean in. AR and VR need an `https` link.

| The twin | A real recording |
|---|---|
| ![App](docs/app0.jpg) | ![Check](docs/app1.jpg) |

![The factory the pumps keep running](docs/factory.jpg)

## How it works

```mermaid
flowchart LR
  A[Sensor, WAV or phone recording] --> B[Envelope analysis in 6 bands]
  B --> C[Match against bearing geometry]
  C --> D[Named fault, or 'unclear']
  D --> E[Growth trend, 2,000 futures]
  E --> F[Days left as a range]
  F --> G[Price of every repair day]
  G --> H[You approve]
  D --> I[3D twin, AR, VR]
```

The same engine (`web/js/engine`) runs in the browser and on the server. There is no trained model and no language model, so nothing can invent a number.

| File | Job |
|---|---|
| `dsp.js`, `bearing.js`, `diagnose.js` | Signal maths, bearing tones, fault naming |
| `life.js`, `plan.js` | Days left, repair-day prices |
| `motion.js` | Real movement in millimetres, for the enlarged Vibration view |
| `process.js` | Pump curves and the cheapest 24-hour plan (dynamic programming) |
| `web/js/twin/` | The machine, built in code |
| `web/js/twin/room.js` | The factory hall and the casting line |
| `web/js/twin/people.js`, `crew.js`, `web/people/` | The seven workers. Bodies start from MakeHuman's CC0 mesh; clothes, paint, poses and tools are ours |
| `web/js/twin/fx.js` | Contact shading and floor reflection |
| `web/js/film.js`, `web/film/` | The landing page's scroll film: pictures filmed from the live twin, so the page opens at once and never drops frames |
| `web/js/xr.js` | Phone AR and headset VR (WebXR) |

## API for sensors

```bash
curl -X POST localhost:8000/api/diagnose -H 'content-type: application/json' \
  -d '{"samples":[...8192 to 60000 readings in g...],"fs":12000,"bearing":"6205","rpm":1440}'
```

Also `GET /api/machine?id=bearing&day=20`, `GET /api/optimise?water=620&tank=180`, `GET /api/health`.

## What is proven, and what is not

| Claim | Status |
|---|---|
| Faults caught on real recordings | **60 of 60** four-second clips at motor loads not used for tuning, given a healthy recording of the same machine first |
| Right part named | **49 of 60** (outer ring 26/28, inner ring 12/16, ball 11/16) |
| False alarms | 0, but on only 2 healthy clips: too few to be sure |
| With no healthy recording first | 50 of 60 flagged; 41 of the 42 parts it named with confidence were right. Measured on all four loads |
| Days-left range | Held the truth for 331 of 400 **simulated** machines (83%, target 80%) |
| Demo machine and factory | Simulated wear, read by the real engine. The hall and casting line are an illustration |
| AR and VR | Tested in an emulated Quest 3 only. **Not yet tried on a real phone or headset** |
| Phone microphone accuracy | Not proven. Needs a field trial |
| Costs and power prices | Samples. Replace with your own |

Data: [CWRU Bearing Data Center](https://engineering.case.edu/bearingdatacenter). Loads of 0 and 1 hp were used while tuning, 2 and 3 hp were held out. The same test bearings appear at every load, so this is not a test on unseen machines. Re-run with `node bench/cwru.mjs <folder>`.

Team **Mariners**: Aaradhya Jain, Aaditya Kore, Vivan Chheda.
