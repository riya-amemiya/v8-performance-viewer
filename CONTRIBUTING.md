# Contributing to v8-performance-viewer

Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening an issue or
pull request.

## Setup

The V8 source is the `v8/` git submodule. The viewer in `web/` uses
[Bun](https://bun.sh).

```sh
cd web
bun install
```

## Checks

Print the build and run plan that the benchmark configs resolve to:

```sh
node scripts/plan.mjs --pretty
```

Run every case of the daily suite:

```sh
node scripts/check-suite.mjs
```

Run every build pipeline and compare each result with its source:

```sh
cd builds
bun install
node build.mjs
```

Test and build the viewer with generated data:

```sh
node scripts/sample-db.mjs
node scripts/export-web.mjs --db data/sample.sqlite
cd web
bun test
bun run build
```

Benchmarks run in GitHub Actions. `.github/workflows/daily.yml` measures the
suite every day, and `.github/workflows/bench.yml` compares the versions named
under `bench/`.

## Benchmarks

Each benchmark is a folder under `bench/` with a `config.json` and the
benchmark script. Cases for the daily run live under `suite/`, and programs
measured before and after a build live under `builds/`. See the README
for the version specs and both script formats.

## Pull requests

Target `main` and fill in the pull request template. Mergify merges pull
requests through its merge queue once CI passes. Pull requests from
contributors also need an approving review from `riya-amemiya`; the
maintainer's own pull requests enter the queue when they carry the `approve`
label. Dependabot pull requests enter the queue once CI passes, without a
review.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open
a public issue for a security problem.
