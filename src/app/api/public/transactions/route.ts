import { NextResponse } from "next/server";
import { publicTransactions } from "@/data/estate-data";
import { fetchMolitTransactions } from "@/lib/public-data/molit";
import type { PublicTransactionQuery } from "@/types/public-data";

export const dynamic = "force-dynamic";

function isPublicTransactionType(value: string | null): value is PublicTransactionQuery["type"] {
  return value === "apt-sale" || value === "apt-rent";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lawdCd = searchParams.get("lawdCd") ?? "11110";
  const dealYmd = searchParams.get("dealYmd") ?? "202604";
  const requestedType = searchParams.get("type");
  const type = isPublicTransactionType(requestedType) ? requestedType : "apt-sale";

  try {
    const transactions = await fetchMolitTransactions({ lawdCd, dealYmd, type });

    if (transactions.length > 0) {
      return NextResponse.json({
        mode: "live",
        source: "국토교통부 실거래가 OpenAPI",
        query: { lawdCd, dealYmd, type },
        items: transactions,
      });
    }

    return NextResponse.json({
      mode: "sample",
      source: "샘플 실거래 데이터",
      reason: "DATA_GO_KR_SERVICE_KEY가 없어 샘플 데이터를 반환합니다.",
      query: { lawdCd, dealYmd, type },
      items: publicTransactions,
    });
  } catch (error) {
    return NextResponse.json(
      {
        mode: "error",
        source: "국토교통부 실거래가 OpenAPI",
        message: error instanceof Error ? error.message : "Unknown API error",
        fallbackItems: publicTransactions,
      },
      { status: 502 },
    );
  }
}
