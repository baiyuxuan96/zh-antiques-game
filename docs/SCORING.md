# Scoring

Implementation: [`shared/scoring.ts`](../shared/scoring.ts). Tests: [`tests/core.test.ts`](../tests/core.test.ts).

Each object is worth up to **10,000** points: **5,000** for place and **5,000** for time. A daily challenge of ten objects is worth 100,000.

**Time-only rounds.** Objects 4 and 8 of each daily challenge are dated objects with no defensible place of manufacture (most of the collections). There is no map guess; the time score counts **double** (`roundPoints` in `shared/scoring.ts`), so they are worth 10,000 like the others.

## Place

Every playable object has an **accepted area** made of real administrative boundaries (built by `npm run build:places` from geoBoundaries data; rules in `shared/areas.ts`):

| Attribution | Accepted area |
|---|---|
| City, site or kiln ("Jingdezhen ware", "Anyang", painter based in Suzhou) | a generous city area: the county containing it plus the neighbouring counties of the same province within 65 km (≈ a prefecture-level city); Beijing and Shanghai use the whole municipality |
| Kiln district spread over several counties (Jun, Cizhou, Yue, qingbai) | the union of the counties around the documented production centre |
| Province ("Zhejiang province") | the province |
| "Henan or Hebei" | both provinces |
| Broad region ("Northern China") | the union of its provinces |
| Archaeological culture (Liangzhu, Hongshan …) | the counties of the culture's core distribution, clipped to the relevant provinces |

```
distance = 0 if the pin is inside the area, otherwise the distance to the area's nearest border
points   = round(5000 × e^(−distance / 600 km))
```

* A pin anywhere inside the accepted area scores full marks.
* Outside it, points fall smoothly with the distance to the border: 100 km ≈ 4,230; 300 km ≈ 3,030; 600 km ≈ 1,840; 1,200 km ≈ 680.
* Level 5 objects ("China" only, or find-spot only) are never used for place scoring.
* If boundary data were missing for a place, the game falls back to a circle of the place's uncertainty radius (`scoreGeo`).

## Time

Guesses are always intervals — a dynasty, sub-period, archaeological culture, parallel regime or reign — and objects are dated to ranges (`earliest`–`latest`, from the museum).

```
gap       = years between guess interval and accepted range (0 if they overlap)
T         = 100 + 0.08 × max(0, 2000 − midpoint of accepted range)     // tolerance grows with age
closeness = e^(−gap / T)
coverage  = (overlap length) / (guess length)                          // only when overlapping
factor    = 0.8 + 0.2 × min(1, coverage / 0.5)                         // 1.0 when not overlapping
points    = round(5000 × closeness × factor)
```

Examples:

| Object dated | Guess | Points |
|---|---|---|
| 1662–1722 (Kangxi) | Kangxi reign | 5,000 |
| 1662–1722 | Qing dynasty (1644–1911) | ≈ 4,450 |
| 1644–1911 | Kangxi reign | 5,000 (guess entirely inside the range) |
| 1750–1800 | Ming dynasty (ends 1644) | ≈ 2,030 (106 years off, T ≈ 118) |
| 2500–2000 BC | Shang (starts 1600 BC) | ≈ 2,020 (400 years off, T ≈ 440) |

The precision factor means a broad but correct guess still earns 4,000+, while a narrower correct guess earns the last few hundred points — "near-maximum when overlapping substantially", as the brief asks.

## Results bands

Share grids and progress dots colour each component: ≥ 4,500 🟩 · ≥ 3,500 🟨 · ≥ 2,000 🟧 · ≥ 750 🟥 · otherwise ⬜.
