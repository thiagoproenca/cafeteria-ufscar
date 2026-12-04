
import { http } from './http';

export type Period = 'day' | 'month';

export interface PaymentMethodSummary {
  payment_method: 'cash' | 'pix' | 'card';
  amount: number;
  percentage: number;
}

export interface SalesReport {
  startDate: string;
  endDate: string;
  orderCount: number;
  revenue: number;
  averageTicket: number;
  paymentMethods: PaymentMethodSummary[];
}

export async function loadSalesData(
  startDate: string,
  endDate: string,
): Promise<SalesReport> {
  const params = new URLSearchParams({ startDate, endDate });

  return http<SalesReport>(`/api/reports/sales?${params.toString()}`);
}
