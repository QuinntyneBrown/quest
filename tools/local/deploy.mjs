import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";

const root = join(process.env.LOCALAPPDATA, "QuestLocal");
const pointer = join(root, "active.json");
const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const work = mkdtempSync(join(tmpdir(), "quest-build-"));
const frontend = join(work, "frontend");
const modules = join(frontend, "node_modules");
const directory = "release-" + randomUUID();
try {
  // Build the committed snapshot so unrelated working tree edits cannot ship.
  const archive = join(work, "source.tar");
  execFileSync("git", [
    "archive",
    "-o",
    archive,
    commit,
    "frontend",
    "VERSION",
  ]);
  // Git for Windows tar treats a drive prefix as a remote hostname.
  execFileSync("tar", ["-xf", "source.tar"], { cwd: work });
  const version = readFileSync(join(work, "VERSION"), "utf8").trim();
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Invalid VERSION");
  symlinkSync(resolve("frontend/node_modules"), modules, "junction");
  try {
    execFileSync("cmd.exe", ["/d", "/c", "npm run build"], {
      cwd: frontend,
      stdio: "inherit",
    });
  } finally {
    unlinkSync(modules);
  }
  const site = join(frontend, "dist/quest/browser");
  for (const file of ["index.html", "ngsw.json", "staticwebapp.config.json"]) {
    if (!existsSync(join(site, file))) throw new Error("Missing " + file);
  }
  cpSync(site, join(root, directory), { recursive: true });
  const previous =
    existsSync(pointer) && JSON.parse(readFileSync(pointer, "utf8")).directory;
  const pending = join(root, directory + ".json");
  writeFileSync(pending, JSON.stringify({ directory, version, commit }));
  if (
    execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() !==
    commit
  )
    throw new Error("A newer commit superseded this deployment");
  renameSync(pending, pointer);
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (
      entry.isDirectory() &&
      /^release-(initial|[a-f0-9-]{36})$/.test(entry.name) &&
      ![directory, previous].includes(entry.name)
    )
      rmSync(join(root, entry.name), { recursive: true });
  }
  console.log(
    "Published Quest v" + version + " at https://quest.local (" + commit + ")",
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
