import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Settings } from "lucide-react";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Estate Market",
  description: "실거래 기반 부동산 시세 지도",
};

const liquidGlassRuntimeCss = `
.liquid-material,
.top-nav,
.search-bar,
.listing-panel,
.map-toolbar span,
.map-tool,
.map-zoom-panel,
.map-pan-panel,
.map-attribution,
.map-loading,
.map-context-panel,
.map-floating-panel,
.listing-drawer,
.compare-tray,
.leaflet-complex-marker,
.leaflet-cluster-marker,
.cluster-pin,
.complex-pin,
.naver-complex-content {
  backdrop-filter: blur(42px) saturate(190%) contrast(1.06) brightness(1.04);
}

.panel-header,
.filter-heading,
.filter-row,
.type-chip-grid,
.active-filter-row,
.market-summary-card,
.listing-card,
.market-price-token,
.data-state-banner,
.list-limit-note,
.mini-metric-grid span,
.context-box,
.drawer-transaction-list,
.drawer-transaction-row,
.detail-card,
.admin-card,
.empty-card,
.content-section,
.metric,
.transaction-row,
.upload-shell,
.compare-list button {
  backdrop-filter: none;
}

.listing-card,
.market-price-token {
  border-radius: 8px;
}

.map-stage {
  background:
    linear-gradient(90deg, rgba(44, 62, 80, 0.04) 1px, transparent 1px),
    linear-gradient(0deg, rgba(44, 62, 80, 0.04) 1px, transparent 1px),
    #e8efe9;
}

.leaflet-tile,
.leaflet-container,
.real-map-canvas,
.leaflet-map-canvas,
.gm-style {
  filter: none !important;
  image-rendering: auto;
}

.leaflet-container,
.real-map-canvas,
.leaflet-map-canvas {
  background: #e8efe9 !important;
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .top-nav,
  .search-bar,
  .listing-panel,
  .map-toolbar span,
  .map-tool,
  .map-zoom-panel,
  .map-pan-panel,
  .map-context-panel,
  .listing-drawer,
  .compare-tray {
    backdrop-filter: none;
  }
}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <style dangerouslySetInnerHTML={{ __html: liquidGlassRuntimeCss }} />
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
