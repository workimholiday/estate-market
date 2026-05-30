import type { DealType, Property, PropertyType } from "@/types/estate";

export const dealTypeLabels: Record<DealType, string> = {
  sale: "매매",
  jeonse: "전세",
  monthly: "월세",
};

export const propertyTypeLabels: Record<PropertyType, string> = {
  apartment: "아파트",
  officetel: "오피스텔",
  villa: "빌라",
  studio: "원룸",
  house: "단독/다가구",
};

export function formatKoreanPrice(value?: number) {
  if (!value) return "-";

  const eok = Math.floor(value / 10000);
  const man = value % 10000;

  if (eok > 0 && man > 0) return `${eok}억 ${man.toLocaleString()}만`;
  if (eok > 0) return `${eok}억`;
  return `${man.toLocaleString()}만`;
}

export function formatPropertyPrice(property: Property) {
  if (property.dealType === "sale") {
    return formatKoreanPrice(property.salePrice);
  }

  if (property.dealType === "jeonse") {
    return formatKoreanPrice(property.deposit);
  }

  return `${formatKoreanPrice(property.deposit)} / ${property.monthlyRent?.toLocaleString()}만`;
}

export function priceContextLabel(value: Property["score"]["priceContext"]) {
  const labels = {
    below: "시세보다 낮음",
    near: "시세 근접",
    above: "시세보다 높음",
  };

  return labels[value];
}
