# Prior art

This page compares ParaSpace with other ways to isolate development tasks.
Descriptions reflect each project's documentation at the time of writing; check
current documentation before choosing a tool.

## The general approaches

### A worktree per task

`git worktree` gives each task its own checkout while sharing one Git object
database. [par](https://github.com/coplane/par) adds a persistent tmux session
per task and a `.par.yaml` file for copying gitignored files into new worktrees.
It is unrelated to ParaSpace.

Worktrees suit tasks that only edit files. Each worktree still needs its own
`.env`, data, and service configuration to avoid port and database conflicts.
Processes run as your host user with access to that user's files and
credentials.

### Port offsets and compose overrides

Assigning different ports lets several application stacks run at once. Each task
needs its own configuration, and port separation alone does not isolate
processes or credentials.

### A devcontainer per branch

[Dev Containers](https://containers.dev/) define reproducible development
toolchains supported by many editors. Running several branches at once requires
additional setup; [this account][perevillega] describes the challenges.

### A VM per task

Lima, Multipass, Vagrant, and QEMU can provide a separate virtual machine for
each task. VMs offer stronger isolation than containers that share a host
kernel, with higher resource costs that limit how many can run on a laptop.

### Cloud development environments

[Coder](https://coder.com/) provides self-hosted, Terraform-defined workspaces.
[Gitpod](https://www.gitpod.io/) and [GitHub
Codespaces](https://github.com/features/codespaces) offer hosted workspaces.
These tools support centrally managed environments and remote access.

ParaSpace has no team control plane. Consider a cloud development environment
when you need organization-wide policy or access from devices that cannot run
workspaces locally. Account for hosting costs and remote connectivity.

### Agent sandbox services

[Daytona](https://www.daytona.io/), [E2B](https://e2b.dev/),
[Modal](https://modal.com/), [Northflank](https://northflank.com/), and
[Docker's `sbx`](https://www.docker.com/) provide environments for agents to run
code through an API or SDK. Consider this approach when your application runs
code on behalf of users.

## Tools that combine checkout and runtime isolation

These local tools provide separate files and runtimes for each task.

- **[Container Use](https://github.com/dagger/container-use)** (Dagger) calls
  itself "containerized environments for coding agents". A fresh container per
  agent on its own git branch, driven as an MCP server plus a CLI, with terminal
  attach into any environment. Agent-driven by design, and built on application
  containers rather than system containers.
- **[Sculptor](https://github.com/imbue-ai/sculptor)** (Imbue) gives you
  isolated worktrees with a Docker container backend, a workspace terminal,
  multi-agent management and diff/PR review. It is a desktop application; its own docs call it an experimental research
  preview.
- **[Agent of Empires](https://github.com/agent-of-empires/agent-of-empires)**
  runs parallel agents in git worktrees with per-agent Docker, Podman or Apple
  Container sandboxing, shared authentication volumes, project hooks, custom
  launchers, and TUI and web dashboards.
- **[Code on Incus](https://github.com/mensfeld/code-on-incus)** uses an Incus
  system container per agent with root, systemd, and Docker. Host credentials
  are available only if explicitly mounted. It mounts
  your project directory from the host rather than cloning inside, publishes
  services to `localhost:<port>` rather than routing hostnames, and is oriented
  around agent security (it ships active threat detection, which ParaSpace does
  not).
- **[Coasts](https://github.com/jsx-tool/coasts)** gives you worktree-aware
  local environments, each with an isolated runtime and its own Docker daemon,
  letting an existing Compose stack run unchanged. It normally shares the
  worktree filesystem from the host and expects the agent to run on the host, so
  it isolates the *application* runtime more than it isolates the agent.

Two published personal setups use related approaches:
**[sandbox-claude][perevillega]** (Incus system containers, per-container deploy
keys, and network egress filtering, which ParaSpace doesn't do) and **[Sandvault
+ Superset][mikemcquaid]** (an unprivileged macOS user account per agent, over
git worktrees, with an orchestrator on top).

## Where ParaSpace sits

✅ yes · ⚠️ partial, or with caveats · ❌ no · ❓ not documented

| | Isolation unit | Workspace files | Nests unprivileged | Interface | Per-workspace URL |
|---|---|---|---|---|---|
| par | none (host processes) | worktree | n/a (host Docker) | CLI + tmux | ❌ |
| Container Use | app container | branch per env | ❓ | MCP + CLI | ❌ |
| Sculptor | container backend | worktree | ❓ | desktop app | ⚠️ in-app |
| Agent of Empires | Docker / Podman / Apple Container | worktree | ❓ | TUI + web | ⚠️ in-app |
| Code on Incus | system container | host bind mount | ✅ | CLI | ⚠️ `localhost:<port>` |
| Coasts | runtime + own Docker daemon | host worktree | ❓ own daemon per env | CLI | ⚠️ per-env ports |
| **ParaSpace** | system container | clone inside | ✅ | native terminal | ✅ stable hostname |

"Nests unprivileged" means running a nested container daemon without mounting
the host's socket or making the workspace privileged, as described below.

### On nested containers

Tools commonly support nested containers in one of three ways:

1. **Mount the host's Docker socket.** Processes in the workspace can control
   the host daemon, including starting privileged containers that mount host
   filesystems.
2. **Run a daemon in a privileged container.** This enables nesting but removes
   many container isolation restrictions.
3. **Use a runtime designed for nesting.** Options include Sysbox, a VM, or an
   unprivileged system container such as the Incus containers ParaSpace uses.

`para up` sets `security.nesting=true` on an unprivileged container. The Docker
layer runs a separate daemon inside it without mounting the host socket. Root in
the workspace maps to an unprivileged host UID, and nested containers remain
within the workspace's user namespace even if started with `--privileged`.

Each workspace also has its own network namespace and bridge IP. Nested Docker
uses that network, so Compose services can use their usual ports without host
port remapping. Storage configuration can affect nested Docker performance; see
[Troubleshooting](./troubleshooting.md#everything-inside-the-workspace-is-slow).

## What's distinct

ParaSpace combines these features:

- local and terminal-first, with no bundled agent UI;
- a complete clone **inside** an unprivileged system container;
- no project or home-directory bind mount from the host;
- nested Docker and Compose work unchanged, without a host socket or
  `--privileged`;
- ordinary port numbers (3000 is 3000 in every workspace);
- automatic per-workspace hostname routing through Caddy;
- persistent, project-scoped shared credentials;
- provisioning, boot and new `para` verbs all owned by files in your repo;
- no prescribed git workflow.

ParaSpace provides workspaces while leaving agent management, review, and Git
workflow to your existing tools.

## When not to use ParaSpace

- **You need a browser to reach it.** ParaSpace deliberately has no web UI. If
  you're working from an iPad, use a cloud dev environment.
- **You need team governance.** No control plane, no roles, no audit log.
- **You want the agent workflow bundled.** Review UI, diff view and PR
  orchestration are what Sculptor and Agent of Empires ship; ParaSpace doesn't.
- **You need stronger isolation for untrusted code.** Unprivileged containers
  share a host kernel. Consider a VM or microVM sandbox.
- **You're not on Linux or macOS.** Incus needs a Linux kernel; macOS gets one
  via Colima.
- **Your machine has insufficient resources.** Each workspace runs a separate
  copy of your application services.

[perevillega]: https://perevillega.com/posts/2026-03-03-ai-sandbox-coding-agents/
[mikemcquaid]: https://mikemcquaid.com/sandboxed-agent-worktrees-my-coding-and-ai-setup-in-2026/
