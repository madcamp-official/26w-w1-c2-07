import type { Metadata } from "next";
import { SiteFrame } from "@/components/SiteFrame";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "거위넷",
  description: "취향이 맞는 캠프 참가자를 3~6명 그룹으로 묶어주는 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  );
}
