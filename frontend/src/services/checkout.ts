import { http } from './http';
import type { PaymentMethod } from './payments';

export interface PaymentRow {
  id: string; order_id: string; payment_method: PaymentMethod;
  amount: number | string; amount_received: number | string | null;
  status: 'pending' | 'approved' | 'failed'; gateway_reference: string | null; created_at: string;
}
export interface PaymentOutcome {
  payment: PaymentRow; orderStatus: 'ready' | 'completed';
  orderTotal: number; approvedTotal: number; remaining: number;
}

export const listPayments = (orderId: string) => http<PaymentRow[]>(`/api/payments/orders/${orderId}`);

export const submitPayment = (
  orderId: string,
  input: {
    paymentMethod: PaymentMethod;
    amount: number;
    amountReceived?: number;
    cardLast4?: string;
  },
) => http<PaymentOutcome>(`/api/payments/orders/${orderId}`, {
  method: 'POST',
  body: input,
});