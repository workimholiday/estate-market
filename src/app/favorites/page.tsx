import Link from "next/link";
import Image from "next/image";
import { Bell, Heart } from "lucide-react";
import { complexes, properties } from "@/data/estate-data";
import { formatPropertyPrice } from "@/lib/estate-format";

export default function FavoritesPage() {
  const favoriteProperties = properties.slice(0, 2);
  const favoriteComplexes = complexes.slice(0, 2);

  return (
    <main className="detail-shell">
      <p className="eyebrow">WATCHLIST</p>
      <h1 className="detail-title">관심 시세와 단지를 한 곳에서 봅니다</h1>
      <section className="section-grid">
        <article className="content-section">
          <h2>관심 시세</h2>
          <div className="listing-stack" style={{ padding: 0 }}>
            {favoriteProperties.length === 0 && (
              <div className="empty-card" style={{ padding: 16 }}>
                <Heart size={20} aria-hidden="true" />
                <p className="listing-title">저장된 시세 포인트가 없습니다</p>
                <p className="listing-subtitle">
                  지도에서 실거래 기반 시세를 불러온 뒤 관심 항목으로 저장할 수 있습니다.
                </p>
              </div>
            )}
            {favoriteProperties.map((property) => (
              <Link className="listing-card" href={`/properties/${property.id}`} key={property.id}>
                <span className="listing-thumb">
                  <Image
                    alt={`${property.title} 사진`}
                    fill
                    sizes="112px"
                    src={property.imageUrl}
                  />
                </span>
                <span className="listing-body">
                  <span className="badge">
                    <Heart size={12} aria-hidden="true" />
                    저장됨
                  </span>
                  <span className="listing-title">{property.title}</span>
                  <span className="price">{formatPropertyPrice(property)}</span>
                </span>
              </Link>
            ))}
          </div>
        </article>
        <article className="content-section">
          <h2>관심 단지</h2>
          {favoriteComplexes.map((complex) => (
            <Link
              className="metric"
              href={`/complexes/${complex.id}`}
              key={complex.id}
              style={{ display: "block", marginBottom: 10 }}
            >
              <span>{complex.district}</span>
              <strong>{complex.name}</strong>
            </Link>
          ))}
        </article>
        <article className="content-section">
          <h2>저장 조건</h2>
          <div className="empty-card" style={{ padding: 16 }}>
            <Bell size={20} aria-hidden="true" />
            <p className="listing-title">서초구 · 매매 · 30억 이하</p>
            <p className="listing-subtitle">
              알림 기능은 다음 스프린트에서 실제 계정과 연결합니다.
            </p>
          </div>
        </article>
      </section>
    </main>
  );
}
