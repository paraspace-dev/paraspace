# What is ParaSpace?

ParaSpace runs each task in a local, unprivileged system container with its own
clone, services, bridge IP, and `https://<name>.<domain>` URL.
[Incus](https://linuxcontainers.org/incus/) runs the containers, and
[Caddy](https://caddyserver.com/) routes requests from the host. Your
repository's `.paraspace/` directory defines workspace setup.

## Where to start

**I want to try it.**

- [Install ParaSpace](./install.md) to prepare your machine
- [Use a ParaSpace project](./using-a-project.md) on repos that already have
  `.paraspace/`
- [Running coding agents](./agents.md) in parallel
- [Why ParaSpace](./why.md) explains the approach
- [How it works](./how-it-works.md) explains the architecture

**I want to add ParaSpace to my repo.**

- [Add ParaSpace to a project](./project-setup.md) covers initial setup
- [Layers](./layers.md) explains reusable setup components
- [Cookbook](./cookbook.md) has recipes for common project requirements
- [Prior art](./prior-art.md) compares alternative approaches

**Something is broken.** [Troubleshooting](./troubleshooting.md) starts at
`para doctor` and explains what its checks mean.

## Reference

- [Commands](./commands.md) covers the CLI, project commands, and
  shell completion.
- [The env file](./env.md) lists every key `para` reads from a project's
  `.paraspace/env`.
- [Hooks](./hooks.md) defines the `provision`/`boot`/`image-build` contract and
  the environment `para` injects.
- [Hook points](./hook-points.md) explains how to define and call custom hooks,
  including hooks implemented by several layers.
- [Layers](./layers.md) covers layer directories, the stack file, `para add`,
  and customizing a packaged layer.
- [Publishing plugins](./plugins.md) is for authors who want to ship layers as
  a Node.js package (`paraspace-plugin-*`).
- [The image contract](./image.md) says what a base image must provide, and how
  `para image build` builds one.
- [Workspace URLs](./urls.md) covers dropping the `:8443`, using your own
  domain, and trusting the local CA.
- [Shared authentication](./shared-auth.md) is how you sign in once per project
  (the VCS key, `gh`, agent sessions, API tokens).
- [Contract versioning](./versioning.md) explains how the `para`↔project
  interface is versioned, and what breaks on a bump.
- [Internals](./internals.md) covers self-describing workspaces, the shared
  volume, machine-global names, and where state lives.
