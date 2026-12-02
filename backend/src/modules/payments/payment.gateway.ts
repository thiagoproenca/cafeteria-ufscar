export type PaymentMethod = 'cash' | 'pix' | 'card';

export interface PaymentRequest {
  paymentId: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
}

export interface PaymentResult {
  approved: boolean;
  reference: string;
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
    return {
      approved: true,
      reference: `mock-${payment.paymentId}`,
    };
  }
}