"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Database,
  Heart,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PropertyMap } from "@/components/map/property-map";
import { complexes, properties, publicTransactions } from "@/data/estate-data";
import type { DealType, Property, PropertyType } from "@/types/estate";
import type { MapMode } from "@/types/map";
import {
  INITIAL_MAP_VIEWPORT,
  createDistrictViewport,
  isCoordinateInBounds,
} from "@/lib/map-viewport";
import {
  dealTypeLabels,
  formatKoreanPrice,
  formatPropertyPrice,
  priceContextLabel,
  propertyTypeLabels,
} from "@/lib/estate-format";

const dealFilters: Array<DealType | "all"> = ["all", "sale", "jeonse", "monthly"];
const propertyTypes = Object.keys(propertyTypeLabels) as PropertyType[];
const districts = ["서초구", "성동구", "마포구", "강남구"];
const scoreOptions = [
  { label: "전체 점수", value: 0 },
  { label: "거주 80+", value: 80 },
  { label: "거주 85+", value: 85 },
  { label: "거주 90+", value: 90 },
];
const priceOptions = [
  { label: "전체 시세", value: 0 },
  { label: "10억 이하", value: 100000 },
  { label: "20억 이하", value: 200000 },
  { label: "30억 이하", value: 300000 },
];

type PublicDataMode = "checking" | "live" | "sample" | "error";

type PublicTransactionApiResponse = {
  mode: "live" | "sample" | "error";
  source: string;
  items?: unknown[];
  fallbackItems?: unknown[];
};

function getComparablePrice(property: Property) {
  if (property.dealType === "monthly") return property.deposit ?? 0;
  return property.salePrice ?? property.deposit ?? 0;
}

function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function getSourceClass(kind: Property["source"]["kind"]) {
  return `source-pill ${kind}`;
}

