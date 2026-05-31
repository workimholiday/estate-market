import type { Complex, Property, PublicTransaction } from "@/types/estate";

export const complexes: Complex[] = [
  {
    id: "complex-banpo-river",
    name: "반포 리버센트럴",
    address: "서울 서초구 반포동",
    district: "서초구",
    householdCount: 2444,
    buildingCount: 28,
    builtYear: 2016,
    lat: 37.5046,
    lng: 126.9948,
    mapX: 51,
    mapY: 58,
    recentMedianPrice: 315000,
    transactionChange: 4.8,
    transitMinutes: 7,
    schoolMinutes: 5,
    residenceScore: 91,
    unitSizes: ["59㎡", "84㎡", "114㎡"],
    imageUrl:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    source: {
      kind: "sample",
      label: "K-apt 구조 샘플",
      updatedAt: "2026-05-30",
    },
  },
  {
    id: "complex-seongsu-forest",
    name: "성수 포레스트뷰",
    address: "서울 성동구 성수동",
    district: "성동구",
    householdCount: 1288,
    buildingCount: 16,
    builtYear: 2021,
    lat: 37.5446,
    lng: 127.0446,
    mapX: 69,
    mapY: 40,
    recentMedianPrice: 224000,
    transactionChange: 7.1,
    transitMinutes: 6,
    schoolMinutes: 8,
    residenceScore: 87,
    unitSizes: ["49㎡", "59㎡", "84㎡"],
    imageUrl:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80",
    source: {
      kind: "sample",
      label: "K-apt 구조 샘플",
      updatedAt: "2026-05-30",
    },
  },
  {
    id: "complex-maple-garden",
    name: "마포 메이플가든",
    address: "서울 마포구 공덕동",
    district: "마포구",
    householdCount: 982,
    buildingCount: 12,
    builtYear: 2019,
    lat: 37.5455,
    lng: 126.9519,
    mapX: 35,
    mapY: 38,
    recentMedianPrice: 168000,
    transactionChange: 2.9,
    transitMinutes: 4,
    schoolMinutes: 9,
    residenceScore: 84,
    unitSizes: ["59㎡", "84㎡"],
    imageUrl:
      "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
    source: {
      kind: "sample",
      label: "K-apt 구조 샘플",
      updatedAt: "2026-05-30",
    },
  },
];

export const properties: Property[] = [];

export const publicTransactions: PublicTransaction[] = [];
