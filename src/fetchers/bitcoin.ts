import { fetchJson } from "../utils/fetch.ts";

export type Bitcoin = { gbp: number; usd: number; gbpChange: number; usdChange: number };

type CoinGeckoPrice = { bitcoin: { gbp: number; usd: number; gbp_24h_change: number; usd_24h_change: number } };

/** Bitcoin's price in pounds and dollars, with the change over the last 24 hours in percent. */
export async function fetchBitcoin(): Promise<Bitcoin> {
  const { bitcoin } = await fetchJson<CoinGeckoPrice>(
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=gbp,usd&include_24hr_change=true",
  );
  return { gbp: bitcoin.gbp, usd: bitcoin.usd, gbpChange: bitcoin.gbp_24h_change, usdChange: bitcoin.usd_24h_change };
}
