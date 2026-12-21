// Verify the installed endpoint using only the public certificate sent to Android.
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { get } from "node:https";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const root = join(process.env.LOCALAPPDATA, "QuestLocal");
const read = (name) => readFileSync(join(root, name));
const { address } = JSON.parse(read("wifi.json"));
const { version } = JSON.parse(read("active.json"));
const url = "https://" + address + ":8443/";
const ca = new X509Certificate(read("Quest-WiFi.crt")).toString();
const deadline = Date.now() + 30000;
while (true) {
  try {
    const response = await new Promise((resolve, reject) => {
      const req = get(url + "routes/pyramid-30", { ca }, resolve);
      req.on("error", reject);
      req.setTimeout(5000, () => req.destroy(new Error("Wi-Fi host timed out")));
    });
    response.resume();
    if (
      response.statusCode !== 200 ||
      response.headers["x-quest-version"] !== version ||
      !response.headers["content-security-policy"]
    ) throw new Error("Expected the active Quest release over Wi-Fi");
    console.log("Quest v" + version + " at " + url);
    break;
  } catch (error) {
    // Allow the startup task to load the release before the first connection.
    if (error.code !== "ECONNREFUSED" || Date.now() >= deadline) throw error;
    await delay(500);
  }
}
