import {
  PaymentProvider,
  PaymentInitiateParams,
  PaymentInitiateResult,
  PaymentVerifyResult,
  TransferParams,
  TransferResult,
} from "./PaymentProvider";

export class NotchPayProvider implements PaymentProvider {
  private readonly baseUrl = "https://api.notchpay.co";

  private getPublicKey(): string {
    const key = process.env.NOTCHPAY_PUBLIC_KEY;
    if (!key) {
      throw new Error("NOTCHPAY_PUBLIC_KEY is not defined in environment variables.");
    }
    return key;
  }

  private getPrivateKey(): string {
    const key = process.env.NOTCHPAY_PRIVATE_KEY;
    if (!key) {
      throw new Error("NOTCHPAY_PRIVATE_KEY is not defined in environment variables.");
    }
    return key;
  }

  /**
   * Initialize payment via Notch Pay API (POST /payments)
   */
  async initiate(params: PaymentInitiateParams): Promise<PaymentInitiateResult> {
    const publicKey = this.getPublicKey();

    const payload: Record<string, any> = {
      amount: params.amount,
      currency: params.currency || "XAF",
      email: params.email,
      phone: params.phone,
      reference: params.reference,
      description: params.description,
      customer: {
        email: params.email,
        phone: params.phone,
      },
    };

    if (params.phone) {
      payload.phone = params.phone;
    }

    if (params.callbackUrl) {
      payload.callback = params.callbackUrl;
    }

    if (params.channel) {
      payload.locked_channel = params.channel;
    }

    const res = await fetch(`${this.baseUrl}/payments`, {
      method: "POST",
      headers: {
        Authorization: publicKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      return {
        success: false,
        reference: params.reference,
        status: "failed",
        raw: data,
      };
    }

    // Notch Pay structure:
    // { status: 'Accepted', code: 201, transaction: { reference: 'trx.test_...', merchant_reference: '...', status: 'pending', amount: 500, currency: 'XAF' }, authorization_url: '...' }
    const tx = data.transaction || data.payment || {};

    return {
      success: true,
      reference: tx.merchant_reference || tx.trxref || params.reference,
      transactionId: tx.reference || tx.id,
      authorizationUrl: data.authorization_url,
      status: tx.status || "pending",
      raw: data,
    };
  }

  /**
   * Verify payment status via Notch Pay API (GET /payments/:reference)
   * Accepts either the Notch Pay transaction reference (trx.test_...) or the merchant reference
   */
  async verify(referenceOrId: string): Promise<PaymentVerifyResult> {
    const publicKey = this.getPublicKey();

    const res = await fetch(`${this.baseUrl}/payments/${encodeURIComponent(referenceOrId)}`, {
      method: "GET",
      headers: {
        Authorization: publicKey,
        Accept: "application/json",
      },
    });

    const data = await res.json();

    if (!res.ok) {
      return {
        success: false,
        reference: referenceOrId,
        amount: 0,
        currency: "XAF",
        status: "failed",
        raw: data,
      };
    }

    const tx = data.transaction || data.payment || {};

    return {
      success: true,
      reference: tx.merchant_reference || tx.trxref || tx.reference || referenceOrId,
      transactionId: tx.reference || tx.id,
      amount: tx.amount || 0,
      currency: tx.currency || "XAF",
      status: tx.status || "pending",
      customerEmail: tx.customer?.email,
      paidAt: tx.completed_at ? new Date(tx.completed_at) : null,
      raw: data,
    };
  }

  /**
   * Initiate a transfer/payout via Notch Pay API (POST /transfers)
   * Requires dual-auth: Authorization (public key) + X-Grant (private key)
   */
  async transfer(params: TransferParams): Promise<TransferResult> {
    const publicKey = this.getPublicKey();
    const privateKey = this.getPrivateKey();

    const payload: Record<string, any> = {
      recipient: params.recipient,
      amount: params.amount,
      currency: params.currency || "XAF",
      description: params.description,
    };

    if (params.channel) {
      payload.channel = params.channel;
    }

    const res = await fetch(`${this.baseUrl}/transfers`, {
      method: "POST",
      headers: {
        Authorization: publicKey,
        "X-Grant": privateKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      return {
        success: false,
        status: "failed",
        raw: data,
      };
    }

    return {
      success: true,
      transferId: data.id || data.transfer?.id,
      reference: data.reference || data.transfer?.reference,
      status: data.status || data.transfer?.status || "pending",
      raw: data,
    };
  }
}
