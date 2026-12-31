import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "GAMEVERSE AI — متجر الألعاب واستوديو الذكاء الاصطناعي",
  description:
    "متجر ألعاب الكمبيوتر والجوال والتطبيقات مع استوديو ذكاء اصطناعي متكامل لإنشاء الألعاب والفيديوهات والأغاني والصور — واجهة عربية داكنة مخصّصة لشاشات أندرويد.",
  applicationName: "GAMEVERSE AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "GAMEVERSE AI", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-512.png", apple: "/icon-512.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05040a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Tajawal:wght@300;400;500;700;800&family=Chakra+Petch:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-ink text-cream antialiased">{children}</body>
    </html>
  );
}
