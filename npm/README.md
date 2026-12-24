# @xenoci/box

The XenoBox CLI. `xenobox` moves the macOS jobs of your GitHub Actions workflows to XenoBox Macs, shows why a job failed, and shows what it cost.

```sh
npm install -g @xenoci/box
xenobox init
```

Run `xenobox init` in a clone of a repository that belongs to a GitHub organization. It signs you in with GitHub and changes the `macos-*` jobs in `.github/workflows` to:

```yaml
runs-on: xenobox-macos-latest
```

| Command | What it does |
|---|---|
| `xenobox login`, `logout`, `whoami` | Sign in with GitHub, sign out, show the current user and organization |
| `xenobox init`, `migrate` | Move the macOS jobs of a repository; `migrate --dry-run` only shows the changes |
| `xenobox jobs`, `runs`, `logs` | Recent jobs and workflow runs, why a job failed and where its time went; `jobs --commit SHA` and `jobs --pr N` show only the jobs of one commit or pull request |
| `xenobox jobs --commit SHA --wait`, `jobs --pr N --wait`, `runs RUN --wait` | Wait until the jobs of a commit, of the newest commit of a pull request that has a job, or of a run have finished; `--timeout` sets the seconds to wait (default 1800, at most 21600) |
| `xenobox usage`, `bill` | Usage and cost, and this month's bill; `--month 2026-11` shows an earlier month; only organization owners and admins |
| `xenobox status` | Whether jobs can start; organization owners and admins also see this month's total |
| `xenobox storage list`, `storage delete` | List Sticky Disks and cache, or delete one item; only organization owners and admins can delete |
| `xenobox sandbox` | Keep one job open on a Mac and run commands in it |

If `usage` or `bill` says that your role cannot do this, ask an organization owner or admin.

With `--wait`, the exit code is 0 when every job ended with `success`, `neutral` or `skipped`, 1 when a job ended in any other way, and 3 when time ran out, or the server could not be reached or refused the request. See [Waiting for jobs](https://github.com/xenobox-dev/box-cli#waiting-for-jobs) for the details.

Upgrading from 0.2: `build`, `test`, `mcp` and the other commands that ran work on a Mac directly are gone. Use a GitHub Actions workflow or `xenobox sandbox`. See [Upgrading from 0.2](https://github.com/xenobox-dev/box-cli#upgrading-from-02).

The package holds the binaries for Windows, Linux and macOS (x64 and arm64) with their SHA256SUMS. It has no install script and downloads nothing else. The package version is the CLI version.

- Docs: https://docs.xenobox.dev
- Setup for coding agents: https://docs.xenobox.dev/start.md
- Package source: https://github.com/xenobox-dev/box-cli
- Support: support@xenobox.dev

Apple, Mac and macOS are trademarks of Apple Inc., registered in the U.S. and other countries and regions. XenoBox is an independent service and is not affiliated with, sponsored or endorsed by Apple Inc.
