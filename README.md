<div align="center">

<a href="https://swaroop-nine.vercel.app"><img src="docs/hero.svg" alt="Swaroop: Know which pump will fail, and when. A mechanic listens to a pump in a factory hall." width="100%"></a>

**Live:** https://swaroop-nine.vercel.app · **Code:** https://github.com/Aaru-Jain07/Swaroop

### A pump bearing starts to chip. Nobody can see it or feel it. Swaroop hears it, shows it inside the machine, and says: repair on Sunday, ₹2,700. Wait until it breaks, ₹60,800.

![Dependencies](https://img.shields.io/badge/server%20packages-0-1f4a35?style=for-the-badge)
![Tests](https://img.shields.io/badge/tests-44%20passing-2f7d55?style=for-the-badge)
![Recorded faults caught](https://img.shields.io/badge/recorded%20faults%20caught-60%20of%2060-c63a0c?style=for-the-badge)
![Languages](https://img.shields.io/badge/languages-English%20·%20हिंदी-e0a11b?style=for-the-badge)
![XR](https://img.shields.io/badge/WebXR-AR%20·%20VR-1f4a35?style=for-the-badge)
![Keys](https://img.shields.io/badge/API%20keys%20needed-0-2f7d55?style=for-the-badge)

### [▶ Watch the demo play itself](https://swaroop-nine.vercel.app/app/index.html#demo) &nbsp;·&nbsp; [Open the live machine](https://swaroop-nine.vercel.app/app/index.html)

**Team Mariners** · Aaradhya Jain · Aaditya Kore · Vivan Chheda · Vivaan Bhimani<br>
<sub>Realms 2.0 · XR-Based Industrial Digital Twin for Predictive Maintenance and Process Optimization</sub>

<img src="docs/demo.webp" alt="Walk-through: the factory from above, the mechanic at Pump 2, the glass casing, enlarged vibration, the evidence, the repair plan and the hands-on repair" width="88%">

</div>

---

## ⚡ 60-second summary for judges

| | |
|---|---|
| **What it is** | A digital twin of a motor and pump that you can walk around, see through and take apart. It finds a part that is wearing out, says how many days are left, picks the cheapest day to fix it, and plans how all three pumps should run until then. |
| **Try it** | [Press play](https://swaroop-nine.vercel.app/app/index.html#demo): ten scenes, about 95 seconds, on the real controls. Or take the [guided tour](https://swaroop-nine.vercel.app/app/index.html#tour), eight short steps. No sign-up and nothing to install. |
| **Connect a real machine** | [Go live](https://swaroop-nine.vercel.app/app/index.html#live): scan the code with a phone and hold it near a fan or motor. The twin learns its normal sound, stops when it stops, and warns when the sound changes. |
| **Why it matters** | One worn pump can stop a whole casting line. In the sample factory the same bearing costs **₹2,700** if it is changed on Sunday and **₹60,800** if it breaks on a working day. |
| **What is new** | **The prediction changes the plan:** the worn pump gets less work until its repair day · it shows its evidence and why six other causes lost · it says "unclear" when the pattern is unclear · every repair day has a price · the repair is done with your own hands, on screen or in a headset |
| **How it knows** | Bearing geometry and signal maths. There is no trained model and no language model, so nothing can invent a number. |
| **Runs on** | Laptop and phone browsers. AR on an AR-capable Android phone (Chrome) with the hands-on repair, AR on an iPhone (Safari) with the pump opening up at full size, VR on a Quest headset with your own hands. |
| **Honest limits** | The demo machine's 30 days of wear are simulated. The live phone link has been tested between two browsers with a motor sound, not yet with a real phone beside a real machine. [Full list ↓](#-what-is-proven-and-what-is-not) |

### How it answers the problem statement

| The brief asks for | In Swaroop |
|---|---|
| **Industrial digital twin** | A motor, pump and factory hall that change with the readings, from the demo machine or [live from a real one](https://swaroop-nine.vercel.app/app/index.html#live) |
| **Predictive maintenance** | [Predict](https://swaroop-nine.vercel.app/app/index.html#plan): the worn part, a range of days left, and a price for every repair day |
| **Process optimization** | [Optimize](https://swaroop-nine.vercel.app/app/index.html#run): all three pumps planned together, every hour, from the power price, water, tank level **and the wear it predicted** |
| **XR** | The pump at full size in AR, the whole walkable factory in VR |

## ▶ Judge's 5-minute tour

**Short on time?** Press **Open the live machine** on the first screen. The large pictures of the opening film load only when you scroll, so the first screen needs about 5 MB on a phone.

1. **The hall.** Scroll the [landing page](https://swaroop-nine.vercel.app). Seven people are at work. Stop at the mechanic and tap a part to hear it.
2. **The machine.** [Open it](https://swaroop-nine.vercel.app/app/index.html) and drag the day slider. The bearing wears out, fails and gets repaired.
3. **Look inside.** Try **X-ray**, **Pull apart** and **Heat**.
4. **Vibration.** Today's machine stands in front of the same machine on day 0, in slow motion. The body moves the same as when healthy. Only the bearing housing jumps, by a few millionths of a millimetre.
5. **Why it thinks so.** The knock rate stands on the outer ring's mark, and each other cause shows why it lost.
6. **Factory.** Press **Play the day**. Water moves in the pipes, the tank fills and empties, and the boards show each pump's speed. Pick a **What if?**: with Pump 2 locked on a working day the other two fall short, on a Sunday they are enough.
7. **[Predict](https://swaroop-nine.vercel.app/app/index.html#plan).** Change your costs and the best day moves. Then start the repair and touch the pump **before** locking the power: Swaroop stops you. Lock it, prove it dead, drain it, then take it apart by hand. The casting line stops, and so do its workers. Open the report at the end.
8. **[Check a real machine](https://swaroop-nine.vercel.app/app/index.html#check).** Open a real recording of a broken bearing, or your own.
9. **[Go live](https://swaroop-nine.vercel.app/app/index.html#live).** Scan the code with a phone, or use the laptop's own microphone, next to a running fan. After about 15 seconds switch the fan off: the twin stops too.
10. **Ask Swar**, the robot, "why?" or "कितने दिन बचे हैं?"

## 📸 Inside

| | |
|---|---|
| <img src="docs/real.jpg" alt="The machine page: a mechanic listens to the pump, with days left and repair prices beside it"> **Machine.** The answer, the days left and three prices | <img src="docs/xray.jpg" alt="X-ray view: a glass casing with the worn front bearing marked"> **X-ray.** The worn part, inside a glass casing |
| <img src="docs/shake.jpg" alt="Vibration view: today's machine in front of the healthy one from day 0"> **Vibration.** Today beside day 0, movement enlarged | <img src="docs/why.jpg" alt="Evidence: knock rates on the outer ring's marks, and a score for each cause"> **Why it thinks so.** The evidence, and why the others lost |
| <img src="docs/repair.jpg" alt="Guided repair: an unsafe touch is stopped until the power is locked off"> **Guided repair.** An unsafe touch is stopped | <img src="docs/plant.jpg" alt="The pump room at 14:00: speeds, tank level and moving water for the best plan"> **Optimize.** The pump room, hour by hour |
| <img src="docs/vr.jpg" alt="In VR: gloved hands over the pump, with the repair card for step 5 of 9"> **Repair in VR.** Your own hands, the real sequence. Controllers buzz for a right move and warn for an unsafe one (headset emulator) | <img src="web/ar/pump-xray.webp" alt="The x-ray pump an iPhone places on the floor at full size"> **AR on iPhone.** The pump on your floor at full size, opening up to show the worn bearing |
| <img src="docs/live.jpg" alt="Live: the twin follows a running machine through a phone, with its change from normal"> **Live.** The twin follows a machine a phone is listening to | <img src="docs/tour.jpg" alt="Guided tour, step 4: the answer panel is lit and explained"> **Guided tour.** Eight steps over the real controls |

<details><summary><b>More pictures: pulled apart, the full pump plan, repair plan, the bearing change, a real recording, what one bearing costs</b></summary>

| | |
|---|---|
| <img src="docs/apart.jpg" alt="The machine pulled apart along its shaft"> **Pull apart.** Every part along its shaft | <img src="docs/run.jpg" alt="Each pump's work for every hour, and what the prediction changed"> **Optimize.** The full plan |
| <img src="docs/plan.jpg" alt="Repair plan: a price in rupees for each coming day"> **Repair plan.** A price for every coming day | <img src="docs/bearing.jpg" alt="Guided repair, step 8: the worn bearing glows on the shaft, with the tool to use"> **Change the bearing.** Step 8 of 9, by hand |
| <img src="docs/check.jpg" alt="A real recording checked, outer ring damaged"> **Check a real machine.** A real broken bearing, named | <img src="docs/month.jpg" alt="The same month with and without Swaroop, 60,800 against 2,700 rupees"> **The same month, twice.** Without and with Swaroop |

</details>

## 🧰 What it does

| | |
|---|---|
| 👂 **Hears** | Finds the tiny repeating knocks a worn bearing makes, under the noise of a running machine |
| 🔎 **Names** | Outer ring, inner ring, ball, out of line, out of balance, or a starved pump. If nothing is clearly ahead, it names no part |
| 📅 **Counts** | Days left as a range, from 2,000 possible futures |
| 💰 **Prices** | The expected cost of repairing on each coming day, with your own output, part and labour prices |
| 🔧 **Guides** | A nine-step repair you do by hand, or press **Do it for me**. Steps are read aloud in English or Hindi |
| 🦺 **Keeps you safe** | Power locked, proven dead, pump drained: until those are done, touching any other part is stopped. Wrong parts are pointed out too |
| 📄 **Reports** | Time per step, unsafe moves stopped, wrong parts touched, the cost, and the vibration back at normal. Save it or send it on WhatsApp |
| ⚡ **Optimizes** | A 24-hour plan for three pumps on one shared pipe, solved exactly. It spares the worn pump and still costs less than running flat out |
| 🧪 **Tries it first** | Five "what if" cases on the twin: a hot day, dearer evening power, a pump locked off on a working day or a Sunday |
| 📡 **Goes live** | A phone, a sensor or this device's microphone moves the twin. It learns normal in about 15 seconds, then reports a change, a stop, or a bearing part when the pattern is clear |
| 🗂️ **Remembers** | Each machine's normal and its readings are saved in your browser. Listen again next week, compare, or download a CSV |
| 🧭 **Shows you round** | A guided tour on the first visit, and any time from the bar |
| 📱 **Checks yours** | Record on a phone, or open a WAV or CSV file. It is read on your device |
| 🤖 **Answers** | Swar understands English, Hindi and Hinglish, and answers with the engine's numbers only |
| 🥽 **Steps out** | The pump on your floor in AR. In VR, grab parts with the controllers, and the knock gets louder as you lean in |

## 🏗️ How it works

```mermaid
flowchart LR
  P[Phone, sensor<br>or microphone, live] --> B
  A[WAV, CSV or<br>phone recording] --> B[Envelope analysis<br>in 6 bands]
  B --> C[Match against<br>bearing geometry]
  C --> D{Clear answer?}
  D -->|yes| E[Named fault<br>with evidence]
  D -->|no| U[Says it is unclear]
  E --> F[Growth trend<br>2,000 futures]
  F --> G[Days left<br>as a range]
  G --> H[Price of every<br>repair day]
  G --> O[24-hour plan for<br>all three pumps]
  O --> T
  H --> I[You approve]
  E --> T[3D twin · AR · VR]
```

### From first knock to repair

```mermaid
sequenceDiagram
  participant M as Machine
  participant S as Swaroop
  participant O as Owner
  participant T as Technician
  M->>S: vibration reading
  S->>S: 86 knocks a second = outer ring of a 6205
  S->>O: front bearing, days left, a price for each day
  O->>S: approve Sunday
  S->>T: job note and nine-step guided repair
  T->>M: new bearing
  M->>S: back to its normal level
```

<details><summary><b>The maths, in plain words</b></summary>

- **A chip makes a click, not a tone.** Each time a ball rolls over it, the housing rings at a few kHz. Swaroop takes the outline (envelope) of that ringing and counts how often it repeats.
- **The count names the part.** Ball count, ball size, ring size and shaft speed fix how often each part would knock. For a 6205 bearing at 1,440 rpm the outer ring gives 86.0 a second.
- **Wear grows by a steady percentage.** Swaroop finds the day it began, fits the growth and runs 2,000 futures. The middle 80% becomes the days-left range.
- **Every day gets a price.** Lost output, part and labour, plus the chance that it breaks first. A Sunday or a power cut costs no output.
- **The pump room** is planned with dynamic programming over 24 hours: up to 343 speed combinations an hour, 60 tank levels, and the shared pipe that makes pumps slow each other down. Each running hour also costs some of a pump's remaining life. That price comes from the days-left forecast, and wear is taken to grow with speed to the 7th power (bearing life falls with load cubed, and load follows speed squared).

</details>

<details><summary><b>How the live link works</b></summary>

- The laptop makes a random code and shows it as a QR code. The phone opens a small page, listens for four seconds at a time and runs the engine **on the phone**.
- Only a summary leaves it, under 1 KB: loudness, eight frequency bands, the three bearing scores and a small spectrum. The sound itself is never sent.
- The two devices find each other through [ntfy.sh](https://ntfy.sh), a free public relay, then connect directly (WebRTC). If a network blocks that, readings go through the relay, about one every 20 seconds. If it also refuses posts to the relay, our server passes the sealed message on (`/api/relay`) and keeps nothing.
- Every relay message is encrypted (AES-GCM). The key is in the QR code only, so the relay cannot read it.
- Normal is the middle of the first four steady readings. A change needs three of the last five readings, so one slammed door does nothing.
- From a microphone, only the three bearing patterns may name a part. A vibration sensor may name all six faults.

</details>

The same engine in `web/js/engine` runs in the browser, on the server and in the tests.

## 🎬 The factory

Everything runs in the browser with three.js. The machine, hall, casting line, vests, tools and every movement are made in code. The workers' bodies, skin, shirts, trousers and boots are MakeHuman's free CC0 set, and the concrete, plaster and painted steel are photographs from Poly Haven (CC0). Light bouncing around the hall is baked in Blender, so it costs nothing while you look around.

- **The landing page is a film shot from the live twin.** It uses 241 pictures on laptops and 131 on phones and mixes neighbours while you scroll, so the page opens quickly and glides on weak graphics chips.
- **The app is live 3D.** It lowers its own quality when a device is slow, and shows a picture first while the 3D loads.
- **People react.** Lock the pump off and the line stops, and the line workers stop with it.

## 🚀 Run it

```bash
git clone https://github.com/Aaru-Jain07/Swaroop.git
cd Swaroop
python dev_server.py      # http://localhost:8000  (or: npm start)
npm test                  # 44 checks
```

Needs Node 18 or newer and nothing else. Without Node the site still opens, but the `/api` addresses do not work. After editing `web/js`, run `npm i && npm run build` to repack the scripts.

**Deploy:** import the repo in Vercel and keep every default. `vercel.json` has the settings, and there are no keys to add. AR and VR need an `https` link.

<details><summary><b>API for sensors</b></summary>

```bash
curl -X POST localhost:8000/api/diagnose -H 'content-type: application/json' \
  -d '{"samples":[...8192 to 60000 readings in g...],"fs":12000,"bearing":"6205","rpm":1440}'
```

| Address | Gives |
|---|---|
| `POST /api/diagnose` | The fault in one reading |
| `POST /api/live` | Same data plus `"link"` from the **Connect a real machine** window: the twin on that screen moves |
| `GET /api/machine?id=bearing&day=20` | The demo machine on any day |
| `GET /api/plant?left2=8&water=2200` | The 24-hour plan for all three pumps, with 8 days left on Pump 2 |
| `GET /api/optimise?water=620&tank=180` | The cheapest plan for a single pump |
| `GET /api/health` | Whether the server is up |

</details>

## ✅ What is proven, and what is not

| Claim | Status |
|---|---|
| Faults caught on real recordings | ✅ **60 of 60** four-second clips, at motor loads not used for tuning, given a healthy recording of the same machine first |
| Right part named | 🟡 **49 of 60** (outer ring 26/28, inner ring 12/16, ball 11/16) |
| False alarms | 🟡 0, but on only 2 healthy clips: too few to be sure |
| With no healthy recording first | 🟡 50 of 60 flagged. 41 of the 42 parts it named with confidence were right. Measured on all four loads |
| Days-left range | 🟡 Held the truth for 331 of 400 **simulated** machines (83%, target 80%) |
| Demo machine and factory | 🔵 Simulated wear, read by the real engine. The hall and casting line are an illustration |
| Pump room plan | 🔵 Calculated from textbook pump laws and sample prices. The longer life for a rested pump is a theory estimate, capped at 2.5 times |
| Costs and power prices | 🔵 Samples. Replace them with your own |
| AR and VR on Android and Quest | ⚪ Tested in an emulated Quest 3 only: all nine repair steps, hand tracking and AR placement. **Not yet tried on a real phone or headset** |
| AR on iPhone | ⚪ The two USDZ files pass all 30 of OpenUSD's own validation rules. **Not yet opened on a real iPhone** |
| Live link: phone or microphone to twin | 🟡 Built. Tested between two browsers with a motor sound: it learned normal, connected directly, and stopped the twin when the sound stopped. **Not yet tried with a real phone beside a real machine** |
| Live vibration sensor | ⚪ The address for it is built and tested with simulated readings. No sensor has been wired up yet |
| Naming a part through a phone microphone | ⚪ Not proven. Needs a field trial |
| Days left for your own machine | ⚪ Not built. It needs weeks of saved readings and a known failure limit |

**About the test data:** the recordings come from the [CWRU Bearing Data Center](https://engineering.case.edu/bearingdatacenter). Loads of 0 and 1 hp were used while tuning, and 2 and 3 hp were held out. The same test bearings appear at every load, so this is not a test on unseen machines. Run it again with `node bench/cwru.mjs <folder>`.

**Next:** a vibration sensor on a real motor, then trials on a real phone and headset.

## 📁 What is in the repo

| Path | What it holds |
|---|---|
| [`web/js/engine/`](web/js/engine) | The thinking: `diagnose.js` names the fault, `life.js` counts the days, `plan.js` prices them, `plant.js` plans the pump room, `process.js` holds the pump physics, `motion.js` measures real movement, `repair.js` and `joblog.js` run the safe repair and its record, `live.js` learns a real machine's normal sound |
| [`web/js/twin/`](web/js/twin) | The 3D: `machine.js`, `room.js` (the hall), `people.js` and `crew.js` (the workers) |
| [`web/js/`](web/js) | The app, the landing film, the self-playing demo, the guided tour, the live link (`live.js`, `link.js`, `phone.js`), saved machines, the evidence panel, Swar, AR and VR |
| [`web/film/`](web/film), [`web/people/`](web/people) | The landing film's pictures and the workers' bodies |
| [`server.js`](server.js), [`api/`](api) | The server and API, with no packages |
| [`bench/`](bench) | The accuracy test on real recordings, and the build script |
| [`tests/`](tests) | 44 automated tests |

## 🤝 How AI was used

We used Claude (Anthropic) to write much of the code and help with documents. Our team chose the problem, directed the features and tested the result. 3D models, recordings and libraries are credited below.

## 🙏 Credits

three.js (MIT) · QR Code Generator by Kazuhiko Arase (MIT) · Barlow, IBM Plex Mono and Mukta (SIL Open Font License) · MakeHuman bodies and clothes (CC0) · Poly Haven surfaces (CC0) · bearing recordings from the Case Western Reserve University Bearing Data Center. Full list in [THIRD_PARTY.md](THIRD_PARTY.md). Built with help from AI tools (Claude).

<div align="center">

**Team Mariners** · Aaradhya Jain · Aaditya Kore · Vivan Chheda · Vivaan Bhimani<br>
<sub>Dwarkadas J. Sanghvi College of Engineering, Mumbai</sub>

</div>
