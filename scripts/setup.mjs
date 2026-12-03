import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
try {
  writeFileSync(
    ".env.local",
    readFileSync(".env.example", "utf8").replace(
      "PLAYER_SESSION_SECRET=",
      "PLAYER_SESSION_SECRET=" + randomBytes(32).toString("hex"),
    ),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Đã tạo .env.local. Nhập AI_API_KEY nếu dùng AI.");
} catch (e) {
  if (e.code !== "EEXIST") throw e;
  console.log("Đã có .env.local. Giữ cấu hình hiện tại.");
}