export function MapDashboard() {
  const router = useRouter();
  const [dealType, setDealType] = useState<DealType | "all">("all");
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<PropertyType[]>([]);
  const [district, setDistrict] = useState("all");
  const [maxPrice, setMaxPrice] = useState(0);
  const [minScore, setMinScore] = useState(0);
  const [mapViewport, setMapViewport] = useState(INITIAL_MAP_VIEWPORT);
  const [mapMode, setMapMode] = useState<MapMode>("listings");
  const [boundsEnabled, setBoundsEnabled] = useState(true);
  const [showTransactions, setShowTransactions] = useState(true);
  const [selectedId, setSelectedId] = useState(properties[0]?.id ?? "");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [publicDataMode, setPublicDataMode] =
    useState<PublicDataMode>("checking");
  const [publicDataCount, setPublicDataCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function checkPublicData() {
      try {
        const response = await fetch(
          "/api/public/transactions?lawdCd=11110&dealYmd=202604&type=apt-sale",
        );
        const payload = (await response.json()) as PublicTransactionApiResponse;
        if (ignore) return;

        setPublicDataMode(payload.mode);
        setPublicDataCount(
          payload.items?.length ?? payload.fallbackItems?.length ?? 0,
        );
      } catch {
        if (!ignore) setPublicDataMode("error");
      }
    }

    checkPublicData();

    return () => {
      ignore = true;
    };
  }, []);

  const visibleProperties = useMemo(() => {
    return properties.filter((property) => {
      const dealMatches = dealType === "all" || property.dealType === dealType;
      const typeMatches =
        selectedPropertyTypes.length === 0 ||
        selectedPropertyTypes.includes(property.propertyType);
      const districtMatches = district === "all" || property.district === district;
      const priceMatches =
        maxPrice === 0 || getComparablePrice(property) <= maxPrice;
      const scoreMatches = property.score.residence >= minScore;
      const boundsMatches =
        !boundsEnabled || isCoordinateInBounds(property, mapViewport.bounds);

      return (
        dealMatches &&
        typeMatches &&
        districtMatches &&
        priceMatches &&
        scoreMatches &&
        boundsMatches
      );
    });
  }, [
    boundsEnabled,
    dealType,
    selectedPropertyTypes,
    district,
    maxPrice,
    minScore,
    mapViewport.bounds,
  ]);

  const selectedProperty =
    visibleProperties.find((property) => property.id === selectedId) ??
    visibleProperties[0] ??
    properties[0];

  const selectedComplex = complexes.find(
    (complex) => complex.id === selectedProperty?.complexId,
  );

  const selectedTransactions = publicTransactions.filter(
    (transaction) => transaction.complexId === selectedProperty?.complexId,
  );

  const compareProperties = properties.filter((property) =>
    compareIds.includes(property.id),
  );

  const activeChips = [
    dealType !== "all" ? dealTypeLabels[dealType] : null,
    district !== "all" ? district : null,
    ...selectedPropertyTypes.map((type) => propertyTypeLabels[type]),
    maxPrice ? priceOptions.find((option) => option.value === maxPrice)?.label : null,
    minScore ? scoreOptions.find((option) => option.value === minScore)?.label : null,
  ].filter((chip): chip is string => Boolean(chip));

  const resetFilters = () => {
    setDealType("all");
    setDistrict("all");
    setMapViewport(INITIAL_MAP_VIEWPORT);
    setSelectedPropertyTypes([]);
    setMaxPrice(0);
    setMinScore(0);
  };

  const changeDistrict = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    setMapViewport(createDistrictViewport(nextDistrict));
  };

  const selectProperty = (id: string) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  return (
    <main className="map-page">
      <section className="search-bar" aria-label="시세 검색">
        <div className="search-cluster">
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="지역, 지하철, 단지 검색"
              placeholder="지역, 지하철, 단지를 검색하세요"
            />
          </label>
          <div className="search-suggestions" aria-label="빠른 검색">
            {districts.slice(0, 3).map((item) => (
              <button key={item} onClick={() => changeDistrict(item)} type="button">
                {item}
              </button>
            ))}
            {complexes.slice(0, 2).map((complex) => (
              <button
                key={complex.id}
                onClick={() => {
                  const firstProperty = properties.find(
                    (property) => property.complexId === complex.id,
                  );
                  if (firstProperty) selectProperty(firstProperty.id);
                }}
                type="button"
              >
                {complex.name}
              </button>
            ))}
          </div>
        </div>
        <div className="segmented" aria-label="거래 유형">
          {dealFilters.map((filter) => (
            <button
              className={filter === dealType ? "segment active" : "segment"}
              key={filter}
              onClick={() => setDealType(filter)}
              type="button"
            >
              {filter === "all" ? "전체" : dealTypeLabels[filter]}
            </button>
          ))}
        </div>
      </section>

      <section className="map-workspace">
        <aside className="listing-panel" aria-label="시세 목록">
          <div className="panel-header">
            <div className="panel-title-row">
              <div>
                <p className="eyebrow">PUBLIC PRICE MAP</p>
                <h1>실존 단지와 주택의 실거래 기반 시세를 봅니다</h1>
              </div>
              <span className={getSourceClass(publicDataMode === "live" ? "public" : "sample")}>
                <Database size={13} aria-hidden="true" />
                {publicDataMode === "checking"
                  ? "데이터 확인"
                  : publicDataMode === "live"
                    ? "공공 API"
                    : "샘플 데이터"}
              </span>
            </div>
            <div className="panel-meta-grid">
              <span>
                <strong>{visibleProperties.length}</strong>
                시세
              </span>
              <span>
                <strong>{complexes.length}</strong>
                단지
              </span>
              <span>
                <strong>{publicDataCount || publicTransactions.length}</strong>
                실거래
              </span>
            </div>
          </div>

          <div className="filter-row expanded">
            <select
              className="filter-select"
              aria-label="지역"
              value={district}
              onChange={(event) => changeDistrict(event.target.value)}
            >
              <option value="all">전체 지역</option>
              {districts.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="filter-select"
              aria-label="가격"
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
            >
              {priceOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              className="filter-select"
              aria-label="거주 점수"
              value={minScore}
              onChange={(event) => setMinScore(Number(event.target.value))}
            >
              {scoreOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="type-chip-grid" aria-label="주택 유형 필터">
            {propertyTypes.map((type) => {
              const active = selectedPropertyTypes.includes(type);
              return (
                <button
                  className={active ? "type-chip active" : "type-chip"}
                  key={type}
                  onClick={() =>
                    setSelectedPropertyTypes((current) =>
                      current.includes(type)
                        ? current.filter((item) => item !== type)
                        : [...current, type],
                    )
                  }
                  type="button"
                >
                  {active && <Check size={13} aria-hidden="true" />}
                  {propertyTypeLabels[type]}
                </button>
              );
            })}
          </div>

          <div className="active-filter-row">
            {activeChips.length > 0 ? (
              activeChips.map((chip) => (
                <span className="active-filter-chip" key={chip}>
                  {chip}
                </span>
              ))
            ) : (
              <span className="muted-note">필터를 조합하면 지도와 시세 목록이 함께 좁혀집니다.</span>
            )}
            <button className="text-button" onClick={resetFilters} type="button">
              <RotateCcw size={13} aria-hidden="true" />
              초기화
            </button>
          </div>

          <div className="listing-stack">
            {visibleProperties.map((property) => (
              <article
                className={
                  property.id === selectedProperty.id
                    ? "listing-card selected"
                    : "listing-card"
                }
                key={property.id}
              >
                <button
                  className="listing-card-main"
                  onClick={() => selectProperty(property.id)}
                  type="button"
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
                      <span className={`badge ${property.dealType}`}>
                        {dealTypeLabels[property.dealType]}
                      </span>
                      <span className="badge">
                        {propertyTypeLabels[property.propertyType]}
                      </span>
                      <span className="badge">
                        {priceContextLabel(property.score.priceContext)}
                      </span>
                    </span>
                    <span className="listing-title">{property.title}</span>
                    <span className="listing-subtitle">{property.subtitle}</span>
                    <span className="price">{formatPropertyPrice(property)}</span>
                    <span className="facts">
                      <span>{property.exclusiveArea}㎡</span>
                      <span>
                        {property.floor}/{property.totalFloors}층
                      </span>
                      <span>거주 {property.score.residence}</span>
                    </span>
                  </span>
                </button>
                <div className="listing-actions">
                  <span className={getSourceClass(property.source.kind)}>
                    {property.source.label}
                  </span>
                  <button
                    className={savedIds.includes(property.id) ? "icon-action active" : "icon-action"}
                    onClick={() => setSavedIds((current) => toggleId(current, property.id))}
                    type="button"
                  >
                    <Heart size={14} aria-hidden="true" />
                    관심
                  </button>
                  <button
                    className={
                      compareIds.includes(property.id) ? "icon-action active" : "icon-action"
                    }
                    onClick={() =>
                      setCompareIds((current) => {
                        if (current.includes(property.id)) {
                          return current.filter((id) => id !== property.id);
                        }
                        return current.length >= 4 ? current : [...current, property.id];
                      })
                    }
                    type="button"
                  >
                    <BarChart3 size={14} aria-hidden="true" />
                    시세 비교
                  </button>
                </div>
              </article>
            ))}
          </div>
        </aside>

        <section className="map-stage" aria-label="지도 미리보기">
          <PropertyMap
            properties={visibleProperties}
            complexes={complexes}
            transactions={publicTransactions}
            selectedPropertyId={selectedProperty.id}
            viewport={mapViewport}
            mode={mapMode}
            boundsEnabled={boundsEnabled}
            showTransactions={showTransactions}
            onModeChange={setMapMode}
            onBoundsEnabledChange={setBoundsEnabled}
            onShowTransactionsChange={setShowTransactions}
            onSelectProperty={selectProperty}
            onOpenComplex={(complexId) => router.push(`/complexes/${complexId}`)}
            onViewportChange={setMapViewport}
          />

          {selectedProperty && drawerOpen && (
            <aside className="listing-drawer" aria-label="선택 시세 요약">
              <button
                aria-label="선택 시세 닫기"
                className="drawer-close"
                onClick={() => setDrawerOpen(false)}
                type="button"
              >
                <X size={16} aria-hidden="true" />
              </button>
              <div className="drawer-photo">
                <Image
                  alt={`${selectedProperty.title} 사진`}
                  fill
                  sizes="320px"
                  src={selectedProperty.imageUrl}
                />
              </div>
              <div className="badge-row">
                <span className={`badge ${selectedProperty.dealType}`}>
                  {dealTypeLabels[selectedProperty.dealType]}
                </span>
                <span className="badge">{selectedProperty.district}</span>
                <span className="badge">실거래 기반</span>
              </div>
              <h2>{selectedProperty.title}</h2>
              <p>{selectedProperty.subtitle}</p>
              <div className="drawer-price">{formatPropertyPrice(selectedProperty)}</div>
              <div className="mini-metric-grid">
                <span>
                  <strong>{selectedProperty.exclusiveArea}㎡</strong>
                  전용
                </span>
                <span>
                  <strong>{selectedProperty.score.residence}</strong>
                  거주점수
                </span>
                <span>
                  <strong>{selectedTransactions.length || "-"}</strong>
                  실거래
                </span>
              </div>
              {selectedComplex && (
                <div className="context-box">
                  <span>연결 단지</span>
                  <strong>{selectedComplex.name}</strong>
                  <p>
                    최근 중위가 {formatKoreanPrice(selectedComplex.recentMedianPrice)} ·
                    역 도보 {selectedComplex.transitMinutes}분
                  </p>
                </div>
              )}
              <div className="drawer-actions">
                <Link className="primary-button" href={`/properties/${selectedProperty.id}`}>
                  시세 상세
                </Link>
                <button
                  className="secondary-button"
                  onClick={() => setSavedIds((current) => toggleId(current, selectedProperty.id))}
                  type="button"
                >
                  <Heart size={15} aria-hidden="true" />
                  {savedIds.includes(selectedProperty.id) ? "관심됨" : "관심"}
                </button>
                <button
                  className="secondary-button"
                  onClick={() =>
                    setCompareIds((current) => {
                      if (current.includes(selectedProperty.id)) {
                        return current.filter((id) => id !== selectedProperty.id);
                      }
                      return current.length >= 4
                        ? current
                        : [...current, selectedProperty.id];
                    })
                  }
                  type="button"
                >
                  <BarChart3 size={15} aria-hidden="true" />
                  비교
                </button>
              </div>
            </aside>
          )}

          {compareProperties.length > 0 && (
            <aside className="compare-tray" aria-label="비교함">
              <div className="compare-header">
                <strong>시세 비교 {compareProperties.length}/4</strong>
                <button onClick={() => setCompareIds([])} type="button">
                  비우기
                </button>
              </div>
              <div className="compare-list">
                {compareProperties.map((property) => (
                  <button
                    key={property.id}
                    onClick={() => selectProperty(property.id)}
                    type="button"
                  >
                    <span>{property.title}</span>
                    <strong>{formatPropertyPrice(property)}</strong>
                  </button>
                ))}
              </div>
            </aside>
          )}
        </section>
      </section>
    </main>
  );
}
