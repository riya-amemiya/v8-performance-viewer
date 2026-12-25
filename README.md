# v8-performance-viewer

Measure JavaScript engines every day and follow their speed and memory use on the web.

The repository holds three kinds of benchmarks.

- `suite/` holds about 1,400 cases, most of them for arrays. Together with the folders under
  `bench/` they run every day on V8 HEAD, Node 24.x and 26.x, and Bun 1.4.x and 1.5.x. The
  results go into a SQLite database, and the viewer draws them as daily trends.
- `builds/` holds small programs and style sheets, and pipelines of bundlers, minifiers, and CSS
  tools. The daily run measures each program before the build and after every pipeline, so the
  viewer shows which tool emits code that runs slower than its source.
- `bench/` holds benchmarks for individual V8 patches. Each names two or more versions, and the
  viewer draws one bar per version, measured against the first one (the reference).

GitHub Actions builds `d8` from the V8 source, downloads Node and Bun releases, runs the
benchmarks, and publishes an [Astro](https://astro.build) viewer to GitHub Pages. The V8 source
is the `v8/` git submodule (a fork of upstream V8).

## Repository layout

```
v8/                     V8 source (git submodule)
suite/                  cases of the daily run
  config.json           runtimes, sampling, and shard count
  lib.js                defineSuite, array builders for each elements kind
  array/, typed-array/, core/
  issues/               cases for individual V8 performance issues
builds/
  package.json          exact versions of the build tools
  cases/, styles/       the programs and style sheets before the build
  pipelines.mjs         the tools of each pipeline and the cases it cannot build
  build.mjs             writes builds/out and checks that every program still returns the same value
bench/<name>/           one benchmark per folder
  config.json           which versions to compare and which script to run
  <bench script>.js     the benchmark itself
scripts/
  plan-daily.mjs        resolves the runtimes and splits the daily run into shards
  measure-daily.mjs     measures time and peak memory of one shard on every runtime
  measure-styles.mjs    measures the built style sheets in Chrome
  record.mjs            writes measurements and comparisons into the SQLite database
  export-web.mjs        writes the JSON files the viewer reads
  data-branch.sh        pulls and pushes the database on the bench-data branch
  sample-db.mjs         writes a database of generated data for viewer development
  check-suite.mjs       runs every suite case in Node
  check-runtimes.mjs    runs every bench once on each runtime of a plan
  plan.mjs              resolves bench/ configs into a build & run plan
  fetch-release.mjs     downloads Node and Bun releases
  build-d8.sh           builds d8 for one resolved version (depot_tools + gclient)
  harness.js            measurement harness executed inside d8
  harness-host.js       runs the same harness inside Node and Bun
  measure.mjs           runs one bench on all of its versions
  merge-results.mjs     combines per-version measurements into comparison JSON
web/                    Astro + Tailwind CSS viewer (bun)
.github/workflows/      daily.yml, bench.yml, runtimes.yml, deploy.yml, ci.yml
```

## Daily run

`.github/workflows/daily.yml` starts at 00:37 UTC (09:37 JST), on `workflow_dispatch`, and on
pushes to `main` touching `suite/` or `builds/`.

1. `plan` resolves each entry of `suite/config.json`. `head` is the newest commit of upstream
   V8, and `node@24.x` or `bun@1.5.x` is the newest matching release.
2. `runtimes` builds `d8` and downloads the releases. A runtime that fails here is left out of
   the run, and the others are still measured.
3. `builds` runs every pipeline over `builds/`, and `styles` measures the style sheets in the
   runner's Chrome.
4. `measure` runs the shards in parallel. A shard measures all runtimes of a case on the same
   runner, each in a fresh process, in a shuffled order that repeats over three rounds.
5. `record` adds the run to the database and pushes it to the `bench-data` branch. The branch
   has a single commit holding `history.sqlite.gz`. Each run also keeps the database as an
   artifact for 90 days.
6. `deploy` exports the database and publishes the viewer.

Time is the median over all samples. d8 and Node run with the V8 flags described below, and Bun
runs with its defaults. Peak memory is the peak resident set size (`VmHWM`) of a separate process
with default garbage collector settings, which performs the same number of operations on every
runtime. It includes the runtime itself, so Node starts from a higher value than `d8`.

Hosted runners do not all have the same CPU, so absolute times move from day to day. The
viewer's "Relative to Node 24.x" scale divides by the Node 24.x result from the same runner,
which cancels most of that out.

### Working with the database

```sh
scripts/data-branch.sh pull
sqlite3 data/history.sqlite "SELECT measured_on, started_at FROM runs"
```

The same scripts measure on your own machine and need Node 22.13 or newer. `BENCH_FILTER`
limits the run to names containing a substring. A runtime without a binary under `d8-bin` is
skipped, so V8 HEAD needs a `d8` build in `d8-bin/d8-<key>/`. Peak memory needs Linux.

```sh
BENCH_FILTER=binary-search node scripts/plan-daily.mjs --out plan.json
node scripts/fetch-release.mjs --plan plan.json --d8-root d8-bin
node scripts/measure-daily.mjs --plan plan.json --d8-root d8-bin --shard 0 --out measurements
node scripts/record.mjs --plan plan.json --measurements measurements
node scripts/export-web.mjs
```

### Adding a suite case

Add a call to a file under `suite/`, or a new file there. Preparation goes in the outer
function, and the returned function is what gets timed.

```js
defineSuite({ category: 'array', group: 'search', title: 'Search' }, (add) => {
  add({ method: 'indexOf', kind: 'packed-smi', variant: 'miss', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => a.indexOf(-1);
  });
});
```

The timed function returns a value derived from the work. `node scripts/check-suite.mjs` runs
every case in Node.

The first argument of `add` also takes these optional fields.

| Field | Meaning |
| --- | --- |
| `issues` | Issue numbers such as `['RIY-345']`. They become part of the label, so the viewer's search finds the case by number. |
| `async` | `true` when the timed function returns a promise. The harness awaits it before the next call. |
| `requires` | A global such as `'Iterator.zipKeyed'`. `check-suite.mjs` skips the case when its Node lacks it. |
| `d8Flags` | Extra V8 flags for d8 and Node, such as `['--no-turbofan']` for a case about Maglev. Bun ignores them, and a runtime that rejects one records no value. |

### Adding a build case or pipeline

Add a folder under `builds/cases/` whose `index.js` assigns `globalThis.run`, a function that
returns a value derived from the work, and name the folder in `builds/cases.mjs`. A pipeline is an
entry in `builds/pipelines.mjs` with the tools it uses and a function from source to output.

```sh
cd builds
bun install
node build.mjs
```

The speed of the tools themselves is not measured. The source runs as separate unbundled modules.
A style sheet has two measurements. `parse` reads the text into a `CSSStyleSheet`, and `match`
attaches the sheet and computes the styles of a page.

```sh
node scripts/measure-styles.mjs --chrome google-chrome --out measurements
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
| `head` | The newest commit of upstream V8's `main`. |
| `bun@1.5.0`, `bun@1.5.x` | A Bun release (JavaScriptCore), downloaded from oven-sh/bun instead of built. `x` takes the newest match. Runs the same harness through `scripts/harness-host.js`; the d8 flags below do not apply. |
| `node@24.24.0`, `node@24.x` | A Node release, downloaded from nodejs.org. Runs through `scripts/harness-host.js` with the d8 flags below. |

Every bench runs under a fixed 64MB young generation, fixed heap growth, no memory
reducer, and `--no-allocation-site-pretenuring` (left out at `head`, where V8 no longer has that flag). The fixed sizes keep the GC schedule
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

## Version comparisons in CI

`.github/workflows/bench.yml` runs on `workflow_dispatch` (with an optional bench-name
filter) and on pushes to `main` touching `bench/` or the scripts it uses.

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
4. `merge` combines the per-bench measurements into one comparison per bench, with every
   version's median expressed relative to the first (the reference), and records it in the
   database on the `bench-data` branch.
5. `deploy` exports the database, builds the viewer with bun, and deploys to GitHub Pages.
   `deploy.yml` also runs on its own when `web/` changes.

GitHub Pages must be set to the "GitHub Actions" source (Settings → Pages). The deploy
job attempts to enable this automatically; if the token lacks permission, enable it once
by hand. Pages requires a public repository unless the plan supports private Pages.

## Viewer development

Write 90 days of generated numbers for the viewer first. It shows a banner for them. To work
with measured data, run `scripts/data-branch.sh pull` and `node scripts/export-web.mjs` instead.

```sh
node scripts/sample-db.mjs
node scripts/export-web.mjs --db data/sample.sqlite
```

Then start the viewer.

```sh
cd web
bun install
bun run dev
```

`SITE_URL` and `BASE_PATH` override the GitHub Pages site and base path at build time.

Scripts can be exercised without building V8: `node scripts/plan.mjs --pretty` prints the
resolved plan, and any JS engine exposing `print`/`load`/`performance.now` can execute
`scripts/harness.js` for a quick smoke test.
