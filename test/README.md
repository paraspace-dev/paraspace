# para test suite

Run CLI and end-to-end tests through `test/run`:

```sh
test/run            # both tiers (e2e is skipped with a note if incus is absent)
test/run --cli      # CLI tier only. No incus, fast, runs in CI
test/run --e2e      # e2e tier only. Needs a reachable incus daemon
test/run route      # only tests whose description matches the regex "route"
test/run '^image build'      # …so anchors and alternation work too
```

Test descriptions are function names with `test_` removed and underscores
replaced by spaces. The runner filters them with a regular expression.

`npm test`, `npm run test:cli`, and `npm run test:e2e` run the corresponding
tiers.

> Run `test/run --e2e` on Linux before merging or marking a PR ready if it changes
> workspace startup, routing, lifecycle, or volumes. CI runs only the CLI tier.
> The e2e tier requires native Incus on Linux, including a Linux VM on macOS;
> it does not run directly on a Mac host. See
> [Known limitations](#known-limitations-of-the-e2e-sandbox).

## What each tier covers

**CLI tier** (`test/cli/`) needs no incus. Argument handling, `para --help`, and
`para init`/`para add` (pure filesystem). This is what runs on every push
([`.github/workflows/test.yml`](../.github/workflows/test.yml)), alongside the
ShellCheck gate ([`bin/lint`](../bin/lint)).

**e2e tier** (`test/e2e/`) runs `para` commands against a live Incus workspace
to check:

- the routing path (`para up` → the project's hooks → the boot readiness
  contract → Caddy TLS → the container's bridge IP → the app), asserted with a
  real HTTPS request that returns the boot hook's sentinel (`test_workspace`,
  `test_idempotency`). Note this is the *Docker-free* path: the fixture serves
  with busybox `httpd`, so this checks Incus, Caddy, hooks, and volumes without testing
  nested Docker or Compose;
- `para sh -c` running as the workspace user (`$PARA_USER`/`$PARA_UID`, pinned by
  the sandbox), byte-clean, exit-status-propagating;
- the `down` → `up` (resume) → `rm` lifecycle (`test_lifecycle`);
- the per-project shared volume, shared across a project's workspaces
  (`test_shared`).

## The fixture

`test/fixtures/hello/` serves a fixed HTTP response through busybox `httpd`.
`para image build` uses the fixture's
[image hook](fixtures/hello/.paraspace/layers/project/hooks/image-build) and
[env file](fixtures/hello/.paraspace/env) to build the `alpine-minimal` image.

The runner reuses an existing `alpine-minimal` image without checking for
changes. After editing the fixture's image hook, base/bootstrap settings, or
`cmd_image_build`, force a rebuild:

```sh
PARA_TEST_REBUILD=1 test/run --e2e
```

Without this flag, a run with a cached image does not test image building.
`--no-build` skips even the image existence check.

The fixture's [stack](fixtures/hello/.paraspace/stack) includes `e2e-mod` to
test hooks and commands across layers. Changes to either layer's image hook
require `PARA_TEST_REBUILD=1`.

## Isolation

Each run uses separate configuration and workspace names:

- throwaway `XDG_STATE_HOME`/`XDG_CONFIG_HOME`/… under a temp dir, with its own
  Caddyfile, pidfile and user config;
- a non-default Caddy port (`9443`), so its Caddy can't collide with a real one,
  and its own Caddy **admin** endpoint (`PARA_CADDY_ADMIN`, `:19443`) so a
  `caddy reload` from the run can never land on your real para Caddy;
- a throwaway `PARA_PROJECT_NAME`/volume, and fixed pre-tracked workspace names
  so teardown reclaims everything even if a test aborts;
- **the para identity and image keys inherited from your shell are unset**
  (`PARA_VOLUME`, `PARA_PROJECT_NAME`, `PARA_PROJECT_DIR`, `PARA_IMAGE_NAME`,
  `PARA_IMAGE_BASE`, `PARA_IMAGE_BOOTSTRAP`). Both halves matter: teardown
  deletes `PARA_VOLUME`, and an inherited `PARA_IMAGE_NAME` would make a
  `PARA_TEST_REBUILD=1` run publish the fixture payload over *your* image alias.

Teardown removes the run's workspaces, shared volume, Caddy process, and temporary
files, including after Ctrl-C. It keeps the `alpine-minimal` image cached.
Use `--keep` to retain the test environment for inspection and `--failfast` to
stop at the first failure.

## Known limitations of the e2e sandbox

The sandbox shares some host resources and has these coverage limits:

- **The Caddyfile is machine-wide.** para reads the workspace list from incus
  rather than from a registry of its own, so the run's Caddyfile also carries
  *your* workspaces' hostnames. Harmless, since they are served on the run's own
  port and admin endpoint, but don't write a test that asserts the Caddyfile contains
  nothing else.
- **Storage pools are shared with your real para, deliberately.** The sandbox
  does *not* pin `PARA_POOL`, so a run exercises the pool you actually use.
  That is safe because isolation here is by *name*: containers are
  `para-<run-unique>`, the volume is `para-home-paratest-$$`, teardown is guarded
  to those, and para has no pool-level destructive operation. `PARA_POOL` is
  inherited from your environment, unlike the identity and image keys the sandbox
  unsets.
- **`para up` requires outbound DNS**, because the fixture declares
  `PARA_READY_HOST` and its image build installs from the network. The tier isn't
  offline-capable.
- **The e2e tier is Linux / native-incus only.** It reads the incus bridge
  (`incusbr0`) directly, which assumes a native Linux incus. para also supports
  macOS (incus in a colima VM), but the e2e tier does not run there, so use the CLI
  tier on macOS.
- **Interactive `para sh` is not covered.** A pty path needs util-linux `su
  --pty`, and the Alpine fixture ships busybox. Exercise it by hand against a
  real project whose image ships util-linux, such as the bundled `base/void`
  layer's.

## Writing a test

Define a `test_*` bash function in `cli/` or `e2e/`. The
[harness](lib/harness.sh) discovers these functions and runs each in a subshell.
A zero return status passes; any other status fails. Name non-test helpers with
a different prefix, such as `_ls_state`.

The [assertion helpers](lib/assert.sh) return non-zero on failure. The harness
does not enable `set -e`, so use `|| return 1` after each assertion or command
whose failure must stop the test, unless it is the function's final command.

Follow these conventions:

- **Pick the right tier.** If it needs no incus (argument handling, `--help`,
  `init`, or a refusal that fires *before* any backend call, such as name
  validation and the contract-version and cross-project-ownership checks) it
  belongs in `cli/` so
  CI actually runs it. Anything that boots a workspace goes in `e2e/`.
- **Write order-independent tests.** The harness runs functions in
  `declare -F` (alphabetical-by-name) order. Tests must not depend on another
  test having run first. Read-only e2e tests
  share the primary workspace (`$PARA_WS`, brought up once by [`run`](run)) and
  must not disturb it; any test that mutates lifecycle state gets its own
  workspace (`$PARA_WS2`/`$PARA_WS3`, pre-tracked for teardown) and cleans up
  after itself.
- **Use the command helpers.** `para_do` suppresses output on success and
  prints it on failure. Use `assert_fails` for commands expected to fail.
- **Wait on async state with `eventually`, never a fixed `sleep`.** Boot, routing,
  and state transitions are asynchronous; `eventually <secs> <cmd…>` retries until
  the command succeeds or the timeout elapses. For the routing path specifically,
  use `assert_serves <ws>`, which already retries, where a bare `http_get <ws>`
  asks once and will flake if the request follows an `up` (which reloads Caddy).
  `http_get` is for when you need the body itself, after `assert_serves` has
  established the route is live; it curls through the run's Caddy hermetically
  (`--resolve`, para's internal CA).
- **Bind assertions to a specific workspace.** Assert on *this* workspace's `para
  ls` row (`awk '$1==n{print $3}'`), not "does RUNNING appear somewhere": in a
  shared registry another row can otherwise mask a bad state here.
- **Keep it ShellCheck-clean.** Test files are linted by `bin/lint` (discovered by
  their shebang) exactly like `bin/para`. Run `bin/lint` before you push.

## Layout

```
test/
  run                 entrypoint (tier selection, sandbox, discovery)
  lib/harness.sh      test_* autodiscovery + pass/fail reporting
  lib/assert.sh       assert_*, eventually(), http_get(), assert_serves()
  lib/sandbox.sh      XDG sandbox (dirs, Caddy port + admin endpoint), teardown
  lib/project.sh      throwaway projects, project commands, stub backends
  cli/                CLI-tier tests (no incus)
  e2e/                e2e-tier tests (incus)
  fixtures/hello/     the Alpine HTTP fixture + its image builder
```
