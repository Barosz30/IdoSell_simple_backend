import { idosellRequest } from "./client";
import type { IdoSellOrder, SearchOrdersResponse } from "./types";

export async function searchOrdersPage(page: number, limit = 100) {
  return idosellRequest<SearchOrdersResponse>({
    method: "POST",
    path: "/orders/orders/search",
    body: {
      params: {
        resultsPage: page,
        resultsLimit: limit,
      },
    },
  });
}

export function extractProductsCost(order: IdoSellOrder): number | null {
  const fromOrderCurrency =
    order.orderDetails?.payments?.orderCurrency?.orderProductsCost;

  if (fromOrderCurrency != null) return fromOrderCurrency;

  const fromBaseCurrency =
    order.orderDetails?.payments?.orderBaseCurrency?.orderProductsCost;

  return fromBaseCurrency ?? null;
}

export async function searchAllOrders(): Promise<IdoSellOrder[]> {
  const all: IdoSellOrder[] = [];
  let page = 0;

  while (true) {
    const res = await searchOrdersPage(page);
    const batch = res.Results ?? [];

    if (batch.length === 0) break;

    all.push(...batch);
    const totalPages = res.resultsNumberPage ?? 1;
    page += 1;

    if (page >= totalPages) break;
  }

  return all;
}
