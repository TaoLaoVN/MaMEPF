/** Tái tạo kết quả offline của ca sprinkler trong backend/tests/vietnam_tools_fixtures.json.
 *  Chạy từ frontend/:  npx vite-node ../android-native/tools/regen-vietnam-tools-sprinkler.ts */
import { readFileSync, writeFileSync } from "node:fs";
import { sprinkler } from "../../frontend/src/engines/fire.ts";

const path = "../backend/tests/vietnam_tools_fixtures.json";
const cases = JSON.parse(readFileSync(path, "utf8")) as { endpoint: string; payload: Record<string, unknown>; offline: unknown }[];
for (const c of cases) if (c.endpoint === "/api/fire/sprinkler") c.offline = JSON.parse(JSON.stringify(sprinkler(c.payload)));
writeFileSync(path, JSON.stringify(cases, null, 2) + "\n", "utf8");
