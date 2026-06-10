import type { Complex, DealType, Property, PublicTransaction } from "@/types/estate";
import type {
  NormalizedPublicTransaction,
  PublicTransactionQuery,
} from "@/types/public-data";
import type { PublicRegion } from "@/lib/public-data/regions";

type LoadedTransaction = NormalizedPublicTransaction & {
  queryType: PublicTransactionQuery["type"];
  region: PublicRegion;
};

const DEFAULT_IMAGE_URL =
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80";

function normalizeName(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}

function getDealType(transaction: LoadedTransaction): DealType {
  if (transaction.queryType === "apt-sale") return "sale";
  return transaction.monthlyRent && transaction.monthlyRent > 0 ? "monthly" : "jeonse";
}

function getTransactionPrice(transaction: LoadedTransaction) {
  if (transaction.queryType === "apt-sale") return transaction.dealAmount ?? 0;
  return transaction.depositAmount ?? 0;
}

function getCoordinateOffset(seed: string) {
  let hash = 0;

  for (const character of seed) {
    hash = (hash * 31 + character.charCodeAt(0)) % 9973;
  }

  const latOffset = ((hash % 19) - 9) * 0.0011;
  const lngOffset = (((Math.floor(hash / 19) % 19) - 9) * 0.0013);

  return { latOffset, lngOffset };
}

function getCoordinateSeed(transaction: LoadedTransaction) {
  return [
    transaction.region.lawdCd,
    transaction.dong,
    transaction.apartmentName,
  ]
    .filter(Boolean)
    .join(":") || transaction.id;
}

function findMatchingComplex(transaction: LoadedTransaction, complexes: Complex[]) {
  const apartmentName = normalizeName(transaction.apartmentName);

  if (!apartmentName) return undefined;

  return complexes.find((complex) => {
    const complexName = normalizeName(complex.name);
    return complexName.includes(apartmentName) || apartmentName.includes(complexName);
  });
}

function getRegionalComplexId(transaction: LoadedTransaction, name: string) {
  return `region-${transaction.region.lawdCd}-${normalizeName(name) || transaction.id}`;
}

function buildCoordinate(transaction: LoadedTransaction, complexes: Complex[]) {
  const matchedComplex = findMatchingComplex(transaction, complexes);

  if (matchedComplex) {
    return {
      lat: matchedComplex.lat,
      lng: matchedComplex.lng,
      complexId: matchedComplex.id,
      precise: true,
    };
  }

  const { latOffset, lngOffset } = getCoordinateOffset(
    getCoordinateSeed(transaction),
  );

  return {
    lat: transaction.region.center.lat + latOffset,
    lng: transaction.region.center.lng + lngOffset,
    complexId: undefined,
    precise: false,
  };
}

function toPublicTransaction(
  transaction: LoadedTransaction,
  complexes: Complex[],
): PublicTransaction {
  const coordinate = buildCoordinate(transaction, complexes);
  const dealType = getDealType(transaction);
  const name =
    transaction.apartmentName || `${transaction.region.name} ${transaction.dong || "공동주택"}`;

  return {
    id: transaction.id,
    complexId: coordinate.complexId ?? getRegionalComplexId(transaction, name),
    complexName: name,
    dealType,
    dealYearMonth: transaction.dealYmd.replace(/^(\d{4})(\d{2})$/, "$1.$2"),
    price: transaction.dealAmount ?? 0,
    deposit: transaction.depositAmount,
    monthlyRent: transaction.monthlyRent,
    exclusiveArea: transaction.exclusiveArea,
    floor: transaction.floor,
    lat: coordinate.lat,
    lng: coordinate.lng,
    source: transaction.source,
    sourceUpdatedAt: transaction.dealYmd,
  };
}

function toPricePoint(
  transaction: LoadedTransaction,
  complexes: Complex[],
): Property {
  const coordinate = buildCoordinate(transaction, complexes);
  const dealType = getDealType(transaction);
  const price = getTransactionPrice(transaction);
  const name =
    transaction.apartmentName || `${transaction.region.name} ${transaction.dong || "공동주택"}`;
  const subtitle = coordinate.precise
    ? "실거래 기반 단지 시세"
    : "실거래 기반 지역 시세 · 정확 좌표 매칭 대기";
  const complexId = coordinate.complexId ?? getRegionalComplexId(transaction, name);

  return {
    id: `price-${transaction.id}`,
    title: `${name} ${Math.round(transaction.exclusiveArea)}㎡ ${
      dealType === "sale" ? "시세" : dealType === "jeonse" ? "전세" : "월세"
    }`,
    subtitle,
    address: `${transaction.region.name} ${transaction.dong}`.trim(),
    district: transaction.region.name,
    dealType,
    propertyType: "apartment",
    salePrice: dealType === "sale" ? price : undefined,
    deposit: dealType !== "sale" ? price : undefined,
    monthlyRent: dealType === "monthly" ? transaction.monthlyRent : undefined,
    maintenanceFee: 0,
    exclusiveArea: transaction.exclusiveArea,
    supplyArea: transaction.exclusiveArea,
    rooms: 0,
    bathrooms: 0,
    floor: transaction.floor,
    totalFloors: 0,
    builtYear: transaction.builtYear ?? 0,
    direction: "-",
    parking: "-",
    moveIn: "실거래 데이터",
    lat: coordinate.lat,
    lng: coordinate.lng,
    mapX: 0,
    mapY: 0,
    complexId,
    imageUrl: DEFAULT_IMAGE_URL,
    broker: {
      office: "공공 실거래 데이터",
      phone: "-",
      verified: false,
    },
    status: "active",
    source: {
      kind: "public",
      label: coordinate.precise ? "국토부 실거래·단지 매칭" : "국토부 실거래",
      updatedAt: transaction.dealYmd,
    },
    tags: [
      transaction.region.name,
      transaction.dealYmd.replace(/^(\d{4})(\d{2})$/, "$1.$2"),
      coordinate.precise ? "단지 좌표" : "지역 좌표",
    ],
    score: {
      residence: coordinate.precise
        ? findMatchingComplex(transaction, complexes)?.residenceScore ?? 70
        : 65,
      priceContext: "near",
    },
  };
}

export function buildMarketDataFromTransactions({
  transactions,
  complexes,
}: {
  transactions: LoadedTransaction[];
  complexes: Complex[];
}) {
  return {
    pricePoints: transactions
      .filter((transaction) => getTransactionPrice(transaction) > 0)
      .map((transaction) => toPricePoint(transaction, complexes)),
    publicTransactions: transactions.map((transaction) =>
      toPublicTransaction(transaction, complexes),
    ),
  };
}
