import fs from "fs";
import path from "path";

// 1. Load .env safely
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

class NotchPayProvider {
  baseUrl = "https://api.notchpay.co";

  getPublicKey() {
    const key = process.env.NOTCHPAY_PUBLIC_KEY;
    if (!key) throw new Error("NOTCHPAY_PUBLIC_KEY absent du fichier .env");
    return key;
  }

  async initiate(params) {
    const publicKey = this.getPublicKey();

    const payload = {
      amount: params.amount,
      currency: params.currency || "XAF",
      email: params.email,
      reference: params.reference,
      description: params.description,
    };

    if (params.phone) payload.phone = params.phone;
    if (params.callbackUrl) payload.callback = params.callbackUrl;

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

  async verify(referenceOrId) {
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
}

async function runStep1() {
  console.log("==================================================================");
  console.log("💳 ÉTAPE 1 : Initiation & Vérification Notch Pay (SANDBOX XAF)");
  console.log("==================================================================");

  const provider = new NotchPayProvider();

  const testReference = `VM-TEST-${Date.now()}`;
  const testPayload = {
    amount: 500,
    currency: "XAF",
    email: "daril.test@videomarket.cm",
    phone: "+237699000111",
    reference: testReference,
    description: "Test Initiation Étape 1 - VidéoMarket (500 XAF)",
    callbackUrl: "http://localhost:3000/orders/confirmation",
  };

  console.log("\n1️⃣  Appel à POST https://api.notchpay.co/payments :");
  console.log(`   - Montant : ${testPayload.amount} ${testPayload.currency}`);
  console.log(`   - Référence marchande : ${testPayload.reference}`);
  console.log(`   - Client : ${testPayload.email} (${testPayload.phone})`);

  const initResult = await provider.initiate(testPayload);

  if (!initResult.success) {
    console.error("\n❌ Échec de l'initiation :", initResult.raw);
    process.exit(1);
  }

  console.log(`\n✅ Réponse reçue (HTTP 201 Created) :`);
  console.log(`   - ID Transaction Notch Pay : ${initResult.transactionId}`);
  console.log(`   - Statut initial : ${initResult.status}`);
  console.log(`   - URL d'autorisation (Sandbox Checkout) : ${initResult.authorizationUrl}`);

  // 2. Verify payment status
  console.log(`\n2️⃣  Appel à GET https://api.notchpay.co/payments/${initResult.transactionId} :`);
  const verifyResult = await provider.verify(initResult.transactionId);

  if (!verifyResult.success) {
    console.error("\n❌ Échec de la vérification :", verifyResult.raw);
    process.exit(1);
  }

  console.log(`\n✅ Statut vérifié avec succès (HTTP 200 OK) :`);
  console.log(`   - Statut confirmé : "${verifyResult.status}"`);
  console.log(`   - Montant confirmé : ${verifyResult.amount} ${verifyResult.currency}`);
  console.log(`   - Réf. Transaction : ${verifyResult.transactionId}`);
  console.log(`   - Réf. Marchande : ${verifyResult.reference}`);

  console.log("\n==================================================================");
  console.log("🎉 ÉTAPE 1 COMPLÈTEMENT VALIDÉE AVEC L'API SANDBOX NOTCH PAY !");
  console.log("==================================================================");
}

runStep1().catch((err) => {
  console.error("Erreur inattendue :", err.message);
  process.exit(1);
});
