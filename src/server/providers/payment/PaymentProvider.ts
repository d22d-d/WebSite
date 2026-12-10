/**
 * Generic Payment Provider Interface according to TRD 2.1 & TRD 12
 * Allows swapping or supporting multiple gateways (Notch Pay, CinetPay, etc.)
 * without modifying business logic.
 */

export interface PaymentInitiateParams {
  amount: number; // In currency units (e.g. 500 XAF)
  currency: string; // 'XAF'
  email: string;
  phone?: string;
  reference: string;
  description: string;
  callbackUrl?: string;
  channel?: "cm.mtn" | "cm.orange" | string;
}

export interface PaymentInitiateResult {
  success: boolean;
  reference: string;
  transactionId?: string;
  authorizationUrl?: string;
  status: "pending" | "processing" | "complete" | "failed" | "canceled" | "expired";
  raw?: any;
}

export interface PaymentVerifyResult {
  success: boolean;
  reference: string;
  transactionId?: string;
  amount: number;
  currency: string;
  status: "pending" | "processing" | "complete" | "failed" | "canceled" | "expired";
  customerEmail?: string;
  paidAt?: Date | null;
  raw?: any;
}

export interface TransferParams {
  recipient: string; // Recipient phone or beneficiary ID
  amount: number;
  currency: string;
  description: string;
  channel?: string;
}

export interface TransferResult {
  success: boolean;
  transferId?: string;
  reference?: string;
  status: string;
  raw?: any;
}

export interface PaymentProvider {
  /**
   * Initialize a collection payment
   */
  initiate(params: PaymentInitiateParams): Promise<PaymentInitiateResult>;

  /**
   * Verify an existing transaction by reference or transaction ID
   */
  verify(referenceOrId: string): Promise<PaymentVerifyResult>;

  /**
   * Execute a payout/disbursement to a recipient
   */
  transfer(params: TransferParams): Promise<TransferResult>;
}
