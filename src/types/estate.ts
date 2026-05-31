export type DealType = "sale" | "jeonse" | "monthly";

export type PropertyType =
  | "apartment"
  | "officetel"
  | "villa"
  | "studio"
  | "house";

export type PropertyStatus = "active" | "pending" | "draft" | "expired";

export type DataSourceKind = "manual" | "public" | "partner" | "sample";

export type Property = {
  id: string;
  title: string;
  subtitle: string;
  address: string;
  district: string;
  dealType: DealType;
  propertyType: PropertyType;
  salePrice?: number;
  deposit?: number;
  monthlyRent?: number;
  maintenanceFee: number;
  exclusiveArea: number;
  supplyArea: number;
  rooms: number;
  bathrooms: number;
  floor: number;
  totalFloors: number;
  builtYear: number;
  direction: string;
  parking: string;
  moveIn: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  complexId?: string;
  imageUrl: string;
  broker: {
    office: string;
    phone: string;
    verified: boolean;
  };
  status: PropertyStatus;
  source: {
    kind: DataSourceKind;
    label: string;
    updatedAt: string;
  };
  tags: string[];
  score: {
    residence: number;
    priceContext: "below" | "near" | "above";
  };
};

export type Complex = {
  id: string;
  name: string;
  address: string;
  district: string;
  householdCount: number;
  buildingCount: number;
  builtYear: number;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  recentMedianPrice: number;
  transactionChange: number;
  transitMinutes: number;
  schoolMinutes: number;
  residenceScore: number;
  unitSizes: string[];
  imageUrl: string;
  source: {
    kind: DataSourceKind;
    label: string;
    updatedAt: string;
  };
};

export type PublicTransaction = {
  id: string;
  complexId: string;
  complexName: string;
  dealType: "sale" | "jeonse" | "monthly";
  dealYearMonth: string;
  price: number;
  deposit?: number;
  monthlyRent?: number;
  exclusiveArea: number;
  floor: number;
  lat?: number;
  lng?: number;
  source: string;
  sourceUpdatedAt: string;
};
