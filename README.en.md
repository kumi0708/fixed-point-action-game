[日本語](README.md) | **English**

# 1/256 — Run without decimals

An action game that splits one pixel into 256 and moves everything with integers: position, speed and gravity. Throw away the fraction below 256 and **gravity becomes 0, so you fly**.

### ▶ [Play in your browser](https://kumi0708.github.io/2d-physics-integration-lab/)

[![Title screen](docs/images/hero.png)](https://kumi0708.github.io/2d-physics-integration-lab/)

## Why dropping the fraction lets you fly

<img src="docs/images/fly.gif" width="720" alt="Cutting fractions at the top of a jump and flying level across a valley">

| | Per frame | Stored integer | Fraction dropped |
|---|---:|---:|---:|
| Running speed | 1.375 px | 352 | 256 (1 px) |
| Gravity | 0.25 px | 64 | **0** |

Gravity is less than one pixel, so its whole part is 0. During a cut your vertical speed stays at its current whole number, shown above the runner. **Press at 0 to fly level.**

The square moon is one pixel, magnified. It fills with light as your fraction grows and drains when you cut.

The speed and gravity are the values commonly given for normal movement in *Mega Man 2* (1988). The character and stages are original.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | ← → / A D | ◀ ▶ |
| Jump (hold for height) | Space / ↑ / W / Z | Jump |
| Cut fractions | Hold jump again in mid-air, or Shift / X | Hold jump again in mid-air |
| Pause / restart | P, Esc / R | Ⅱ |

Your best run returns as a ghost. Only the inputs are saved: with integer physics, the same inputs give the same run.

## Lab

[![Two runners, one keeping and one dropping fractions](docs/images/lab.png)](https://kumi0708.github.io/2d-physics-integration-lab/#/lab)

Race a runner that keeps fractions against one that drops them, or change the [gravity, bit count and update order](https://kumi0708.github.io/2d-physics-integration-lab/#/lab/jump) of a jump. [How it works](https://kumi0708.github.io/2d-physics-integration-lab/#/how) has five pictures you can play with.

## Run locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. No build step or dependencies.

```bash
node --test test/*.mjs
```

After editing a stage, `node tools/solve.mjs` checks that every stage can be cleared and rebuilds the demo inputs.
