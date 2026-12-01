# Reminisu in the portfolio

Reminisu is an independent, private repository:
<https://github.com/SBeppiB/Reminisu>

The portfolio publishes it from a Git submodule:

```text
content/Reminisu  ->  https://github.com/SBeppiB/Reminisu.git  (branch: main)
```

The submodule always points at one exact Reminisu commit, so the portfolio
repository stays small and Reminisu keeps its own history.

## Required secrets

| Where                                  | Name                  | Value                                                                   |
| -------------------------------------- | --------------------- | ----------------------------------------------------------------------- |
| GitHub repository secret               | `REMINISU_READ_TOKEN` | Fine-grained token, read-only **Contents** access to `SBeppiB/Reminisu` |
| Cloudflare Workers Builds build secret | `REMINISU_READ_TOKEN` | The same token                                                          |

Create the token at <https://github.com/settings/personal-access-tokens/new>.
Never commit it to the repository.

- GitHub secret: repository **Settings → Secrets and variables → Actions**.
- Cloudflare secret: Worker **Settings → Build → Build variables and secrets**
  (mark it as a secret).

## How updates reach the website

1. You edit and push Reminisu as usual, in its own repository.
2. The `Sync Reminisu` workflow
   (`.github/workflows/sync-reminisu.yaml`) runs every 6 hours, on manual
   dispatch, or when a `reminisu-updated` repository dispatch is sent.
3. The workflow checks out the latest `main` of Reminisu and commits the new
   submodule pointer to `v5`.
4. That push triggers Cloudflare Workers Builds, which runs `npm run build`.
   The build calls `scripts/prepare-reminisu.mjs`, checks out the submodule
   with `REMINISU_READ_TOKEN`, then runs Quartz.
5. The new site version goes live.

You can trigger step 2 immediately from **Actions → Sync Reminisu → Run
workflow**.

During a Cloudflare build, `npm run build` must be the configured **Build
command** in the Worker's build settings. Workers Builds does not clone Git
submodules on its own.

## Local development

```sh
git clone --recurse-submodules https://github.com/SBeppiB/sbeppi-portfolio.git
# or, in an existing clone:
git submodule update --init --recursive
npm run build
```

If the submodule is already present, `scripts/prepare-reminisu.mjs` skips the
network fetch. Set `REMINISU_READ_TOKEN` in your shell only when the clone
needs the token.

## Publishing rules

- All Reminisu files stay in the Reminisu repository unchanged.
- Quartz publishes only assets that a page actually references
  (`publishAssets: "referenced"` in `quartz.config.yaml`). This keeps large
  source files such as PSD/KRA documents out of the site; Workers rejects
  static assets above 25 MiB per file.
- Reminisu content is never edited from the portfolio side.
