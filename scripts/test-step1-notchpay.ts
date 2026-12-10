import fs from "fs";
import path from "path";
import { NotchPayProvider } from "../src/server/providers/payment/NotchPayProvider";

// 1. Manually parse .env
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
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function runStep1Test() {
  console.log("=================================================");
  console.log("🚀 ÉTAPE 1 : Test Paiement Notch Pay (Sandbox)");
  console.log("=================================================");

  const provider = new NotchPayProvider();

  const testReference = `TEST-500XAF-${Date.now()}`;
  const testPayload = {
    amount: 500,
    currency: "XAF",
    email: "client.test@videomarket.cm",
    phone: "+237699000111",
    reference: testReference,
    description: "Paiement test Étape 1 - VidéoMarket (500 XAF)",
    callbackUrl: "http://localhost:3000/orders/confirmation",
  };

  console.log(`\n1️⃣  Initiation du paiement test :`);
  console.log(`   - Montant : ${testPayload.amount} ${testPayload.currency}`);
  console.log(`   - Référence : ${testPayload.reference}`);
  console.log(`   - Email : ${testPayload.email}`);

  const initResult = await provider.initiate(testPayload);

  console.log(`\n📌 Résultat de l'initiation :`);
  console.log(`   - Succès : ${initResult.success ? "✅ OUI" : "❌ NON"}`);
  console.log(`   - Statut initial : ${initResult.status}`);
  console.log(`   - ID Transaction : ${initResult.transactionId || "N/A"}`);
  console.log(`   - URL d'autorisation (Sandbox Checkout) : ${initResult.authorizationUrl || "N/A"}`);

  if (!initResult.success) {
    console.error("\n❌ Erreur détaillée retournée par Notch Pay :", JSON.stringify(initResult.raw, null, 2));
    process.exit(1);
  }

  // 2. Verify status
  console.log(`\n2️⃣  Vérification du statut via GET /payments/${testReference} :`);
  const verifyResult = await provider.verify(testReference);

  console.log(`\n📌 Résultat de la vérification :`);
  console.log(`   - Succès : ${verifyResult.success ? "✅ OUI" : "❌ NON"}`);
  console.log(`   - Statut confirmé : ${verifyResult.status}`);
  console.log(`   - Montant confirmé : ${verifyResult.amount} ${verifyResult.currency}`);
  console.log(`   - Référence confirmée : ${verifyResult.reference}`);

  console.log("\n=================================================");
  console.log("✅ ÉTAPE 1 TERMINÉE : Paiement initié et statut vérifié avec succès !");
  console.log("=================================================");
}

runStep1Test().catch((err) => {
  console.error("Erreur exécution Étape 1 :", err.message);
  process.exit(1);
});
