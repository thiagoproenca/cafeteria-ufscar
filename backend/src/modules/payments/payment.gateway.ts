export type PaymentMethod = 'cash' | 'pix' | 'card';

export interface PaymentRequest {
  paymentId: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  cardLast4?: string;
}

export interface PaymentResult {
  approved: boolean;
  reference: string | null;
}

export interface IPaymentGateway {
  processPayment(
    payment: PaymentRequest,
  ): Promise<PaymentResult>;
}

export class MockPaymentGateway implements IPaymentGateway {
  async processPayment(
    payment: PaymentRequest,
  ): Promise<PaymentResult> {
    const approved =
      payment.method === 'pix' ||
      (payment.method === 'card' && payment.cardLast4 !== '0000');

    return {
      approved,
      reference: `NSU-${Date.now()}`,
    };
  }
}