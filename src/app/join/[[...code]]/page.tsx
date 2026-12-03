import { Join } from "@/components/Student";
export default async function Page({
  params,
}: {
  params: Promise<{ code?: string[] }>;
}) {
  return <Join code={(await params).code?.[0] || ""} />;
}
