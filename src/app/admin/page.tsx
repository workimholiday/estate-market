import Link from "next/link";
import { Plus } from "lucide-react";
import { properties } from "@/data/estate-data";
import {
  dealTypeLabels,
  formatPropertyPrice,
  propertyTypeLabels,
} from "@/lib/estate-format";

export default function AdminPage() {
  return (
    <main className="detail-shell">
      <div style={{ alignItems: "center", display: "flex", gap: 12, justifyContent: "space-between" }}>
        <div>
          <p className="eyebrow">DATA ADMIN</p>
          <h1 className="detail-title">시세 포인트와 공공데이터 보정 상태를 관리합니다</h1>
        </div>
        <Link className="primary-button" href="/admin/properties/new">
          <Plus size={16} aria-hidden="true" />
          시세 포인트 등록
        </Link>
      </div>

      <section className="admin-card" style={{ marginTop: 18, overflow: "hidden" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>시세 포인트</th>
              <th>유형</th>
              <th>가격</th>
              <th>지역</th>
              <th>상태</th>
              <th>출처</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            {properties.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <strong>등록된 정적 시세 포인트가 없습니다.</strong>
                  <p className="listing-subtitle">
                    지도 화면은 현재 viewport 기준으로 국토부 실거래 API를 호출해 시세
                    포인트를 생성합니다.
                  </p>
                </td>
              </tr>
            )}
            {properties.map((property) => (
              <tr key={property.id}>
                <td>
                  <strong>{property.title}</strong>
                  <p className="listing-subtitle">{property.address}</p>
                </td>
                <td>
                  {dealTypeLabels[property.dealType]} ·{" "}
                  {propertyTypeLabels[property.propertyType]}
                </td>
                <td>{formatPropertyPrice(property)}</td>
                <td>{property.district}</td>
                <td>
                  <span className="badge">{property.status}</span>
                </td>
                <td>
                  <span className={`source-pill ${property.source.kind}`}>
                    {property.source.label}
                  </span>
                </td>
                <td>
                  <Link className="secondary-button" href={`/properties/${property.id}`}>
                    보기
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
