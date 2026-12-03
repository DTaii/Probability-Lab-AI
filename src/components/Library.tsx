"use client";
import { useEffect, useState } from "react";
import type { Game } from "@/lib/schema";
import { api, Alert, message, useAction } from "./common";
type Saved = { id: string; game: Game };
export function Library({ open }: { open: (g: Game) => void }) {
  const [items, setItems] = useState<Saved[]>([]),
    [error, setError] = useState("");
  const a = useAction();
  useEffect(() => {
    api<Saved[]>("templates")
      .then(setItems)
      .catch((e) => setError(message(e)));
  }, []);
  return (
    <details>
      <summary>Mẫu đã lưu ({items.length})</summary>
      <Alert text={error || a.error} />
      {!items.length && (
        <p>
          Ở bước tạo phòng, chọn “Lưu mẫu” để dùng lại các câu đã biên soạn.
        </p>
      )}
      {items.map((x) => (
        <div className="listrow" key={x.id}>
          <button onClick={() => open(x.game)}>
            {x.game.settings.title} · {x.game.questions.length} câu
          </button>
          <button
            onClick={() => {
              if (confirm("Xóa mẫu này khỏi thư viện?"))
                void a.run(async () => {
                  await api("forget", { id: x.id });
                  setItems(items.filter((t) => t.id !== x.id));
                });
            }}
          >
            Xóa
          </button>
        </div>
      ))}
    </details>
  );
}
