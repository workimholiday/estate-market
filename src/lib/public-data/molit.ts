import { XMLParser } from "fast-xml-parser";
import type {
  NormalizedPublicTransaction,
  PublicTransactionQuery,
} from "@/types/public-data";

const RTMS_ENDPOINTS = {
  "apt-sale": "https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade",
  "apt-rent": "https://apis.data.go.kr/1613000/RTMSDataSvcAptRent/getRTMSDataSvcAptRent",
} as const;

function getDataGoKrServiceKey() {
  return process.env.DATA_GO_KR_SERVICE_KEY;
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

export async function fetchMolitTransactions(
  query: PublicTransactionQuery,
): Promise<NormalizedPublicTransaction[]> {
  const serviceKey = getDataGoKrServiceKey();

  if (!serviceKey) {
    return [];
  }

  const url = new URL(RTMS_ENDPOINTS[query.type]);
  url.searchParams.set("serviceKey", serviceKey);
  url.searchParams.set("LAWD_CD", query.lawdCd);
  url.searchParams.set("DEAL_YMD", query.dealYmd);
  url.searchParams.set("numOfRows", "100");
  url.searchParams.set("pageNo", "1");

  const response = await fetch(url, {
    next: {
      revalidate: 60 * 60,
    },
  });

  if (!response.ok) {
    throw new Error(`MOLIT API request failed: ${response.status}`);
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

  return items.map((item, index) => normalizeItem(item, query, index));
}
