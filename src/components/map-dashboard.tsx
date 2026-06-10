"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Check,
  Clock3,
  Database,
  Heart,
  ListFilter,
  LocateFixed,
  MapPin,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PropertyMap } from "@/components/map/property-map";
import { complexes } from "@/data/estate-data";
import type {
  DealType,
  Property,
  PropertyType,
  PublicTransaction,
} from "@/types/estate";
import type { MapMode, MapViewport } from "@/types/map";
import {
  INITIAL_MAP_VIEWPORT,
  createViewport,
  createDistrictViewport,
} from "@/lib/map-viewport";
import {
  PUBLIC_REGIONS,
  getRegionByLawdCd,
  getRegionByName,
  getRegionsAroundViewport,
  matchesRegionQuery,
  type PublicRegion,
} from "@/lib/public-data/regions";
import { buildMarketDataFromTransactions } from "@/lib/public-data/price-points";
import {
  dealTypeLabels,
  formatKoreanPrice,
  formatPropertyPrice,
  priceContextLabel,
  propertyTypeLabels,
} from "@/lib/estate-format";
import type {
  NormalizedPublicTransaction,
  PublicTransactionQuery,
} from "@/types/public-data";

const dealFilters: Array<DealType | "all"> = ["all", "sale", "jeonse", "monthly"];
const propertyTypes = Object.keys(propertyTypeLabels) as PropertyType[];
const districts = PUBLIC_REGIONS.map((region) => region.name);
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
const periodOptions = [
  { label: "최근 1개월", value: 1 },
  { label: "최근 3개월", value: 3 },
  { label: "최근 6개월", value: 6 },
  { label: "최근 1년", value: 12 },
];
const areaOptions = [
  { label: "전체 면적", value: "all" },
  { label: "소형 ~60㎡", value: "small" },
  { label: "중형 60~85㎡", value: "medium" },
  { label: "대형 85~135㎡", value: "large" },
  { label: "초대형 135㎡+", value: "extra" },
] as const;
const ageOptions = [
  { label: "전체 연식", value: "all" },
  { label: "신축 5년 이하", value: "new" },
  { label: "준신축 15년 이하", value: "mid" },
  { label: "구축 15년 초과", value: "old" },
] as const;
const sortOptions = [
  { label: "최근 거래순", value: "recent" },
  { label: "가격 높은순", value: "price-desc" },
  { label: "평당가 높은순", value: "price-per-area-desc" },
] as const;
const LIST_PAGE_SIZE = 80;
const TRANSACTION_FETCH_BATCH_SIZE = 8;
const PUBLIC_DATA_SEARCH_DEBOUNCE_MS = 250;
const PUBLIC_TRANSACTION_CLIENT_CACHE_LIMIT = 360;
const AUTO_REGION_PADDING_RATIO = 0.8;
const DISPLAY_REGION_PADDING_RATIO = 0.24;

type PublicDataMode = "idle" | "loading" | "live" | "empty" | "unconfigured" | "error";
type AreaFilter = (typeof areaOptions)[number]["value"];
type AgeFilter = (typeof ageOptions)[number]["value"];
type SortMode = (typeof sortOptions)[number]["value"];

type PublicTransactionApiResponse = {
  mode: PublicDataMode;
  source: string;
  message?: string;
  query: PublicTransactionQuery;
  items: NormalizedPublicTransaction[];
};

type LoadedPublicTransaction = NormalizedPublicTransaction & {
  queryType: PublicTransactionQuery["type"];
  region: PublicRegion;
};
type PublicTransactionRequestJob = {
  dealYmd: string;
  region: PublicRegion;
  type: PublicTransactionQuery["type"];
};

function getComparablePrice(property: Property) {
  if (property.dealType === "monthly") return property.deposit ?? 0;
  return property.salePrice ?? property.deposit ?? 0;
}

function getPricePerPyeong(property: Property) {
  const price = getComparablePrice(property);
  const pyeong = property.exclusiveArea / 3.3058;

  if (!price || !pyeong) return 0;
  return Math.round(price / pyeong);
}

function getDateWeight(value: string) {
  return Number(value.replace(/\D/g, "").slice(0, 8)) || 0;
}

function matchesAreaFilter(property: Property, areaBand: AreaFilter) {
  if (areaBand === "all") return true;
  if (areaBand === "small") return property.exclusiveArea < 60;
  if (areaBand === "medium") {
    return property.exclusiveArea >= 60 && property.exclusiveArea < 85;
  }
  if (areaBand === "large") {
    return property.exclusiveArea >= 85 && property.exclusiveArea < 135;
  }
  return property.exclusiveArea >= 135;
}

function matchesAgeFilter(property: Property, ageBand: AgeFilter) {
  if (ageBand === "all") return true;
  if (!property.builtYear) return false;

  const age = new Date().getFullYear() - property.builtYear;

  if (ageBand === "new") return age <= 5;
  if (ageBand === "mid") return age <= 15;
  return age > 15;
}

function getTransactionDisplayPrice(transaction: PublicTransaction) {
  if (transaction.dealType === "sale") return formatKoreanPrice(transaction.price);
  if (transaction.dealType === "jeonse") return formatKoreanPrice(transaction.deposit);

  const monthlyRent = transaction.monthlyRent
    ? `${transaction.monthlyRent.toLocaleString()}만`
    : "-";

  return `${formatKoreanPrice(transaction.deposit)} / ${monthlyRent}`;
}

