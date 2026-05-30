import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BarChart3, Database, Heart } from "lucide-react";
import { complexes, properties, publicTransactions } from "@/data/estate-data";
import { formatKoreanPrice, formatPropertyPrice } from "@/lib/estate-format";

type ComplexPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export function generateStaticParams() {
  return complexes.map((complex) => ({ id: complex.id }));
}

export default async function ComplexPage({ params }: ComplexPageProps) {
  const { id } = await params;
  const complex = complexes.find((item) => item.id === id) ?? complexes[0];
  const relatedProperties = properties.filter(
    (property) => property.complexId === complex.id,
  );
  const transactions = publicTransactions.filter(
    (transaction) => transaction.complexId === complex.id,
  );

  return (
    <main className="detail-shell">
      <Link className="secondary-button" href="/map">
        <ArrowLeft size={16} aria-hidden="true" />
        지도로 돌아가기
      </Link>

      <section className="detail-hero" style={{ marginTop: 18 }}>
        <div className="complex-hero">
          <Image
            alt={`${complex.name} 단지 사진`}
            fill
            priority
            sizes="(max-width: 920px) 100vw, 60vw"
            src={complex.imageUrl}
          />
        </div>
        <aside className="detail-card">
          <p className="eyebrow">COMPLEX INTELLIGENCE</p>
          <div className="badge-row">
            <span className={`source-pill ${complex.source.kind}`}>
              <Database size={13} aria-hidden="true" />
              {complex.source.label}
            </span>
          </div>
          <h1 className="detail-title">{complex.name}</h1>
          <p className="listing-subtitle">{complex.address}</p>
          <div className="detail-price">
            최근 중위가 {formatKoreanPrice(complex.recentMedianPrice)}
          </div>
          <div className="metric-grid">
            <div className="metric">
              <span>세대수</span>
              <strong>{complex.householdCount.toLocaleString()}세대</strong>
            </div>
            <div className="metric">
              <span>준공</span>
              <strong>{complex.builtYear}년</strong>
            </div>
            <div className="metric">
              <span>역 접근</span>
              <strong>도보 {complex.transitMinutes}분</strong>
            </div>
            <div className="metric">
              <span>거주 점수</span>
              <strong>{complex.residenceScore}/100</strong>
            </div>
          </div>
          <div className="facts" style={{ marginTop: 18 }}>
            {complex.unitSizes.map((size) => (
              <span className="badge" key={size}>
                {size}
              </span>
            ))}
          </div>
          <button className="primary-button" style={{ marginTop: 20 }} type="button">
            <Heart size={16} aria-hidden="true" />
            관심 단지 저장
          </button>
        </aside>
      </section>

      <section className="section-grid">
        <article className="content-section">
          <h2>실거래 추이</h2>
          <div className="chart-bars" aria-label="실거래 추이 샘플 차트">
            {[44, 56, 48, 72, 86, 78].map((height) => (
              <span key={height} style={{ height: `${height}%` }} />
            ))}
          </div>
          <p className="listing-subtitle" style={{ marginTop: 12 }}>
            최근 변동률 {complex.transactionChange}% 기준의 샘플 시각화입니다.
          </p>
          <div className="transaction-list" style={{ marginTop: 12 }}>
            {transactions.map((transaction) => (
              <div className="transaction-row" key={transaction.id}>
                <span>{transaction.dealYearMonth}</span>
                <strong>
                  {transaction.dealType === "jeonse"
                    ? formatKoreanPrice(transaction.deposit)
                    : formatKoreanPrice(transaction.price)}
                </strong>
                <span>{transaction.exclusiveArea}㎡</span>
              </div>
            ))}
          </div>
        </article>
        <article className="content-section">
          <h2>생활 인프라</h2>
          <div className="metric-grid">
            <div className="metric">
              <span>초등학교</span>
              <strong>도보 {complex.schoolMinutes}분</strong>
            </div>
            <div className="metric">
              <span>교통</span>
              <strong>도보 {complex.transitMinutes}분</strong>
            </div>
          </div>
        </article>
        <article className="content-section">
          <h2>가격 맥락</h2>
          <div className="metric">
            <span>거래량 기반 판단</span>
            <strong>관심 상승 권역</strong>
          </div>
          <p className="listing-subtitle" style={{ marginTop: 12 }}>
            향후 공공 실거래 데이터와 연결해 산출합니다.
          </p>
        </article>
      </section>

      <section className="content-section" style={{ marginTop: 16 }}>
        <h2>이 단지의 면적별 시세</h2>
        <div className="listing-stack" style={{ padding: 0 }}>
          {relatedProperties.map((property) => (
            <Link
              className="listing-card related-listing-card"
              href={`/properties/${property.id}`}
              key={property.id}
            >
              <span className="listing-thumb">
                <Image
                  alt={`${property.title} 사진`}
                  fill
                  sizes="112px"
                  src={property.imageUrl}
                />
              </span>
              <span className="listing-body">
                <span className="badge-row">
                  <span className={`badge ${property.dealType}`}>{property.district}</span>
                  <span className="badge">
                    <BarChart3 size={12} aria-hidden="true" />
                    거주 {property.score.residence}
                  </span>
                </span>
                <span className="listing-title">{property.title}</span>
                <span className="price">{formatPropertyPrice(property)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
