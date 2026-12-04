import { getSalesSummary } from './reports.repository.js';

export async function getSalesReport(
  startDate: string,
  endDate: string,
) {
  if (!startDate || !endDate) {
    throw new Error('INVALID_DATE_RANGE');
  }

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    startDate >= endDate
  ) {
    throw new Error('INVALID_DATE_RANGE');
  }

  const summary = await getSalesSummary(startDate, endDate);

  const orderCount = Number(summary.order_count);
  const revenue = Number(summary.revenue);

  return {
    startDate,
    endDate,
    orderCount,
    revenue,
    averageTicket: orderCount > 0 ? revenue / orderCount : 0,
    paymentMethods: summary.payment_methods,
    productSales: summary.product_sales,
    hourlySales: summary.hourly_sales,
  };
}
  