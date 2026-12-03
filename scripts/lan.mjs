import os from "node:os";
import { spawn } from "node:child_process";

import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const addresses = Object.entries(os.networkInterfaces()).flatMap(
  ([name, list]) =>
    (list || [])
      .filter((x) => x.family === "IPv4" && !x.internal)
      .map((x) => ({ name, address: x.address })),
);
if (!addresses.length) throw Error("Chưa có kết nối mạng nội bộ.");
let i = 0;
if (addresses.length > 1) {
  addresses.forEach((x, j) => console.log(j + 1, x.name, x.address));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  i = Number(await rl.question("Chọn số của mạng Wi-Fi dùng trong lớp: ")) - 1;
  rl.close();
  if (!addresses[i]) throw Error("Lựa chọn không hợp lệ.");
}
const url = "http://" + addresses[i].address + ":3000",
  password =
    process.env.LAB_DEMO_PASSWORD || "";
console.log("Mở trên máy giáo viên và điện thoại cùng Wi-Fi:", url);
console.log("QR dùng địa chỉ này trong phiên LAN.");

const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "0.0.0.0"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      LAB_DESKTOP: "0",
      LAB_DEMO_PASSWORD: password,
      NEXT_PUBLIC_APP_URL: url,
    },
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
