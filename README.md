# ParaSpace

[![npm version](https://img.shields.io/npm/v/paraspace.svg)](https://www.npmjs.com/package/paraspace)
[![test](https://github.com/paraspace-dev/paraspace/actions/workflows/test.yml/badge.svg)](https://github.com/paraspace-dev/paraspace/actions/workflows/test.yml)
[![lint](https://github.com/paraspace-dev/paraspace/actions/workflows/lint.yml/badge.svg)](https://github.com/paraspace-dev/paraspace/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/npm/l/paraspace.svg)](./LICENSE)

`para` runs isolated copies of your project side by side on your machine. Each
workspace is an unprivileged [Incus] system container with its own clone,
services, and `https://<name>.<domain>` URL. You and your coding agents can work
on separate tasks without sharing a checkout, database, or ports.

## Documentation

📖 **[Documentation](https://paraspace.dev/docs/)**

- [Install ParaSpace](./docs/install.md)
- [Why ParaSpace](./docs/why.md) · [Prior art](./docs/prior-art.md)
- [Use a ParaSpace project](./docs/using-a-project.md)
- [How it works](./docs/how-it-works.md) ·
  [Running coding agents](./docs/agents.md)
- [Project setup](./docs/project-setup.md) · [Cookbook](./docs/cookbook.md)
- [Commands](./docs/commands.md) · [The env file](./docs/env.md) ·
  [Hooks](./docs/hooks.md) · [Layers](./docs/layers.md) ·
  [Publishing plugins](./docs/plugins.md) ·
  [The image contract](./docs/image.md) ·
  [Contract versioning](./docs/versioning.md)
- [Troubleshooting](./docs/troubleshooting.md)

## Contributing

PRs are welcome! Please follow the [house style](./CLAUDE.md#house-style).

`bin/lint` and `test/run` run in CI. The e2e tier is not run in CI, so run it
locally before merging anything touching `up`, routes or lifecycle. See
[`test/README.md`](./test/README.md).

Run the `site` script to preview the docs with `npm run site`, `pnpm run site`,
or `bun run site`. The `site:build` script builds the site and checks for dead links.

## License

[MIT](./LICENSE)

[Incus]: https://linuxcontainers.org/incus/
