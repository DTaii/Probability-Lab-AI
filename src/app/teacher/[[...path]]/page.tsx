import { notFound } from "next/navigation";
import { Login } from "@/components/Login";
import { desktop, teacher } from "@/lib/server/auth";
import { demo } from "@/lib/server/store";
import { names } from "@/lib/simulation";
import { Teacher } from "@/components/Teacher";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  if (!(await teacher())) return <Login demo={demo()} />;
  const p = (await params).path || [];
  if (
    p.length &&
    (!["lesson", "lab", "games", "results", "rooms", "settings"].includes(
      p[0],
    ) ||
      p.length > 2 ||
      (p[1] &&
        !(
          (p[0] === "lab" &&
            (Object.hasOwn(names, p[1]) || p[1] === "parity")) ||
          (p[0] === "games" && p[1] === "create") ||
          (p[0] === "rooms" && /^[a-f\d-]{36}$/.test(p[1]))
        )))
  )
    notFound();
  return <Teacher desktop={desktop()} path={p} demo={demo()} />;
}
