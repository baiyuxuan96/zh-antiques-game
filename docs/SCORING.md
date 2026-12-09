# Scoring

Implementation: [`shared/scoring.ts`](../shared/scoring.ts). Tests: [`tests/core.test.ts`](../tests/core.test.ts).

Each object is worth up to **10,000** points: **5,000** for place and **5,000** for time. A daily challenge of ten objects is worth 100,000; the five-object short challenge 50,000. Time-only practice rounds (objects with no defensible place of manufacture) are worth 5,000 each.

## Place

Every playable object has an attributed point and an **uncertainty radius** that depends on how precise the attribution is (see `docs/DATA_SOURCES.md` → geographical precision).

```
tolerance = max(object radius, minimum for its precision level)
            minimums: L1 40 km · L2 120 km · L3 300 km · L4 150 km
excess    = max(0, distance(pin, point) − tolerance)
points    = round(5000 × e^(−excess / 600 km))
```

* A pin anywhere inside the attributed area scores full marks, so a player is never penalised for picking a different plausible spot inside a province, culture area or broad region.
* Outside it, points fall smoothly: 300 km beyond the edge ≈ 3,030; 600 km ≈ 1,840; 1,200 km ≈ 680.
* Level 5 objects ("China" only, or find-spot only) are excluded from place scoring entirely.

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
