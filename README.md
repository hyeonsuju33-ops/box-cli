# XenoBox CLI

`xenobox` moves the macOS jobs of your GitHub Actions workflows to XenoBox Macs, shows why a job failed, and shows what it cost. GitHub Actions starts the jobs, so you do not need a Mac or Xcode on your own computer.

```yaml
runs-on: xenobox-macos-latest
```

## Install

Linux and macOS:

```sh
curl -fsSL https://xenobox.dev/install.sh | sh
```

Windows (PowerShell):

```powershell
irm https://xenobox.dev/install.ps1 | iex
```

With Node 18 or later, on any of them:

```sh
npm install -g @xenoci/box
```

There are builds for x64 and arm64.

## First job

In a clone of a repository that belongs to a GitHub organization:

```sh
xenobox init
```

It signs you in with GitHub, changes the `macos-*` jobs in `.github/workflows` to `xenobox-macos-latest`, and checks that the [XenoBox GitHub App](https://github.com/apps/xenobox-dev/installations/new) can see the repository. Review the diff, commit it and push. To see the changes first, run `xenobox migrate --dry-run`.

To have a coding agent do the move, give it [docs.xenobox.dev/start.md](https://docs.xenobox.dev/start.md).

## Commands

| Command | What it does |
|---|---|
| `xenobox login`, `xenobox logout` | Sign in with GitHub, or end the sign-in on this computer |
| `xenobox whoami` | Show who is signed in and the current organization |
| `xenobox init` | Sign in if needed, then do what `migrate` does |
| `xenobox migrate` | Change the macOS jobs, then check the GitHub App and the first job |
| `xenobox jobs` | List recent jobs; `--commit SHA` (7 to 40 characters) shows only the jobs of one commit, and `--pr N` only those of one pull request |
| `xenobox jobs --commit SHA --wait` | Wait until every job of the commit has finished; with `--pr N`, every job of the newest commit of the pull request that has a job. See [Waiting for jobs](#waiting-for-jobs) |
| `xenobox runs [RUN]` | List recent workflow runs, or show every attempt of one run; `xenobox runs RUN --wait` waits until its jobs have finished |
| `xenobox logs [JOB]` | Show why a job failed, its log and where its time went; without a job, the last failed one that has not passed since |
| `xenobox usage` | Show jobs, minutes and cost by day; `--month 2026-11` shows one month, and `--by repo`, `--by workflow` or `--by job` splits that month; only organization owners and admins |
| `xenobox bill` | Show this month's bill, or an earlier one with `--month 2026-11`; `xenobox bill payments` lists card payments; only organization owners and admins |
| `xenobox status` | Show whether jobs can start; organization owners and admins also see this month's total |
| `xenobox storage list`, `xenobox storage delete` | List Sticky Disks and cache, or delete one item; only organization owners and admins can delete |
| `xenobox sandbox` | Keep one job open on a Mac and run commands in it |

`--month` takes this month or one of the two before it. If `usage` or `bill` says that your role cannot do this, ask an organization owner or admin.

`xenobox <command> --help` lists the options. `--json` prints one JSON object; `sandbox ssh` does not support it.

Exit codes: 0 ok, 1 some workflow files could not be read or a job did not pass with `--wait`, 2 wrong usage or a problem on this computer, 3 the server or no time left to wait, 4 not signed in. `sandbox run` exits with the exit code of your command, or 255 if it did not run.

On a computer without a browser, `xenobox login --no-browser` prints a link to open somewhere else. If you approve on another computer, its browser ends on a page that does not load: copy that page's whole address, press Ctrl-C in the terminal, then run `xenobox login --callback "<url>"` with it.

## Waiting for jobs

After a push, wait for the jobs of your commit:

```sh
xenobox jobs --commit $(git rev-parse HEAD) --wait
```

`jobs --wait` needs `--commit` or `--pr`, and `runs --wait` needs a run. `--timeout` sets how many seconds to wait: 1800 by default, 21600 at most. With `--wait`, the exit code is:

- 0 when every job ended with `success`, `neutral` or `skipped`.
- 1 when a job ended in any other way, and only after every other job has finished too.
- 3 when time ran out, or the server could not be reached or refused the request. When time ran out, the error code in `--json` is `wait_timeout`.

A commit, pull request or run without a job yet is waited for, not taken as finished. A job that was run again counts by its newest attempt. Only jobs that XenoBox knows about are counted: when a job starts after another one through `needs`, GitHub may create it a moment after the first one finished. Right after a push, use `--commit` instead of `--pr`: the newest commit of the pull request that has a job can still be the one before.

## Sandbox

A sandbox is a GitHub Actions job of your repository that stays open on a XenoBox Mac. Add `.github/workflows/xenobox-sandbox.yml` to the default branch, with your own setup steps in the middle:

```yaml
name: XenoBox Sandbox
on:
  workflow_dispatch:
    inputs:
      sandbox_id:
        type: string
        default: ""
permissions:
  contents: read
  id-token: write
jobs:
  sandbox:
    runs-on: xenobox-macos-latest
    steps:
      - uses: actions/checkout@v4
      - uses: xenobox-dev/begin-sandbox@v1
        with:
          sandbox_id: ${{ inputs.sandbox_id }}
      - run: npm ci
      - uses: xenobox-dev/run-sandbox@v1
        if: always()
```

```sh
id=$(xenobox sandbox start)
xenobox sandbox run "$id" -- npm test
xenobox sandbox ssh "$id"
xenobox sandbox stop "$id"
```

`run` first makes the files in the sandbox match your clone. Files that look like secrets, such as `.env` and signing keys, are not sent. The sandbox is billed like any other job until you stop it, or until it has been idle for 30 minutes (`--idle-minutes` changes this).

## Upgrading from 0.2

0.3.0 works with GitHub Actions jobs only. The commands that ran work on a Mac directly, such as `build`, `test`, `run`, `exec` and `screenshot`, are gone. So are `setup` and the MCP server (`mcp`).

- To build and test, run `xenobox init` and let your GitHub Actions workflow do it.
- To run commands on a Mac before you push, use `xenobox sandbox`.
- To see why a job failed, use `xenobox logs` instead of `why`.

If your coding agent has an MCP setting that runs `@xenoci/box mcp`, remove it. Use a GitHub Actions workflow or `xenobox sandbox` instead.

## Pricing

You pay after use for Mac time, and for Sticky Disk storage above the free amount. Prices are at [docs.xenobox.dev/reference/pricing](https://docs.xenobox.dev/reference/pricing). An organization owner or admin manages billing at [xenobox.dev/usage](https://xenobox.dev/usage).

## Help

Docs are at [docs.xenobox.dev](https://docs.xenobox.dev). Report bugs in [Issues](https://github.com/xenobox-dev/box-cli/issues) or write to [support@xenobox.dev](mailto:support@xenobox.dev). For security problems, see [SECURITY.md](SECURITY.md).

This repository holds the `@xenoci/box` npm package and its release workflows. The CLI source is not published here.

By using XenoBox you agree to the [Terms](https://xenobox.dev/terms) and [Privacy Policy](https://xenobox.dev/privacy). XenoBox is made by IDEALAB. The files in this repository are MIT licensed.

---

Apple, Mac, macOS and Xcode are trademarks of Apple Inc., registered in the U.S. and other countries and regions. XenoBox is an independent service and is not affiliated with, sponsored or endorsed by Apple Inc.
