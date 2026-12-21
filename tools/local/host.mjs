import { createServer } from "node:https";
import { readFileSync, watchFile } from "node:fs";
import { join } from "node:path";
import { staticSite } from "../../frontend/tools/verify/static-site.mjs";

const root = join(process.env.LOCALAPPDATA, "QuestLocal");
const pointer = join(root, "active.json");
let active;
function reload() {
  const { directory, version } = JSON.parse(readFileSync(pointer, "utf8"));
  const site = staticSite(join(root, directory), active?.files);
  active = { ...site, version };
}
reload();
watchFile(pointer, { interval: 1000 }, () => {
  try {
    reload();
  } catch (error) {
    console.error(error);
  }
});
createServer(
  {
    pfx: readFileSync(join(root, "quest.pfx")),
    passphrase: readFileSync(join(root, "password"), "utf8").trim(),
  },
  (req, res) => {
    if (req.headers.host !== "quest.local") return res.writeHead(421).end();
    res.setHeader("X-Quest-Version", active.version);
    active.serve(req, res);
  },
).listen(443, "127.0.0.4");
