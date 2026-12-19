# v8-performance-viewer

Benchmark V8 versions against each other and visualize the speed difference on the web.

The V8 source lives in this repository as the `v8/` git submodule (a fork of upstream V8).
For every benchmark folder, GitHub Actions builds `d8` at each requested version, runs the
benchmark on every build, and publishes an [Astro](https://astro.build) viewer of the
comparison to GitHub Pages. A bench names two or more versions; the viewer draws one bar per
version and measures each against the first (the reference).

## Repository layout

```
v8/                     V8 source (git submodule)
bench/<name>/           one benchmark per folder
  config.json           which versions to compare and which script to run
  <bench script>.js     the benchmark itself
scripts/
  plan.mjs              resolves configs into a build & run plan
  build-d8.sh           builds d8 for one resolved version (depot_tools + gclient)
  harness.js            measurement harness executed inside d8
  measure.mjs           runs the benches referencing one version with its d8 build
  merge-results.mjs     combines per-version measurements into comparison JSON
web/                    Astro + Tailwind CSS viewer (bun)
.github/workflows/bench.yml
```

## Adding a benchmark

Create a folder under `bench/` containing a `config.json` and the benchmark script:

```json
{
  "versions": ["14.5", "14.7", "15.1"],
  "bench": "./array-flat.js"
}
```

`versions` is an ordered list of two or more version specs. The first entry is the reference
the others are compared against; the viewer draws one bar per version and labels each with its
percent versus the reference. Each entry accepts the following version specs.

| Spec | Meaning |
| --- | --- |
| `15.1` | V8 milestone. Resolved to the upstream release branch tip `branch-heads/15.1`. |
| `15.1.208` | Exact or partial upstream tag. The newest matching tag wins (`-pgo` helper tags are ignored). |
| `main` | Any branch existing on the fork (the submodule remote), e.g. `main` or an experiment branch. |
| 40-hex sha | An exact commit on the fork. |
| `bun@1.5.0` | A Bun release (JavaScriptCore), downloaded from oven-sh/bun instead of built. Runs the same harness through `scripts/harness-bun.js`; the d8 flags below do not apply. |

Every bench runs under a fixed 64MB young generation, fixed heap growth, no memory
reducer, and `--no-allocation-site-pretenuring`. The fixed sizes keep the GC schedule
deterministic across samples; the 64MB young generation keeps scavenges rare enough that
allocation-heavy benches measure their workload instead of scavenge scheduling (under a
4MB young generation, array-alloc read 24–25% CV; at 64MB it reads 2–3%); and disabling
allocation-site pretenuring stops constructor allocations from flipping between young and
old space mid-measurement, which is bimodal by nature. `performance.now` still reports
real wall-clock time, so the measurement is not distorted. An optional `"d8Flags"` array
in the config passes additional flags to `d8` before the harness script.

The benchmark script is plain JavaScript executed by `d8`:

```js
function setup() {
  // optional, runs once before timing
}

function run() {
  // required; return a value derived from the work so V8 cannot
  // dead-code eliminate it
}

// optional overrides
var BENCH_CONFIG = { samples: 30, warmupSamples: 10, minSampleMs: 300 };
```

The harness calibrates an inner iteration count so one sample takes at least `minSampleMs`
(300ms by default), discards `warmupSamples` warmup samples, then measures `samples` samples
and reports the median ops/sec of each build. The viewer shows each version's median relative
to the reference. Longer samples average more inner iterations together, so raising
`minSampleMs` is the lever if a bench reads noisily for timing-resolution reasons; GC-pause
noise is already handled by the default d8 flags above.

## CI workflow

`.github/workflows/bench.yml` runs on `workflow_dispatch` (with an optional bench-name
filter) and on pushes to `main` touching `bench/`, `scripts/`, or `web/`.

1. `plan` resolves every config into concrete commits (`node scripts/plan.mjs`).
2. `build` compiles `d8` once per unique version, in parallel, inside the `v8` submodule
   using depot_tools/gclient. Built binaries are cached by commit sha
   (`actions/cache`), so a version is only ever compiled once — expect the first build of
   a new version to take a few hours, and later runs to restore from cache in seconds.
3. `bench` runs one job per bench, and that job measures all of the bench's versions on
   the same runner. Hosted runners have heterogeneous CPUs, so spreading versions across
   runners would compare hardware rather than V8 — sharing the runner holds hardware
   constant. Each version still runs as its own fresh `d8` process (no JIT or GC state
   can leak between versions), the versions are interleaved round-robin over several
   rounds so machine drift hits every version equally, and the reported stats pool all
   rounds. Benches never share a runner with each other. Each measurement records the
   runner CPU model for cross-checking.
4. `merge` combines the per-bench measurements into one comparison JSON per bench, with
   every version's median expressed relative to the first (the reference).
5. `deploy` injects the fresh result JSONs into the viewer, builds it with bun, and
   deploys to GitHub Pages.

GitHub Pages must be set to the "GitHub Actions" source (Settings → Pages). The deploy
job attempts to enable this automatically; if the token lacks permission, enable it once
by hand. Pages requires a public repository unless the plan supports private Pages.

## Viewer development

```sh
cd web
bun install
bun run dev
```

The committed files under `web/src/data/results/` are shim-generated sample data (the
viewer shows a banner for them); CI replaces them with measured results before building.
`SITE_URL` and `BASE_PATH` override the GitHub Pages site and base path at build time.

Scripts can be exercised without building V8: `node scripts/plan.mjs --pretty` prints the
resolved plan, and any JS engine exposing `print`/`load`/`performance.now` can execute
`scripts/harness.js` for a quick smoke test.
