import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import "./globals.css";

const rubik = Rubik({ subsets: ["latin", "hebrew"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "צעד",
  description: "צעד אחד קטן בכל פעם",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body className={rubik.className}>{children}</body>
    </html>
  );
}