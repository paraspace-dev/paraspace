# Use a ParaSpace project

From a repository with a `.paraspace/` directory, install the project
dependencies and open your first workspace.

```sh
npm install
para sh ws1
```

Projects often install their setup layers under `node_modules`. If every path
in `.paraspace/stack` is already in the checkout, you can skip the install.

On first launch, `para sh` builds the project image if needed. This can take
several minutes. It creates the workspace, runs the project's hooks, and opens
a shell in the clone. A later invocation opens the running workspace directly.
After changing image hooks, rebuild with `para image build`. See
[The image contract](./image.md).

The first clone may pause and print an SSH public key. Add it to your Git host
and continue. See [Shared authentication](./shared-auth.md).

## Open the application

```sh
para ls
```

Copy a workspace URL into your browser, or open it with the bundled base
layer's [project command](./commands.md#project-commands):

```sh
para web ws1
```

Run `para --help` to see which commands this project gives you.

## Create more workspaces

Each one gets its own clone, IP address, services, and URLs, so you can leave
`ws1` running while you work in another:

```sh
para sh another-feature
```

Use `para ls` to see everything you have running, and delete the ones you have
finished with:

```sh
para rm ws1
```

See [Commands](./commands.md) for the full reference.

## Next

[Running coding agents](./agents.md) covers working on several tasks at once.
[Workspace URLs](./urls.md) explains routing, custom domains, and certificate
trust.
