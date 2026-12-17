# 2D Physics Integration Lab

[Open demo](https://kumi0708.github.io/2d-physics-integration-lab/) · [日本語](README.md)

Keep the forces and initial state the same. Change only the integration method, then compare trajectories, energy drift and distance from an exact solution. Unlike the [Fixed-Point Physics Lab](https://github.com/kumi0708/fixed-point-physics-lab), this lab changes the update rule, not the storage precision.

![Live desktop view showing a growing Explicit Euler trajectory beside Symplectic Euler](art/desktop.webp)

## Try these experiments

1. Leave the default **2D spring / Δt 0.100 s** selected. Choose **18秒後を見る** to jump to 18 seconds. Energy changes by **+499.58%** with Explicit Euler and **+2.67%** with Symplectic Euler.
2. Try **Δt 0.050 s** with the same inputs. Explicit Euler falls to **+145.68%**, while the number of updates doubles from 180 to 360.
3. Try **円軌道 (Circular orbit)** with Velocity Verlet or RK4. Energy drift and position error are different quantities: a path can have nearly the right energy but be at the wrong point at a given time. Use the scrubber, playback or single-step control.

![Exact and simulated spring trajectories on identical axes](art/trajectory.en.svg)

![Relative energy change after halving the time step](art/step-size.en.svg)

## Four update rules

![Euler update order, Verlet acceleration averaging and RK4 slope weights](art/updates.en.svg)

| Method | How it updates | Acceleration evaluations per step here | Typical global order |
|---|---|---:|---|
| Explicit Euler | Update position using old velocity | 1 | 1 |
| Symplectic Euler | Update velocity first; use it for position | 1 | 1 |
| Velocity Verlet | Advance position, then average old and new acceleration for velocity | 2 | 2 |
| RK4 | Combine four weighted slopes | 4 | 4 |

The scenes are a normalized 2D spring (a = −r) and circular and elliptical initial conditions under central gravity (a = −r / |r|³). Dashed paths are exact solutions for the spring and circular orbit; no exact path is drawn for the elliptical scene. The y-axis is shared across both methods and shows 100 × (E − E₀) / |E₀|. This is not a collision solver, fixed-point simulator or performance benchmark. Low energy drift alone does not guarantee low position error or stability.

<img src="art/mobile.webp" width="320" alt="Mobile view: both trajectories and their shared energy chart.">

## Run and test locally

From the repository, run `python3 -m http.server 8000 --directory docs` and open <http://localhost:8000>. Run tests with `node --test`. No external dependencies or API keys. GitHub Pages serves `main:/docs`.

[Integrator core](docs/physics.mjs) · [UI and rendering](docs/lab.mjs) · [Tests](test/physics.test.mjs)
