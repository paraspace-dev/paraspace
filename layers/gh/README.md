# gh

Targets the bundled `base/void` layer. It installs GitHub CLI during
`para image build` and stores its authentication under `$PARA_SHARED/gh`, linked
at `~/.config/gh`.

Set `PARA_GH_AUTH=1` in the project's .paraspace/env to let the layer upload the
`git` layer's shared SSH key before the first clone. Successful authorization
writes `$PARA_SHARED/gh/.key-authorized`, so later provision runs skip key
authorization. Delete that marker to retry.

```sh
para add git gh
para image build
para up feat-x
```

Without the `git` layer, provisioning does not call `git:before` to authorize
the key. The gh layer's `provision` hook still links `~/.config/gh` to the shared
volume, so one `gh` login applies to all of the project's workspaces.
