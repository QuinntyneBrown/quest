import { createServer } from "node:https";
import { BlockList, isIPv4 } from "node:net";
import { readFileSync, watchFile } from "node:fs";
import { join } from "node:path";
import { staticSite } from "../../frontend/tools/verify/static-site.mjs";

const root = join(process.env.LOCALAPPDATA, "QuestLocal");
const [, , address, prefix] = process.argv;
const wifi = address !== undefined;
const peers = new BlockList();
if (wifi) {
  if (
    !isIPv4(address) ||
    !Number.isInteger(Number(prefix)) ||
    Number(prefix) < 8
  )
    throw new Error("Expected Wi-Fi IPv4 address and prefix");
  peers.addSubnet(address, Number(prefix));
}
const authority = wifi ? address + ":8443" : "quest.local";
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
  wifi
    ? {
        key: readFileSync(join(root, "wifi.key")),
        cert: readFileSync(join(root, "wifi.pem")),
      }
    : {
        pfx: readFileSync(join(root, "quest.pfx")),
        passphrase: readFileSync(join(root, "password"), "utf8").trim(),
      },
  (req, res) => {
    if (wifi && !peers.check(req.socket.remoteAddress))
      return res.writeHead(403).end();
    if (req.headers.host !== authority) return res.writeHead(421).end();
    res.setHeader("X-Quest-Version", active.version);
    active.serve(req, res);
  },
).listen(wifi ? 8443 : 443, address ?? "127.0.0.4", () => {
  console.log("Serving https://" + authority);
});
