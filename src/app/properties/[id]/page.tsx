import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Database, Heart } from "lucide-react";
import { complexes, properties, publicTransactions } from "@/data/estate-data";
import {
  dealTypeLabels,
  formatKoreanPrice,
  formatPropertyPrice,
  priceContextLabel,
  propertyTypeLabels,
} from "@/lib/estate-format";

type PropertyPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export function generateStaticParams() {
  return properties.map((property) => ({ id: property.id }));
}

export default async function PropertyPage({ params }: PropertyPageProps) {
  const { id } = await params;
  const property = properties.find((item) => item.id === id);

  if (!property) {
    notFound();
  }

  const complex = complexes.find((item) => item.id === property.complexId);
  const transactions = publicTransactions.filter(
    (transaction) => transaction.complexId === property.complexId,
  );
  const latestTransaction = transactions[0];

  return (
    <main className="detail-shell">
      <Link className="secondary-button" href="/map">
        <ArrowLeft size={16} aria-hidden="true" />
        지도로 돌아가기
      </Link>

      <section className="detail-hero" style={{ marginTop: 18 }}>
        <div className="hero-photo">
          <Image
            alt={`${property.title} 사진`}
            fill
            priority
            sizes="(max-width: 920px) 100vw, 60vw"
            src={property.imageUrl}
          />
        </div>
        <aside className="detail-card">
          <div className="badge-row">
            <span className={`badge ${property.dealType}`}>
              {dealTypeLabels[property.dealType]}
            </span>
            <span className="badge">{propertyTypeLabels[property.propertyType]}</span>
            <span className="badge">{property.district}</span>
            <span className={`source-pill ${property.source.kind}`}>
              {property.source.label}
            </span>
          </div>
          <h1 className="detail-title">{property.title}</h1>
          <p className="listing-subtitle">{property.subtitle}</p>
          <div className="detail-price">{formatPropertyPrice(property)}</div>

          <div className="metric-grid">
            <div className="metric">
              <span>전용면적</span>
              <strong>{property.exclusiveArea}㎡</strong>
            </div>
            <div className="metric">
              <span>층수</span>
              <strong>
                {property.floor}/{property.totalFloors}층
              </strong>
            </div>
            <div className="metric">
              <span>관리비</span>
              <strong>{property.maintenanceFee}만 원</strong>
            </div>
            <div className="metric">
              <span>최근 갱신</span>
              <strong>{property.source.updatedAt}</strong>
            </div>
          </div>

          <div className="facts" style={{ marginTop: 18 }}>
            {property.tags.map((tag) => (
              <span className="badge" key={tag}>
                {tag}
              </span>
            ))}
          </div>

          <div style={{ display: "grid", gap: 8, marginTop: 20 }}>
            <button className="secondary-button" type="button">
              <Heart size={16} aria-hidden="true" />
              관심 시세 저장
            </button>
          </div>
        </aside>
      </section>

      <section className="section-grid">
        <article className="content-section">
          <h2>가격 맥락</h2>
          <div className="metric">
            <span>현재 판단</span>
            <strong>{priceContextLabel(property.score.priceContext)}</strong>
          </div>
          {latestTransaction && (
            <div className="metric" style={{ marginTop: 10 }}>
              <span>최근 실거래 기준</span>
              <strong>
                {latestTransaction.dealType === "jeonse"
                  ? formatKoreanPrice(latestTransaction.deposit)
                  : formatKoreanPrice(latestTransaction.price)}
              </strong>
            </div>
          )}
          <p className="listing-subtitle" style={{ marginTop: 12 }}>
            현재는 샘플 실거래 구조이며, 공공데이터포털 인증키가 연결되면 국토부
            실거래가 API 기준으로 갱신됩니다.
          </p>
        </article>
        <article className="content-section">
          <h2>거주 점수</h2>
          <div className="metric">
            <span>Residence Score</span>
            <strong>{property.score.residence}/100</strong>
          </div>
          <p className="listing-subtitle" style={{ marginTop: 12 }}>
            교통, 생활 편의, 단지 연식, 관리비를 기준으로 산출할 예정입니다.
          </p>
        </article>
        <article className="content-section">
          <h2>데이터 출처</h2>
          <p className="listing-title">{property.source.label}</p>
          <p className="listing-subtitle">
            현재 화면은 실거래·공동주택 데이터 구조에 맞춘 샘플입니다. 운영 시 법정동코드,
            단지 식별자, 면적, 계약년월을 기준으로 갱신합니다.
          </p>
        </article>
      </section>

      <section className="content-section" style={{ marginTop: 16 }}>
        <h2>실거래 참고 데이터</h2>
        <div className="data-provenance">
          <Database size={15} aria-hidden="true" />
          <span>국토교통부 실거래가 API 연동 준비 · 현재 샘플 {transactions.length}건</span>
        </div>
        <div className="transaction-list">
          {transactions.length > 0 ? (
            transactions.map((transaction) => (
              <div className="transaction-row" key={transaction.id}>
                <span>{transaction.dealYearMonth}</span>
                <strong>
                  {transaction.dealType === "jeonse"
                    ? formatKoreanPrice(transaction.deposit)
                    : formatKoreanPrice(transaction.price)}
                </strong>
                <span>
                  {transaction.exclusiveArea}㎡ · {transaction.floor}층
                </span>
              </div>
            ))
          ) : (
            <p className="listing-subtitle">
              연결된 단지 실거래 샘플이 없습니다. 실제 연동 시 법정동코드와 계약년월로
              조회합니다.
            </p>
          )}
        </div>
      </section>

      {complex && (
        <section className="content-section" style={{ marginTop: 16 }}>
          <h2>연결된 단지</h2>
          <p className="listing-title">{complex.name}</p>
          <p className="listing-subtitle">
            {complex.householdCount.toLocaleString()}세대 · {complex.builtYear}년 준공 ·
            역 도보 {complex.transitMinutes}분
          </p>
          <Link
            className="secondary-button"
            href={`/complexes/${complex.id}`}
            style={{ marginTop: 14 }}
          >
            단지 상세 보기
          </Link>
        </section>
      )}
    </main>
  );
}
