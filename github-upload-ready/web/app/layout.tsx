import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "后乐文艺部任务板",
  description: "Koraku Art Mission Board"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
