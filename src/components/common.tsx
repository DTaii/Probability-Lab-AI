"use client";
import { useEffect, useState } from "react";
import { FlaskConical, Maximize2 } from "lucide-react";
export function Brand() {
  return (
    <div className="brand">
      <span>
        <FlaskConical size={21} />
      </span>
      Math Lab <b>AI</b>
    </div>
  );
}
export async function api<T>(op: string, data: object = {}): Promise<T> {
  const res = await fetch("/api/lab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...data }),
  });
  const v = await res.json();
  if (!res.ok) throw Error(v.error || "Mất kết nối.");
  return v;
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Không thể kết nối.";
export function useAction() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, run };
}
export function Alert({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="alert">
      {text}
    </p>
  ) : null;
}
export function Full() {
  return (
    <button
      className="secondary"
      onClick={() =>
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.querySelector("main")?.requestFullscreen?.()
      }
    >
      <Maximize2 size={16} /> Trình chiếu
    </button>
  );
}
export function useRoomSync(id: string, op: "room" | "student") {
  const [room, setRoom] = useState<
      | (import("@/lib/server/rooms").RoomView & {
          url?: string;
          signal?: string;
        })
      | null
    >(null),
    [error, setError] = useState("");
  const topic = room?.invite || room?.signal;
  useEffect(() => {
    let active = true,
      running = false;
    async function refresh() {
      if (running) return;
      running = true;
      try {
        const x = await api<NonNullable<typeof room>>(op, { id });
        if (active) {
          setRoom((old) =>
            old && old.id === x.id && old.revision > x.revision ? old : x,
          );
          setError("");
        }
      } catch (e) {
        if (active) setError(message(e));
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = setInterval(refresh, 1800);
    let cleanup = () => {};
    if (
      topic &&
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      void import("@supabase/supabase-js").then(({ createClient }) => {
        if (!active) return;
        const client = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          { auth: { persistSession: false } },
        );
        const ch = client
          .channel("lab:" + topic, { config: { private: true } })
          .on("broadcast", { event: "changed" }, refresh)
          .subscribe();
        cleanup = () => {
          void client.removeChannel(ch);
        };
      });
    }
    return () => {
      active = false;
      clearInterval(timer);
      cleanup();
    };
  }, [id, op, topic]);
  return { room, setRoom, error };
}
