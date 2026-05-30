export type PublicTransactionQuery = {
  lawdCd: string;
  dealYmd: string;
  type: "apt-sale" | "apt-rent";
};

export type NormalizedPublicTransaction = {
  id: string;
  lawdCd: string;
  dealYmd: string;
  apartmentName: string;
  dong: string;
  dealAmount?: number;
  depositAmount?: number;
  monthlyRent?: number;
  exclusiveArea: number;
  floor: number;
  builtYear?: number;
  source: "MOLIT_RTMS";
};
