# Commands

`para --help` shows all commands, even those provided by a custom layer.

Run project-dependent commands from the project directory or a subdirectory.

## Workspaces

| Command | What it does |
|---|---|
| `para up <name>` | create or update a workspace, then start it: launch, attach the shared volume, push the composed layer stack, run the hooks, publish the routes. Idempotent |
| `para down <name>...` | stop the container(s). Data is kept; `para up` resumes each |
| `para rm <name>...` | delete the workspace(s). The shared volume is untouched |
| `para ls [-a\|--all] [--names]` | list this project's workspaces; `--all` spans every project, `--names` prints bare names |
| `para sh <name> [--no-create] [--no-image-build] [-c <command>]` | a shell in the clone, or [one command in it](#running-one-command) |

`up`, `down`, and `rm` can be rerun. They warn and succeed when the workspace is
already in the requested state.

```
$ para ls
NAME                 STATE     IP               PROJECT        URL
fix-login            RUNNING   10.62.14.201     myapp          https://fix-login.paraspace.dev
dark-mode            STOPPED   10.62.14.202     myapp          https://dark-mode.paraspace.dev
```

### Opening a workspace

`para sh ws1` enters a running workspace immediately. From the project
directory it can also resume a stopped workspace or create one, building the
project image if needed. Use `--no-create` to require an existing workspace.
This also lets you inspect a running workspace after a setup hook fails.
Use `--no-image-build` to allow creation only from an existing image.

### Running one command

`para sh <name> -c '<command>'` runs one command in the clone and exits with its
status, so it composes with your host shell:

```sh
para sh ws1 -c 'make test' || echo "tests failed"
echo data | para sh ws1 -c 'cat > /tmp/in'
diff <(para sh ws1 -c 'cat package.json') package.json
```

The command is handed to bash as a single string, so pipes, redirects and `&&`
work as written. Quote the whole command to prevent your host shell from
interpreting them first. Two caveats:

- It's a **non-interactive login bash**, so `/etc/profile` and `~/.bash_profile`
  are read but the interactive rc your `skel/` installs is not, and `PATH`
  entries added there are missing. Ask for that shell explicitly if you need it,
  for example when a test script needs tools from your interactive shell.

  ```sh
  para sh ws1 -c 'zsh -ic "npm test"'
  ```
- A pty is allocated only when para's own stdin *and* stdout are terminals, so
  `-c 'vim …'` works from a terminal while `| tee`, `> file` and `$(…)` stay
  byte-clean. `PARA_NONINTERACTIVE=1` forces the no-pty path.

## Host

| Command | What it does |
|---|---|
| `para caddy <start\|stop\|status>` | the para Caddy that serves `*.$PARA_DOMAIN`. `para up` starts it for you; `stop` leaves workspaces running |
| `para doctor` | check this machine and print the resolved config (see [Troubleshooting](./troubleshooting.md)) |
| `para config <edit\|init\|path>` | open, seed, or locate the [user config](./env.md#user-config-vs-the-env-file) |

Open the user configuration with:

```sh
para config edit    # opens it in $VISUAL/$EDITOR, creating it first if needed
```

`para config init` creates the file without opening it (`--force` overwrites);
`para config path` prints its location. These are useful in scripts.

## Project

| Command | What it does |
|---|---|
| `para init` / `para add [<layer>...] [--list] [--new <name>]` | configure the project and rerun its layers' configure scripts. In a fresh directory with no arguments, scaffold `.paraspace/` with the env file, stack file, and a stubbed project layer at `.paraspace/layers/project/`. Given layer names, add them to the stack. `--list` prints the flat catalog of bundled layers, installed plugins' layers, and the project's own, marking layers already in the stack. `--new <name>` stubs `.paraspace/layers/<name>` and adds it. See [Layers](./layers.md) |
| `para image build [-i\|--from-current]` | build and publish the project's base image; `-i` layers onto the current one for fast iteration (see [The image contract](./image.md)) |
| `para image status` | when `$PARA_IMAGE_NAME` was built, and from what base |
| `para image rm` | delete `$PARA_IMAGE_NAME`. Running workspaces are clones and keep running |
| `para commands` | list the verbs this project's layers add, one per line |
| `para completions <bash\|zsh>` | print a completion script, always from the copy invoked ([the handoff exception](./install.md)) |
| `para which` | print the para that would run here, [the project's own install](./install.md) when it ships one, resolved without executing it |

```sh
source <(para completions bash)   # ~/.bashrc
source <(para completions zsh)    # ~/.zshrc
```

## Project commands

An executable in a layer's `commands/` directory becomes `para <verb>`. Put
commands of your own in `.paraspace/layers/project/commands/`. `para <verb>
[args…]` runs the command **on the host**, with your tty, with every `PARA_*`
exported, and with its arguments passed through untouched.

```sh
#!/usr/bin/env bash
# summary: open a workspace in the browser
set -euo pipefail
# shellcheck source=/dev/null
. "$PARA_HELPERS"
[ "$#" -eq 1 ] || die "usage: para web <workspace>"
url="https://$1.$PARA_DOMAIN"
[ "$PARA_HTTPS_PORT" = 443 ] || url="$url:$PARA_HTTPS_PORT"
xdg-open "$url"
```

Save that as `.paraspace/layers/project/commands/web`, make it executable, and
run `para web ws1`. Commands receive four host-specific variables.
**`PARA_BIN`** is the path to this `para`, so a command can call back without
relying on `$PATH`. **`PARA_PROJECT_DIR`** is the project directory.
**`PARA_LAYER_DIR`** is always the directory of the layer the command came from.
**`PARA_HELPERS`** is para's host-side helper library, with the same output and
interactivity functions hooks receive, plus
[`maybe_write_env`](./layers.md#configure-layers) for a host script that
proposes a project env setting.

Use [`para sh`](#running-one-command) to handle terminal input and output for a
command inside a workspace:

```sh
#!/usr/bin/env bash
# summary: run Claude Code in the workspace clone
exec "$PARA_BIN" sh "$1" -c "exec claude --name $1"
```

Command resolution follows these rules:

- **Engine verbs always win.** A layer can't redefine `para up`. `para doctor`
  warns about a command that's shadowed and therefore never runs.
- When two layers define the same verb, the later layer in the stack wins. The
  project layer sits last, so it can replace any verb a packaged layer added.
  `para --help` names the owning layer beside each verb.
- Discovered commands appear under `PROJECT COMMANDS` in `para --help`,
  with the file's `# summary:` line if present.
- They run with **your** privileges, on the host, like any other script in the
  repo. Read them before you run them.

Bundled layers ship a few commands as examples, not as engine features:

| Owner | Commands |
|---|---|
| `base/void` layer | `web` |
| `git` layer | `key` |
| `dotfiles` layer | `claude`, `run` |
