#!/usr/bin/env node
/**
 * Make sure the Reminisu submodule is checked out before a Quartz build.
 *
 * Reminisu is a private repository at https://github.com/SBeppiB/Reminisu and
 * lives at content/Reminisu. Cloudflare Workers Builds does not clone
 * submodules itself, so `npm run build` calls this script first.
 *
 * The token is read from the REMINISU_READ_TOKEN environment variable (a
 * fine-grained GitHub token with read-only access to SBeppiB/Reminisu). It is
 * passed to git through GIT_CONFIG_* environment variables so it never appears
 * in command-line arguments or build logs. When the submodule is already
 * checked out locally and no token is set, the script does nothing.
 */
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import path from "node:path"

const repoRoot = path.resolve(import.meta.dirname, "..")
const submodulePath = path.join(repoRoot, "content", "Reminisu")
const token = process.env.REMINISU_READ_TOKEN?.trim()

function git(args, options = {}) {
  return execFileSync("git", args, {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, ...options.env },
  })
}

function isCheckedOut() {
  return existsSync(path.join(submodulePath, ".git")) && existsSync(submodulePath)
}

if (isCheckedOut()) {
  console.log("Reminisu submodule already present; skipping fetch.")
  process.exit(0)
}

if (!token && !isCheckedOut()) {
  console.error(
    [
      "Reminisu is not checked out and REMINISU_READ_TOKEN is not set.",
      "",
      "Add a fine-grained GitHub token with read-only access to",
      "SBeppiB/Reminisu as a build secret named REMINISU_READ_TOKEN.",
      "Locally, run: git submodule update --init --recursive",
    ].join("\n"),
  )
  process.exit(1)
}

const env = {}

if (token) {
  // Rewrite any https://github.com/ URL so the private submodule can be
  // cloned with the read-only token. Config is supplied via the environment
  // and only lives for the lifetime of this git process.
  env.GIT_CONFIG_COUNT = "1"
  env.GIT_CONFIG_KEY_0 = `url.https://x-access-token:${token}@github.com/.insteadOf`
  env.GIT_CONFIG_VALUE_0 = "https://github.com/"
}

try {
  git(["submodule", "sync", "--recursive"], { env })
  git(["submodule", "update", "--init", "--recursive", "content/Reminisu"], { env })
} catch {
  console.error(
    "Failed to check out content/Reminisu. Verify that REMINISU_READ_TOKEN is valid " +
      "and has read access to SBeppiB/Reminisu.",
  )
  process.exit(1)
}