function getMedian(values: number[]) {
  const sorted = values.filter((value) => value > 0).sort((left, right) => left - right);
  if (sorted.length === 0) return 0;

  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[middle - 1] + sorted[middle]) / 2)
    : sorted[middle];
}

function getBaseMarketTitle(property: Property) {
  return property.title.replace(/\s+\d+(?:\.\d+)?㎡\s+(시세|전세|월세)$/, "");
}

function formatAreaRange(properties: Property[]) {
  const areas = properties
    .map((property) => property.exclusiveArea)
    .filter((area) => area > 0);

  if (areas.length === 0) return "-";

  const minArea = Math.round(Math.min(...areas));
  const maxArea = Math.round(Math.max(...areas));

  return minArea === maxArea ? `${minArea}㎡` : `${minArea}~${maxArea}㎡`;
}

function getLatestProperty(properties: Property[]) {
  return [...properties].sort(
    (left, right) =>
      getDateWeight(right.source.updatedAt) - getDateWeight(left.source.updatedAt),
  )[0];
}

function buildDisplayPricePoints(properties: Property[]) {
  const grouped = new Map<string, Property[]>();

  for (const property of properties) {
    const key = `${property.dealType}-${property.complexId ?? getBaseMarketTitle(property)}`;
    const group = grouped.get(key) ?? [];
    group.push(property);
    grouped.set(key, group);
  }

  return [...grouped.entries()].map(([key, group]) => {
    const latest = getLatestProperty(group);
    const salePrices = group.map((property) => property.salePrice ?? 0);
    const deposits = group.map((property) => property.deposit ?? 0);
    const monthlyRents = group.map((property) => property.monthlyRent ?? 0);
    const averageLat =
      group.reduce((sum, property) => sum + property.lat, 0) / group.length;
    const averageLng =
      group.reduce((sum, property) => sum + property.lng, 0) / group.length;
    const title = getBaseMarketTitle(latest);
    const sourceLabel = group.some((property) => property.tags.includes("단지 좌표"))
      ? "국토부 실거래·단지 매칭"
      : "국토부 실거래·지역 집계";

    return {
      ...latest,
      id: `market-${key}`,
      title,
      subtitle: `${latest.district} · 실거래 ${group.length.toLocaleString()}건 · 전용 ${formatAreaRange(group)}`,
      salePrice: latest.dealType === "sale" ? getMedian(salePrices) : undefined,
      deposit: latest.dealType !== "sale" ? getMedian(deposits) : undefined,
      monthlyRent:
        latest.dealType === "monthly" ? getMedian(monthlyRents) : undefined,
      exclusiveArea: getMedian(group.map((property) => property.exclusiveArea)),
      floor: latest.floor,
      lat: averageLat,
      lng: averageLng,
      source: {
        ...latest.source,
        label: sourceLabel,
        updatedAt: latest.source.updatedAt,
      },
      tags: [
        latest.district,
        `실거래 ${group.length}건`,
        group.some((property) => property.tags.includes("지역 좌표"))
          ? "지역 좌표"
          : "단지 좌표",
      ],
      score: {
        ...latest.score,
        residence: Math.round(
          group.reduce((sum, property) => sum + property.score.residence, 0) /
            group.length,
        ),
      },
    } satisfies Property;
  });
}

function getMarketSummary(properties: Property[]) {
  const prices = properties
    .map((property) => getComparablePrice(property))
    .filter((price) => price > 0);
  const average = prices.length
    ? Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
    : 0;
  const pricePerArea = properties
    .map((property) => getPricePerPyeong(property))
    .filter((price) => price > 0);
  const averagePerPyeong = pricePerArea.length
    ? Math.round(
        pricePerArea.reduce((sum, price) => sum + price, 0) /
          pricePerArea.length,
      )
    : 0;

  return {
    average,
    averagePerPyeong,
    highest: prices.length ? Math.max(...prices) : 0,
    lowest: prices.length ? Math.min(...prices) : 0,
    saleCount: properties.filter((property) => property.dealType === "sale").length,
    rentCount: properties.filter((property) => property.dealType !== "sale").length,
  };
}

function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function getSourceClass(kind: Property["source"]["kind"]) {
  return `source-pill ${kind}`;
}

function getRecentDealYmds(monthCount = 6) {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  const months: string[] = [];

  for (let index = 0; index < monthCount; index += 1) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    months.push(`${year}${month}`);
    date.setMonth(date.getMonth() - 1);
  }

  return months;
}

function getTransactionTypes(dealType: DealType | "all"): PublicTransactionQuery["type"][] {
  if (dealType === "sale") return ["apt-sale"];
  if (dealType === "jeonse" || dealType === "monthly") return ["apt-rent"];
  return ["apt-sale", "apt-rent"];
}

function getAutoRegionMaxCount(zoom: number) {
  if (zoom <= 11) return 14;
  if (zoom <= 13) return 10;
  return 8;
}

function getAutoRegionMinCount(zoom: number) {
  if (zoom <= 13) return 6;
  return 4;
}

