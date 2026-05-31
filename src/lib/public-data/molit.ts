import { XMLParser } from "fast-xml-parser";
import type {
  NormalizedPublicTransaction,
  PublicTransactionQuery,
} from "@/types/public-data";

const RTMS_ENDPOINTS: Record<PublicTransactionQuery["type"], string[]> = {
  "apt-sale": [
    "https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade",
    "http://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade",
  ],
  "apt-rent": [
    "https://apis.data.go.kr/1613000/RTMSDataSvcAptRent/getRTMSDataSvcAptRent",
    "http://apis.data.go.kr/1613000/RTMSDataSvcAptRent/getRTMSDataSvcAptRent",
    "http://openapi.molit.go.kr:8081/OpenAPI_ToolInstallPackage/service/rest/RTMSOBJSvc/getRTMSDataSvcAptRent",
  ],
} as const;
const SERVICE_KEY_PARAM_NAMES = ["serviceKey", "ServiceKey"] as const;
const MOLIT_TRANSACTION_CACHE_TTL_MS = 1000 * 60 * 30;

const molitTransactionCache = new Map<
  string,
  {
    expiresAt: number;
    items: NormalizedPublicTransaction[];
  }
>();

function getMolitTransactionCacheKey(query: PublicTransactionQuery) {
  return `${query.type}:${query.lawdCd}:${query.dealYmd}`;
}

function getDataGoKrServiceKey() {
  const serviceKey = process.env.DATA_GO_KR_SERVICE_KEY;

  if (!serviceKey) return undefined;

  try {
    return decodeURIComponent(serviceKey);
  } catch {
    return serviceKey;
  }
}

export function hasMolitServiceKey() {
  return Boolean(getDataGoKrServiceKey());
}

function toArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function toNumber(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;
  const normalized = String(value).replaceAll(",", "").trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function pickString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null) return String(value).trim();
  }

  return "";
}

function normalizeItem(
  raw: Record<string, unknown>,
  query: PublicTransactionQuery,
  index: number,
): NormalizedPublicTransaction {
  const apartmentName = pickString(raw, ["aptNm", "아파트", "단지명", "aptName"]);
  const dong = pickString(raw, ["umdNm", "법정동", "dong"]);
  const exclusiveArea =
    toNumber(raw.excluUseAr) ?? toNumber(raw["전용면적"]) ?? toNumber(raw.area) ?? 0;
  const floor = toNumber(raw.floor) ?? toNumber(raw["층"]) ?? 0;

  return {
    id: `${query.type}-${query.lawdCd}-${query.dealYmd}-${index}`,
    lawdCd: query.lawdCd,
    dealYmd: query.dealYmd,
    apartmentName,
    dong,
    dealAmount: toNumber(raw.dealAmount) ?? toNumber(raw["거래금액"]),
    depositAmount: toNumber(raw.deposit) ?? toNumber(raw["보증금액"]),
    monthlyRent: toNumber(raw.monthlyRent) ?? toNumber(raw["월세금액"]),
    exclusiveArea,
    floor,
    builtYear: toNumber(raw.buildYear) ?? toNumber(raw["건축년도"]),
    source: "MOLIT_RTMS",
  };
}

function buildMolitUrl({
  endpoint,
  keyParamName,
  query,
  serviceKey,
}: {
  endpoint: string;
  keyParamName: (typeof SERVICE_KEY_PARAM_NAMES)[number];
  query: PublicTransactionQuery;
  serviceKey: string;
}) {
  const url = new URL(endpoint);
  url.searchParams.set(keyParamName, serviceKey);
  url.searchParams.set("LAWD_CD", query.lawdCd);
  url.searchParams.set("DEAL_YMD", query.dealYmd);
  url.searchParams.set("numOfRows", "100");
  url.searchParams.set("pageNo", "1");

  return url;
}

export async function fetchMolitTransactions(
  query: PublicTransactionQuery,
): Promise<NormalizedPublicTransaction[]> {
  const serviceKey = getDataGoKrServiceKey();

  if (!serviceKey) {
    return [];
  }

  const cacheKey = getMolitTransactionCacheKey(query);
  const cached = molitTransactionCache.get(cacheKey);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return cached.items;
  }

  if (cached) {
    molitTransactionCache.delete(cacheKey);
  }

  let lastFailure = "unknown";

  for (const endpoint of RTMS_ENDPOINTS[query.type]) {
    for (const keyParamName of SERVICE_KEY_PARAM_NAMES) {
      const url = buildMolitUrl({
        endpoint,
        keyParamName,
        query,
        serviceKey,
      });
      let response: Response;

      try {
        response = await fetch(url, {
          next: {
            revalidate: 60 * 60,
          },
        });
      } catch (error) {
        lastFailure = error instanceof Error ? error.message : "fetch failed";
        continue;
      }

      if (!response.ok) {
        lastFailure = String(response.status);
        continue;
      }

      const xml = await response.text();
      const parser = new XMLParser({
        ignoreAttributes: false,
        trimValues: true,
      });
      const parsed = parser.parse(xml);
      const items = toArray<Record<string, unknown>>(
        parsed?.response?.body?.items?.item,
      );

      const normalizedItems = items.map((item, index) =>
        normalizeItem(item, query, index),
      );

      molitTransactionCache.set(cacheKey, {
        expiresAt: now + MOLIT_TRANSACTION_CACHE_TTL_MS,
        items: normalizedItems,
      });

      return normalizedItems;
    }
  }

  throw new Error(`MOLIT API request failed: ${lastFailure}`);
}
