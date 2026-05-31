import { NextResponse } from "next/server";
import {
  fetchMolitTransactions,
  hasMolitServiceKey,
} from "@/lib/public-data/molit";
import type { PublicTransactionQuery } from "@/types/public-data";

export const dynamic = "force-dynamic";

const PUBLIC_TRANSACTION_CACHE_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
};

function isPublicTransactionType(value: string | null): value is PublicTransactionQuery["type"] {
  return value === "apt-sale" || value === "apt-rent";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lawdCd = searchParams.get("lawdCd") ?? "11110";
  const dealYmd = searchParams.get("dealYmd") ?? "202604";
  const requestedType = searchParams.get("type");
  const type = isPublicTransactionType(requestedType) ? requestedType : "apt-sale";

  if (!hasMolitServiceKey()) {
    return NextResponse.json({
      mode: "unconfigured",
      source: "국토교통부 실거래가 OpenAPI",
      message: "DATA_GO_KR_SERVICE_KEY가 없어 실거래 데이터를 로드하지 않았습니다.",
      query: { lawdCd, dealYmd, type },
      items: [],
    });
  }

  try {
    const transactions = await fetchMolitTransactions({ lawdCd, dealYmd, type });

    if (transactions.length > 0) {
      return NextResponse.json(
        {
          mode: "live",
          source: "국토교통부 실거래가 OpenAPI",
          query: { lawdCd, dealYmd, type },
          items: transactions,
        },
        {
          headers: PUBLIC_TRANSACTION_CACHE_HEADERS,
        },
      );
    }

    return NextResponse.json(
      {
        mode: "empty",
        source: "국토교통부 실거래가 OpenAPI",
        query: { lawdCd, dealYmd, type },
        items: [],
      },
      {
        headers: PUBLIC_TRANSACTION_CACHE_HEADERS,
      },
    );
  } catch (error) {
    return NextResponse.json(
      {
        mode: "error",
        source: "국토교통부 실거래가 OpenAPI",
        message: error instanceof Error ? error.message : "Unknown API error",
        query: { lawdCd, dealYmd, type },
        items: [],
      },
      { status: 502 },
    );
  }
}
