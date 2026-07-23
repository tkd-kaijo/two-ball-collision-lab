import type { Metadata } from "next";
import "./globals.css";

const basePath =
  process.env.GITHUB_PAGES === "true" ? "/two-ball-collision-lab" : "";

export const metadata: Metadata = {
  title: "2球の衝突｜静止系と重心系",
  description: "質量比と反発係数を変え、2球の一次元衝突を静止系と重心系で比較する物理シミュレーター。",
  icons: {
    icon: `${basePath}/favicon.svg`,
    shortcut: `${basePath}/favicon.svg`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
