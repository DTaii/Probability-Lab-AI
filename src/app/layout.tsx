import "./style.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Math Lab AI · Phòng thí nghiệm xác suất",
  description: "Không gian dạy học xác suất thực nghiệm cho lớp 6.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
