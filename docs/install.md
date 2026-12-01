# Install ParaSpace

Install [Node.js](https://nodejs.org/) if your package manager needs it.
Then install `para` globally.

```sh
npm i -g paraspace
para --version
```

Install `para` globally once. Inside a project, it runs the copy installed in
that project's `node_modules` or an enclosing workspace root. This uses the
version pinned by the project's lockfile. If the project has no local copy,
project-dependent commands warn and use the global installation. See [Add
ParaSpace to a project](./project-setup.md) to pin a version.

`para which` prints the path to the copy that would run without executing code
from the checkout. Use it to inspect a fresh clone before running other
commands. `para completions` always uses the invoked copy, so shell startup does
not trigger a handoff or warning.

## Install the host dependencies

ParaSpace needs Incus and Caddy on the host.

### macOS

Install Caddy, Colima, and Incus with [Homebrew](https://brew.sh/), then start
the Colima VM with the Incus runtime:

```sh
brew install caddy colima incus
colima start --runtime incus
```

Colima provides the Linux VM where Incus runs. See
[How it works](./how-it-works.md#macos-adds-a-vm).

### Linux

Install [Caddy](https://caddyserver.com/docs/install) and
[Incus](https://linuxcontainers.org/incus/docs/main/tutorial/first_steps/)
using the instructions for your distribution.

## Check the machine

```sh
para doctor
```

`para doctor` reports checks for the configuration, host, Incus, and project.
For each failed check, it prints the command to run or points to the document
that covers the fix. Run the printed fix, then run `para doctor` again until
every check passes. If the Incus daemon has not been initialized on Linux, the
report directs you to run:

```sh
incus admin init
```

See [Troubleshooting](./troubleshooting.md) when a check keeps failing.

Workspace URLs are served over HTTPS from Caddy's own local CA. Caddy usually
installs that CA's root itself the first time it issues a certificate, but
[Workspace URLs](./urls.md#trusting-the-certificate) covers the case where your
browser still distrusts them.

## Next

- [Use a ParaSpace project](./using-a-project.md) when the repository already
  contains `.paraspace/`.
- [Add ParaSpace to a project](./project-setup.md) when you are setting up your
  own repository.
