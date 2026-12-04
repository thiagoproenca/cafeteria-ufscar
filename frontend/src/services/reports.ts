import { http } from './http';

export type Period = 'day' | 'month';

export interface PaymentMethodSummary {
  payment_method: 'cash' | 'pix' | 'card';
  amount: number;
  percentage: number;
}

export interface ProductSalesSummary {
  productName: string;
  quantity: number;
}

export interface HourlySalesSummary {
  hour: number;
  label: string;
  orderCount: number;
}

export interface SalesReport {
  startDate: string;
  endDate: string;
  orderCount: number;
  revenue: number;
  averageTicket: number;
  paymentMethods: PaymentMethodSummary[];
  productSales: ProductSalesSummary[];
  hourlySales: HourlySalesSummary[];
}

export async function loadSalesData(
  startDate: string,
  endDate: string,
): Promise<SalesReport> {
  const params = new URLSearchParams({ startDate, endDate });

  return http<SalesReport>(`/api/reports/sales?${params.toString()}`);
}
