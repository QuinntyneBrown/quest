import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const before = process.argv[2] === "pre-commit";
if (git("branch", "--show-current") !== "main") process.exit(0);
const base = before ? "HEAD" : "HEAD^";
if (spawnSync("git", ["rev-parse", "--verify", base]).status !== 0)
  process.exit(0);
const changes = git(
  "diff",
  ...(before ? ["--cached"] : []),
  base,
  ...(before ? [] : ["HEAD"]),
  "--name-only",
  "--diff-filter=AM",
  "--",
  "docs/issues/[0-9][0-9][0-9]-*.md",
);
const done = /^\*\*Status:\*\*\s+(Completed|Done|Closed)(?:\s|$)/m;
function completed(path) {
  if (!done.test(git("show", (before ? ":" : "HEAD:") + path))) return false;
  return (
    !git("ls-tree", base, "--", path) ||
    !done.test(git("show", base + ":" + path))
  );
}
if (!changes || !changes.split("\n").some(completed)) process.exit(0);

if (before) {
  const initial = !git("ls-tree", "HEAD", "--", "VERSION");
  const version = git("show", initial ? ":VERSION" : "HEAD:VERSION");
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error("Expected major.minor.patch in VERSION");
  const next = initial
    ? version
    : version.replace(/\d+$/, (patch) => String(Number(patch) + 1));
  if (![version, next].includes(readFileSync("VERSION", "utf8").trim()))
    throw new Error("Unexpected VERSION edit");
  writeFileSync("VERSION", next + "\n");
  git("add", "VERSION");
} else {
  execFileSync(process.execPath, ["tools/local/deploy.mjs"], {
    stdio: "inherit",
  });
}
