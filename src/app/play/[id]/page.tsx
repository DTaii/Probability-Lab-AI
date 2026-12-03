import { Play } from "@/components/Student";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Play id={(await params).id} />;
}