function getDisplayRegionMaxCount(zoom: number) {
  if (zoom <= 11) return 6;
  if (zoom <= 13) return 4;
  return 2;
}

function formatRegionListLabel(regions: PublicRegion[]) {
  if (regions.length === 0) return "조회 지역 없음";
  if (regions.length === 1) return regions[0].name;

  return `${regions[0].name} 외 ${(regions.length - 1).toLocaleString()}개 지역`;
}

function getLoadRegions({
  boundsEnabled,
  district,
  viewport,
}: {
  boundsEnabled: boolean;
  district: string;
  viewport: MapViewport;
}) {
  if (district !== "all") {
    const selectedRegion = getRegionByName(district);
    return selectedRegion ? [selectedRegion] : [];
  }

  if (boundsEnabled) {
    return getRegionsAroundViewport({
      bounds: viewport.bounds,
      center: viewport.center,
      maxCount: getAutoRegionMaxCount(viewport.zoom),
      minCount: getAutoRegionMinCount(viewport.zoom),
      paddingRatio: AUTO_REGION_PADDING_RATIO,
    });
  }

  return getRegionsAroundViewport({
    bounds: viewport.bounds,
    center: viewport.center,
    maxCount: 6,
    minCount: 4,
    paddingRatio: AUTO_REGION_PADDING_RATIO,
  });
}

function getDisplayRegions({
  district,
  viewport,
}: {
  district: string;
  viewport: MapViewport;
}) {
  if (district !== "all") {
    const selectedRegion = getRegionByName(district);
    return selectedRegion ? [selectedRegion] : [];
  }

  return getRegionsAroundViewport({
    bounds: viewport.bounds,
    center: viewport.center,
    maxCount: getDisplayRegionMaxCount(viewport.zoom),
    minCount: 1,
    paddingRatio: DISPLAY_REGION_PADDING_RATIO,
  });
}

function getRegionCodesKey(regions: PublicRegion[]) {
  return regions
    .map((region) => region.lawdCd)
    .sort()
    .join(",");
}

function getRegionsFromKey(regionCodesKey: string) {
  return regionCodesKey
    .split(",")
    .map((lawdCd) => getRegionByLawdCd(lawdCd))
    .filter((region): region is PublicRegion => Boolean(region));
}

function getPublicTransactionCacheKey({
  dealYmd,
  region,
  type,
}: PublicTransactionRequestJob) {
  return `${region.lawdCd}:${dealYmd}:${type}`;
}

function rememberPublicTransactionResponse(
  cache: Map<string, PublicTransactionApiResponse>,
  key: string,
  payload: PublicTransactionApiResponse,
) {
  if (payload.mode === "error") return;

  cache.set(key, payload);

  if (cache.size <= PUBLIC_TRANSACTION_CLIENT_CACHE_LIMIT) return;

  const oldestKey = cache.keys().next().value;
  if (oldestKey) cache.delete(oldestKey);
}

function getRegionNameKeys(region: PublicRegion) {
  return [region.name, region.shortName];
}

