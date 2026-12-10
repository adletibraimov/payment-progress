import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/EURKZT%3DX?range=1d&interval=1d", {
      cache: "no-store",
      headers: { "User-Agent": "payment-progress/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("National Bank feed unavailable");

    const payload = await response.json();
    const result = payload?.chart?.result?.[0];
    const meta = result?.meta;
    const rate = Number(meta?.regularMarketPrice ?? result?.indicators?.quote?.[0]?.close?.filter(Number.isFinite).at(-1));

    if (!Number.isFinite(rate) || rate <= 0) throw new Error("Invalid EUR rate in National Bank feed");
    const parsedDate = meta?.regularMarketTime ? new Date(meta.regularMarketTime * 1000) : new Date();
    const date = Number.isNaN(parsedDate.getTime())
      ? new Date().toLocaleDateString("ru-RU")
      : parsedDate.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

    return NextResponse.json({ rate, date, source: "Yahoo Finance · EURKZT=X" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Не удалось получить курс Yahoo Finance" }, { status: 502 });
  }
}
