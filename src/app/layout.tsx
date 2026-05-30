import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Settings } from "lucide-react";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Estate Market",
  description: "실거래 기반 부동산 시세 지도",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <div className="app-shell">
          <header className="top-nav">
            <Link className="brand-mark" href="/map">
              <span className="brand-icon">
                <Building2 size={19} aria-hidden="true" />
              </span>
              Estate Market
            </Link>
            <nav className="nav-links" aria-label="주요 메뉴">
              <Link className="nav-link active" href="/map">
                지도
              </Link>
              <Link className="nav-link" href="/favorites">
                관심
              </Link>
              <Link className="nav-link" href="/admin">
                관리자
              </Link>
            </nav>
            <Link className="nav-action" href="/admin">
              <Settings size={16} aria-hidden="true" />
              운영
            </Link>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