export function MapDashboard() {
  const router = useRouter();
  const [dealType, setDealType] = useState<DealType | "all">("all");
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<PropertyType[]>([]);
  const [district, setDistrict] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [maxPrice, setMaxPrice] = useState(0);
  const [minScore, setMinScore] = useState(0);
  const [areaBand, setAreaBand] = useState<AreaFilter>("all");
  const [ageBand, setAgeBand] = useState<AgeFilter>("all");
  const [periodMonths, setPeriodMonths] = useState(6);
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [mapViewport, setMapViewport] = useState(INITIAL_MAP_VIEWPORT);
  const [mapMode, setMapMode] = useState<MapMode>("listings");
  const [boundsEnabled, setBoundsEnabled] = useState(true);
  const [showTransactions, setShowTransactions] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [pricePoints, setPricePoints] = useState<Property[]>([]);
  const [loadedTransactions, setLoadedTransactions] = useState<
    ReturnType<typeof buildMarketDataFromTransactions>["publicTransactions"]
  >([]);
  const [selectedId, setSelectedId] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [listWindow, setListWindow] = useState({
    count: LIST_PAGE_SIZE,
    key: "",
  });
  const [publicDataMode, setPublicDataMode] = useState<PublicDataMode>("idle");
  const [publicDataCount, setPublicDataCount] = useState(0);
  const [publicDataMessage, setPublicDataMessage] = useState(
    "지도를 움직이면 현재 영역의 실거래를 조회합니다.",
  );
  const publicTransactionCacheRef = useRef(
    new Map<string, PublicTransactionApiResponse>(),
  );
  const viewportNorth = mapViewport.bounds.north;
  const viewportSouth = mapViewport.bounds.south;
  const viewportEast = mapViewport.bounds.east;
  const viewportWest = mapViewport.bounds.west;
  const viewportCenterLat = mapViewport.center.lat;
  const viewportCenterLng = mapViewport.center.lng;
  const queryRegionCodesKey = useMemo(
    () =>
      getRegionCodesKey(
        getLoadRegions({
          boundsEnabled,
          district,
          viewport: {
            center: {
              lat: viewportCenterLat,
              lng: viewportCenterLng,
            },
            zoom: mapViewport.zoom,
            bounds: {
              north: viewportNorth,
              south: viewportSouth,
              east: viewportEast,
              west: viewportWest,
            },
          },
        }),
      ),
    [
      boundsEnabled,
      district,
      mapViewport.zoom,
      viewportCenterLat,
      viewportCenterLng,
      viewportEast,
      viewportNorth,
      viewportSouth,
      viewportWest,
    ],
  );
  const queryRegions = useMemo(
    () => getRegionsFromKey(queryRegionCodesKey),
    [queryRegionCodesKey],
  );
  const displayRegionCodesKey = useMemo(
    () =>
      getRegionCodesKey(
        getDisplayRegions({
          district,
          viewport: {
            center: {
              lat: viewportCenterLat,
              lng: viewportCenterLng,
            },
            zoom: mapViewport.zoom,
            bounds: {
              north: viewportNorth,
              south: viewportSouth,
              east: viewportEast,
              west: viewportWest,
            },
          },
        }),
      ),
    [
      district,
      mapViewport.zoom,
      viewportCenterLat,
      viewportCenterLng,
      viewportEast,
      viewportNorth,
      viewportSouth,
      viewportWest,
    ],
  );
  const displayRegions = useMemo(
    () => getRegionsFromKey(displayRegionCodesKey),
    [displayRegionCodesKey],
  );
  const displayRegionNameSet = useMemo(() => {
    const regionNames = new Set<string>();

    for (const region of displayRegions) {
      getRegionNameKeys(region).forEach((name) => regionNames.add(name));
    }

    return regionNames;
  }, [displayRegions]);
  const dealYmds = useMemo(() => getRecentDealYmds(periodMonths), [periodMonths]);
  const dealYmdsKey = dealYmds.join(",");
  const transactionTypes = useMemo(() => getTransactionTypes(dealType), [dealType]);
  const transactionTypesKey = transactionTypes.join(",");

  const displayPricePoints = useMemo(
    () => buildDisplayPricePoints(pricePoints),
    [pricePoints],
  );

  useEffect(() => {
    const abortController = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      const regions = queryRegions;

      if (regions.length === 0) {
        setPricePoints([]);
        setLoadedTransactions([]);
        setPublicDataCount(0);
        setSelectedId("");
        setCompareIds([]);
        setPublicDataMode("empty");
        setPublicDataMessage("조회 가능한 행정구역이 없습니다.");
        return;
      }

      setPublicDataMode("loading");
      const regionQueryLabel = formatRegionListLabel(regions);
      setPublicDataMessage(
        `${regionQueryLabel} ${periodOptions.find((option) => option.value === periodMonths)?.label} 실거래를 불러오는 중입니다.`,
      );

      try {
        const requestJobs: PublicTransactionRequestJob[] = regions.flatMap((region) =>
            transactionTypes.flatMap((type) =>
              dealYmds.map((dealYmd) => ({ dealYmd, region, type })),
            ),
          );
        const responses: Array<{
          payload: PublicTransactionApiResponse;
          region: PublicRegion;
          type: PublicTransactionQuery["type"];
        }> = [];

        for (
          let startIndex = 0;
          startIndex < requestJobs.length;
          startIndex += TRANSACTION_FETCH_BATCH_SIZE
        ) {
          const batch = requestJobs.slice(
            startIndex,
            startIndex + TRANSACTION_FETCH_BATCH_SIZE,
          );
          const batchResponses = await Promise.all(
            batch.map(async ({ dealYmd, region, type }) => {
                const cacheKey = getPublicTransactionCacheKey({
                  dealYmd,
                  region,
                  type,
                });
                const cachedPayload =
                  publicTransactionCacheRef.current.get(cacheKey);

                if (cachedPayload) {
                  return { payload: cachedPayload, region, type };
                }

                const params = new URLSearchParams({
                  lawdCd: region.lawdCd,
                  dealYmd,
                  type,
                });
                let response: Response;

                try {
                  response = await fetch(`/api/public/transactions?${params}`, {
                    signal: abortController.signal,
                  });
                } catch {
                  if (abortController.signal.aborted) {
                    throw new Error("실거래 API 요청이 취소되었습니다.");
                  }

                  return {
                    payload: {
                      mode: "error",
                      source: "국토교통부 실거래가 OpenAPI",
                      message: "실거래 API 요청 실패",
                      query: { lawdCd: region.lawdCd, dealYmd, type },
                      items: [],
                    } satisfies PublicTransactionApiResponse,
                    region,
                    type,
                  };
                }

                const fallbackPayload: PublicTransactionApiResponse = {
                  mode: "error",
                  source: "국토교통부 실거래가 OpenAPI",
                  message: `실거래 API 요청 실패: ${response.status}`,
                  query: { lawdCd: region.lawdCd, dealYmd, type },
                  items: [],
                };
                const payload = response.ok
                  ? ((await response.json()) as PublicTransactionApiResponse)
                  : fallbackPayload;

                rememberPublicTransactionResponse(
                  publicTransactionCacheRef.current,
                  cacheKey,
                  payload,
                );

                return { payload, region, type };
              }),
          );

          responses.push(...batchResponses);
        }

        const loadedPublicTransactions: LoadedPublicTransaction[] =
          responses.flatMap(({ payload, region, type }) =>
            payload.items.map((item) => ({
              ...item,
              queryType: type,
              region,
            })),
          );
        const nextMarketData = buildMarketDataFromTransactions({
          transactions: loadedPublicTransactions,
          complexes,
        });
        const hasUnconfiguredResponse = responses.some(
          ({ payload }) => payload.mode === "unconfigured",
        );
        const hasErrorResponse = responses.some(
          ({ payload }) => payload.mode === "error",
        );

        setPricePoints(nextMarketData.pricePoints);
        setLoadedTransactions(nextMarketData.publicTransactions);
        setPublicDataCount(loadedPublicTransactions.length);
        setSelectedId("");
        setCompareIds([]);

        if (hasUnconfiguredResponse) {
          setPublicDataMode("unconfigured");
          setPublicDataMessage(
            "DATA_GO_KR_SERVICE_KEY 연결 후 지도 영역의 실거래를 조회합니다.",
          );
        } else if (loadedPublicTransactions.length === 0 && hasErrorResponse) {
          setPublicDataMode("error");
          setPublicDataMessage(
            "실거래 일부 요청이 실패했습니다. 매매/전월세 승인 상태를 다시 확인해주세요.",
          );
        } else if (loadedPublicTransactions.length === 0) {
          setPublicDataMode("empty");
          setPublicDataMessage("현재 지도 영역의 선택 기간 실거래가 없습니다.");
        } else {
          setPublicDataMode("live");
          setPublicDataMessage(
            hasErrorResponse
              ? `${regionQueryLabel} · 성공한 실거래 ${loadedPublicTransactions.length}건, 일부 요청 실패`
              : `${regionQueryLabel} · 선택 기간 실거래 ${loadedPublicTransactions.length}건`,
          );
        }
      } catch {
        if (abortController.signal.aborted) return;

        setPricePoints([]);
        setLoadedTransactions([]);
        setPublicDataCount(0);
        setSelectedId("");
        setPublicDataMode("error");
        setPublicDataMessage("실거래 데이터를 불러오지 못했습니다.");
      }
    }, PUBLIC_DATA_SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
      abortController.abort();
    };
  }, [
    dealYmds,
    dealYmdsKey,
    periodMonths,
    queryRegionCodesKey,
    queryRegions,
    reloadNonce,
    transactionTypes,
    transactionTypesKey,
  ]);

  const selectedDistrictRegion = useMemo(
    () => (district === "all" ? undefined : getRegionByName(district)),
    [district],
  );

  const visibleProperties = useMemo(() => {
    return displayPricePoints.filter((property) => {
      const dealMatches = dealType === "all" || property.dealType === dealType;
      const typeMatches =
        selectedPropertyTypes.length === 0 ||
        selectedPropertyTypes.includes(property.propertyType);
      const districtMatches =
        district === "all"
          ? displayRegionNameSet.has(property.district)
          : property.district === district ||
            property.district === selectedDistrictRegion?.name ||
            property.district === selectedDistrictRegion?.shortName;
      const priceMatches =
        maxPrice === 0 || getComparablePrice(property) <= maxPrice;
      const scoreMatches = property.score.residence >= minScore;
      const areaMatches = matchesAreaFilter(property, areaBand);
      const ageMatches = matchesAgeFilter(property, ageBand);

      return (
        dealMatches &&
        typeMatches &&
        districtMatches &&
        priceMatches &&
        scoreMatches &&
        areaMatches &&
        ageMatches
      );
    });
  }, [
    areaBand,
    ageBand,
    dealType,
    displayPricePoints,
    selectedPropertyTypes,
    district,
    displayRegionNameSet,
    selectedDistrictRegion,
    maxPrice,
    minScore,
  ]);

  const sortedVisibleProperties = useMemo(() => {
    return [...visibleProperties].sort((left, right) => {
      if (sortMode === "price-desc") {
        return getComparablePrice(right) - getComparablePrice(left);
      }

      if (sortMode === "price-per-area-desc") {
        return getPricePerPyeong(right) - getPricePerPyeong(left);
      }

      return getDateWeight(right.source.updatedAt) - getDateWeight(left.source.updatedAt);
    });
  }, [sortMode, visibleProperties]);
  const selectedPropertyTypeKey = selectedPropertyTypes.join(",");
  const listResetKey = [
    areaBand,
    ageBand,
    dealType,
    district,
    displayRegionCodesKey,
    maxPrice,
    minScore,
    periodMonths,
    pricePoints.length,
    selectedPropertyTypeKey,
    sortMode,
  ].join("|");
  const effectiveListVisibleCount =
    listWindow.key === listResetKey ? listWindow.count : LIST_PAGE_SIZE;
  const listedProperties = useMemo(
    () => sortedVisibleProperties.slice(0, effectiveListVisibleCount),
    [effectiveListVisibleCount, sortedVisibleProperties],
  );
  const hiddenListCount = Math.max(
    0,
    sortedVisibleProperties.length - listedProperties.length,
  );

  const selectedProperty =
    sortedVisibleProperties.find((property) => property.id === selectedId) ??
    sortedVisibleProperties[0];

  const selectedComplex = complexes.find(
    (complex) => complex.id === selectedProperty?.complexId,
  );

  const selectedTransactions = selectedProperty?.complexId
    ? loadedTransactions.filter(
        (transaction) =>
          transaction.complexId === selectedProperty.complexId &&
          transaction.dealType === selectedProperty.dealType,
      )
    : [];

  const transactionCountByComplexId = useMemo(() => {
    const counts = new Map<string, number>();

    for (const transaction of loadedTransactions) {
      counts.set(transaction.complexId, (counts.get(transaction.complexId) ?? 0) + 1);
    }

    return counts;
  }, [loadedTransactions]);

  const compareProperties = displayPricePoints.filter((property) =>
    compareIds.includes(property.id),
  );
  const marketSummary = getMarketSummary(visibleProperties);
  const regionLabel = formatRegionListLabel(displayRegions);
  const currentPeriodLabel =
    periodOptions.find((option) => option.value === periodMonths)?.label ?? "선택 기간";
  const searchSuggestions = useMemo(() => {
    const query = searchQuery.trim().replace(/\s+/g, "").toLowerCase();
    const districtItems = PUBLIC_REGIONS
      .filter((region) => matchesRegionQuery(region, query))
      .slice(0, query ? 8 : 5)
      .map((region) => ({
        id: `district-${region.lawdCd}`,
        label: region.name,
        meta: region.sidoName,
        type: "district" as const,
      }));
    const complexItems = complexes
      .filter((complex) => {
        const name = complex.name.replace(/\s+/g, "").toLowerCase();
        const region = complex.district.replace(/\s+/g, "").toLowerCase();
        return !query || name.includes(query) || region.includes(query);
      })
      .slice(0, query ? 4 : 2)
      .map((complex) => ({
        id: `complex-${complex.id}`,
        label: complex.name,
        meta: complex.district,
        type: "complex" as const,
        complexId: complex.id,
      }));

    return [...districtItems, ...complexItems].slice(0, query ? 10 : 8);
  }, [searchQuery]);

  const activeChips = [
    dealType !== "all" ? dealTypeLabels[dealType] : null,
    district !== "all" ? district : null,
    ...selectedPropertyTypes.map((type) => propertyTypeLabels[type]),
    maxPrice ? priceOptions.find((option) => option.value === maxPrice)?.label : null,
    minScore ? scoreOptions.find((option) => option.value === minScore)?.label : null,
    areaBand !== "all"
      ? areaOptions.find((option) => option.value === areaBand)?.label
      : null,
    ageBand !== "all"
      ? ageOptions.find((option) => option.value === ageBand)?.label
      : null,
  ].filter((chip): chip is string => Boolean(chip));

  const resetFilters = () => {
    setDealType("all");
    setDistrict("all");
    setMapViewport(INITIAL_MAP_VIEWPORT);
    setSelectedPropertyTypes([]);
    setMaxPrice(0);
    setMinScore(0);
    setAreaBand("all");
    setAgeBand("all");
    setPeriodMonths(6);
    setSortMode("recent");
    setSearchQuery("");
  };

  const changeDistrict = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    setMapViewport(createDistrictViewport(nextDistrict));
  };

  const selectProperty = (id: string) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const selectSearchSuggestion = (suggestion: (typeof searchSuggestions)[number]) => {
    if (suggestion.type === "district") {
      changeDistrict(suggestion.label);
      setSearchQuery(suggestion.label);
      return;
    }

    const complex = complexes.find((item) => item.id === suggestion.complexId);
    if (!complex) return;

    setDistrict(complex.district);
    setSearchQuery(complex.name);
    setMapViewport(
      createViewport({
        center: { lat: complex.lat, lng: complex.lng },
        zoom: 15,
      }),
    );
  };

  return (
    <main className="map-page">
      <section className="search-bar" aria-label="시세 검색">
        <div className="search-cluster">
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="지역, 지하철, 단지 검색"
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && searchSuggestions[0]) {
                  selectSearchSuggestion(searchSuggestions[0]);
                }
              }}
              placeholder="지역, 지하철, 단지를 검색하세요"
              value={searchQuery}
            />
          </label>
          <div className="search-suggestions" aria-label="빠른 검색">
            {searchSuggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                onClick={() => selectSearchSuggestion(suggestion)}
                type="button"
              >
                <span>{suggestion.label}</span>
                <small>{suggestion.meta}</small>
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
                {publicDataMode === "loading"
                  ? "불러오는 중"
                  : publicDataMode === "live"
                    ? "공공 API"
                    : publicDataMode === "unconfigured"
                      ? "키 필요"
                      : publicDataMode === "empty"
                        ? "거래 없음"
                        : publicDataMode === "error"
                          ? "로드 실패"
                          : "대기"}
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
                <strong>{publicDataCount}</strong>
                실거래
              </span>
            </div>
            <p className="muted-note" style={{ marginTop: 12 }}>
              {publicDataMessage}
            </p>
            <div className={`data-state-banner ${publicDataMode}`} aria-live="polite">
              <Database size={14} aria-hidden="true" />
              <span>
                {publicDataMode === "live"
                  ? "국토부 실거래 데이터가 지도 영역에 연결되었습니다."
                  : publicDataMode === "loading"
                    ? "지도 영역과 필터 기준으로 다시 조회하고 있습니다."
                    : publicDataMode === "unconfigured"
                      ? "공공데이터포털 인증키 연결 대기 상태입니다."
                      : publicDataMode === "empty"
                        ? "선택 조건에 맞는 실거래가 없습니다."
                        : publicDataMode === "error"
                          ? "데이터 요청이 실패했습니다."
                          : "지도 이동 후 조회 대기 중입니다."}
              </span>
            </div>
          </div>

          <div className="filter-heading">
            <span>
              <SlidersHorizontal size={14} aria-hidden="true" />
              필터
            </span>
            <select
              className="filter-select compact"
              aria-label="정렬"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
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
              aria-label="조회 기간"
              value={periodMonths}
              onChange={(event) => setPeriodMonths(Number(event.target.value))}
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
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
              aria-label="면적"
              value={areaBand}
              onChange={(event) => setAreaBand(event.target.value as AreaFilter)}
            >
              {areaOptions.map((option) => (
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
            <select
              className="filter-select"
              aria-label="연식"
              value={ageBand}
              onChange={(event) => setAgeBand(event.target.value as AgeFilter)}
            >
              {ageOptions.map((option) => (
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

          <div className="market-summary-card" aria-label="선택 영역 시세 요약">
            <div>
              <span>평균</span>
              <strong>{formatKoreanPrice(marketSummary.average)}</strong>
            </div>
            <div>
              <span>최고</span>
              <strong>{formatKoreanPrice(marketSummary.highest)}</strong>
            </div>
            <div>
              <span>최저</span>
              <strong>{formatKoreanPrice(marketSummary.lowest)}</strong>
            </div>
            <div>
              <span>평당</span>
              <strong>{formatKoreanPrice(marketSummary.averagePerPyeong)}</strong>
            </div>
            <div>
              <span>매매</span>
              <strong>{marketSummary.saleCount}</strong>
            </div>
            <div>
              <span>전월세</span>
              <strong>{marketSummary.rentCount}</strong>
            </div>
          </div>

          <div className="listing-stack">
            <div className="list-section-title">
              <span>
                <ListFilter size={14} aria-hidden="true" />
                실거래 시세
              </span>
              <strong>{sortedVisibleProperties.length.toLocaleString()}건</strong>
            </div>
            {hiddenListCount > 0 && (
              <p className="list-limit-note">
                목록은 먼저 {listedProperties.length.toLocaleString()}건만 렌더링합니다.
                지도를 확대하거나 필터를 좁히면 더 빨라집니다.
              </p>
            )}
            {sortedVisibleProperties.length === 0 && (
              <div className="empty-card" style={{ padding: 16 }}>
                <Database size={20} aria-hidden="true" />
                <p className="listing-title">표시할 시세 포인트가 없습니다</p>
                <p className="listing-subtitle">
                  지도를 이동하거나 공공데이터포털 인증키를 연결하면 현재 영역의 실거래를
                  불러옵니다.
                </p>
              </div>
            )}
            {listedProperties.map((property) => (
              <article
                className={
                  property.id === selectedProperty?.id
                    ? "listing-card selected"
                    : "listing-card"
                }
                key={property.id}
              >
                <button
                  className="market-card-main"
                  onClick={() => selectProperty(property.id)}
                  type="button"
                >
                  <span className={`market-price-token ${property.dealType}`}>
                    <small>{dealTypeLabels[property.dealType]}</small>
                    <strong>{formatPropertyPrice(property)}</strong>
                  </span>
                  <span className="listing-body">
                    <span className="market-title-row">
                      <span className="listing-title">{property.title}</span>
                      <span className="market-count">
                        실거래{" "}
                        {(
                          transactionCountByComplexId.get(property.complexId ?? "") ??
                          1
                        ).toLocaleString()}
                        건
                      </span>
                    </span>
                    <span className="listing-subtitle">{property.subtitle}</span>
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
                      <span
                        className={
                          property.tags.includes("지역 좌표")
                            ? "badge coordinate-estimated"
                            : "badge coordinate-precise"
                        }
                      >
                        {property.tags.includes("지역 좌표") ? "지역좌표" : "단지좌표"}
                      </span>
                    </span>
                    <span className="facts">
                      <span>{property.exclusiveArea}㎡</span>
                      <span>
                        {property.totalFloors
                          ? `${property.floor}/${property.totalFloors}층`
                          : `${property.floor}층`}
                      </span>
                      <span>평당 {formatKoreanPrice(getPricePerPyeong(property))}</span>
                      <span>{property.source.updatedAt}</span>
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
            {hiddenListCount > 0 && (
              <button
                className="load-more-button"
                onClick={() =>
                  setListWindow({
                    count: effectiveListVisibleCount + LIST_PAGE_SIZE,
                    key: listResetKey,
                  })
                }
                type="button"
              >
                {Math.min(
                  LIST_PAGE_SIZE,
                  hiddenListCount,
                ).toLocaleString()}건 더 보기
              </button>
            )}
          </div>
        </aside>

        <section className="map-stage" aria-label="지도 미리보기">
          <PropertyMap
            properties={sortedVisibleProperties}
            complexes={complexes}
            transactions={loadedTransactions}
            selectedPropertyId={selectedProperty?.id ?? ""}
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

          <div className="map-context-panel" aria-live="polite">
            <span>
              <MapPin size={14} aria-hidden="true" />
              {regionLabel}
            </span>
            <span>
              <Clock3 size={14} aria-hidden="true" />
              {currentPeriodLabel}
            </span>
            <button
              disabled={publicDataMode === "loading"}
              onClick={() => {
                publicTransactionCacheRef.current.clear();
                setReloadNonce((current) => current + 1);
              }}
              type="button"
            >
              <LocateFixed size={14} aria-hidden="true" />
              {publicDataMode === "loading" ? "조회 중" : "이 지역 재검색"}
            </button>
          </div>

          {selectedProperty && drawerOpen && (
            <aside
              className={`listing-drawer premium-drawer ${selectedProperty.dealType}`}
              aria-label="선택 시세 요약"
            >
              <button
                aria-label="선택 시세 닫기"
                className="drawer-close"
                onClick={() => setDrawerOpen(false)}
                type="button"
              >
                <X size={16} aria-hidden="true" />
              </button>
              <div className="drawer-hero">
                <Image
                  alt={`${selectedProperty.title} 사진`}
                  fill
                  priority
                  sizes="320px"
                  src={selectedProperty.imageUrl}
                />
                <div className="drawer-hero-content">
                  <div className="drawer-chip-row">
                    <span className={`drawer-chip ${selectedProperty.dealType}`}>
                      {dealTypeLabels[selectedProperty.dealType]}
                    </span>
                    <span className="drawer-chip">실거래 기반</span>
                  </div>
                  <h2>{selectedProperty.title}</h2>
                  <p>
                    <MapPin size={13} aria-hidden="true" />
                    {selectedProperty.address || selectedProperty.district}
                  </p>
                </div>
              </div>
              <section className="drawer-price-panel" aria-label="선택 매물 가격">
                <div>
                  <span className="drawer-kicker">{selectedProperty.source.label}</span>
                  <strong className="drawer-price">
                    {formatPropertyPrice(selectedProperty)}
                  </strong>
                  <p>{selectedProperty.subtitle}</p>
                </div>
                <span
                  className={
                    selectedProperty.tags.includes("지역 좌표")
                      ? "drawer-coordinate estimated"
                      : "drawer-coordinate precise"
                  }
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  {selectedProperty.tags.includes("지역 좌표")
                    ? "지역 추정 좌표"
                    : "단지 매칭 좌표"}
                </span>
              </section>
              <div className="drawer-insight-grid">
                <span className="drawer-insight">
                  <Ruler size={15} aria-hidden="true" />
                  <small>전용면적</small>
                  <strong>{selectedProperty.exclusiveArea}㎡</strong>
                </span>
                <span className="drawer-insight">
                  <TrendingUp size={15} aria-hidden="true" />
                  <small>거주 점수</small>
                  <strong>{selectedProperty.score.residence}</strong>
                </span>
                <span className="drawer-insight">
                  <Clock3 size={15} aria-hidden="true" />
                  <small>실거래 수</small>
                  <strong>{selectedTransactions.length || "-"}</strong>
                </span>
              </div>
              {selectedComplex && (
                <div className="drawer-complex-panel">
                  <div className="drawer-section-heading">
                    <span>
                      <Building2 size={14} aria-hidden="true" />
                      연결 단지
                    </span>
                    <strong>{selectedComplex.name}</strong>
                  </div>
                  <div className="drawer-complex-metrics">
                    <span>
                      <small>최근 중위가</small>
                      <strong>
                        {formatKoreanPrice(selectedComplex.recentMedianPrice)}
                      </strong>
                    </span>
                    <span>
                      <small>역 도보</small>
                      <strong>{selectedComplex.transitMinutes}분</strong>
                    </span>
                    <span>
                      <small>세대수</small>
                      <strong>{selectedComplex.householdCount.toLocaleString()}</strong>
                    </span>
                  </div>
                </div>
              )}
              {selectedTransactions.length > 0 && (
                <div className="drawer-transaction-list">
                  <div className="drawer-section-heading">
                    <span>
                      <Database size={14} aria-hidden="true" />
                      최근 실거래
                    </span>
                    <strong>{selectedTransactions.length.toLocaleString()}건</strong>
                  </div>
                  {selectedTransactions.slice(0, 5).map((transaction) => (
                    <div className="drawer-transaction-row" key={transaction.id}>
                      <span>{transaction.dealYearMonth}</span>
                      <span>{transaction.exclusiveArea}㎡ · {transaction.floor}층</span>
                      <strong>{getTransactionDisplayPrice(transaction)}</strong>
                    </div>
                  ))}
                </div>
              )}
              <div className="drawer-actions">
                <button
                  className={
                    savedIds.includes(selectedProperty.id)
                      ? "primary-button drawer-primary-action active"
                      : "primary-button drawer-primary-action"
                  }
                  onClick={() => setSavedIds((current) => toggleId(current, selectedProperty.id))}
                  type="button"
                >
                  <Heart size={15} aria-hidden="true" />
                  {savedIds.includes(selectedProperty.id) ? "관심 저장됨" : "관심 저장"}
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
