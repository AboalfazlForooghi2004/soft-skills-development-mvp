import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "رویش | پلتفرم تمرین عملی و توسعه مهارت‌های نرم",
  description:
    "سطح فعلی خودت رو در مهارت‌های نرم بسنج، مسیر یادگیری تمرینی طی کن، تمرین عملی انجام بده و با بازتاب روزانه پیشرفتت رو ببین.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#146C54",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-[#FAF8F5] text-[#18221F] antialiased selection:bg-[#146C54]/15 selection:text-[#146C54]">
        {children}
      </body>
    </html>
  );
}
