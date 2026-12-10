# TRD — Marketplace de vidéos (nom provisoire : **VidéoMarket**)

| | |
|---|---|
| **Version** | 0.1 (brouillon) |
| **Date** | 21/11/2026 |
| **Auteur** | Daril Nzepang |
| **Document lié** | `PRD.md` (les identifiants F-xxx et R-xx y font référence) |

---

## 1. Objectif du document

Décrire **comment** construire la plateforme décrite dans le PRD : architecture, stack, modèle de données, API, flux critiques (upload, paiement, lecture), sécurité, déploiement et tests.

---

## 2. Choix de la stack

### 2.1 Recommandation

| Couche | Choix | Pourquoi |
|---|---|---|
| **Frontend + backend web** | **Next.js (TypeScript)**, App Router | Un seul langage, SEO pour le catalogue, rendu serveur rapide sur mobile |
| **API métier** | Routes API / Server Actions de Next.js en V1 (extraction vers **NestJS** possible plus tard) | Moins de complexité au démarrage pour un petit projet |
| **Base de données** | **PostgreSQL** + **Prisma** (ORM) | Données très relationnelles (utilisateurs, ventes, soldes), transactions fiables |
| **Cache / files de tâches** | **Redis** + **BullMQ** | Jobs d'encodage, envoi d'e-mails, réconciliation des paiements |
| **Stockage vidéo** | **Stockage objet compatible S3** (ex. Cloudflare R2, Backblaze B2) | Coût maîtrisé ; R2 n'a pas de frais de sortie, très utile pour la vidéo |
| **Encodage** | **FFmpeg** dans un worker séparé → **HLS** (multi-qualités) | Streaming adaptatif, indispensable sur réseaux mobiles |
| **Diffusion** | CDN devant le stockage (inclus avec Cloudflare) + **URLs signées** | Rapidité + protection d'accès |
| **Lecteur** | **hls.js** (ou Video.js / Vidstack) | Lecture HLS dans tous les navigateurs |
| **Authentification** | **Auth.js** (NextAuth) ou Lucia ; sessions en cookies HttpOnly | Standard, gère e-mail + Google |
| **Paiement** | **Agrégateur Mobile Money** (ex. CinetPay, Notch Pay, Flutterwave) | Un seul contrat pour MTN MoMo + Orange Money |
| **E-mails** | Resend, Brevo ou SMTP | E-mails transactionnels |
| **Hébergement** | VPS (Docker) ou PaaS (Railway/Render/Fly.io) pour l'app + workers | Simple à démarrer |
| **CI/CD** | GitHub Actions | Tests et déploiement automatiques |
| **Monitoring** | Sentry + logs structurés (+ UptimeRobot) | Détection rapide des erreurs |

### 2.2 Alternatives étudiées
- **Django + DRF** : très bon choix aussi (admin intégré, proche de tes projets Python/ML). À préférer si tu veux séparer nettement API et frontend.
- **Service vidéo managé (Mux, Cloudflare Stream, Bunny Stream)** : supprime tout le travail d'encodage et de lecture, mais coûte à la minute stockée/diffusée. **Option valable pour accélérer le MVP** : à comparer au coût d'un pipeline FFmpeg maison.

> ⚠️ Les noms d'agrégateurs et les tarifs sont donnés comme pistes ; ils sont à **vérifier et comparer** avant décision (frais, pays couverts, délais de reversement, exigences KYC).

---

## 3. Architecture globale

```
                    ┌────────────────────────┐
   Navigateur  ───► │   CDN / Cloudflare     │
   (mobile/web)     └──────────┬─────────────┘
                               │
                 ┌─────────────▼─────────────┐
                 │   App Next.js (web + API) │◄──── Webhooks paiement
                 └───┬─────────┬─────────┬───┘      (Agrégateur Mobile Money)
                     │         │         │
          ┌──────────▼──┐  ┌───▼────┐  ┌─▼────────────────┐
          │ PostgreSQL  │  │ Redis  │  │ Stockage objet   │
          │ (données)   │  │ (files)│  │ (vidéos brutes + │
          └─────────────┘  └───┬────┘  │  segments HLS)   │
                               │       └─────────▲────────┘
                      ┌────────▼────────┐        │
                      │ Workers (BullMQ)├────────┘
                      │ - encodage FFmpeg
                      │ - e-mails
                      │ - réconciliation paiements
                      └─────────────────┘
```

**Principes**
- Les fichiers vidéo **ne transitent jamais par le serveur web** : l'upload va directement du navigateur vers le stockage objet (URL pré-signée).
- Les vidéos publiées sont stockées dans un espace **privé** ; la lecture passe par des **URLs signées à durée courte**.
- Toute opération d'argent (solde, vente, retrait) se fait dans une **transaction PostgreSQL** et est **idempotente**.

---

## 4. Modèle de données

### 4.1 Tables principales

```
users
  id (uuid, PK) · email (unique) · password_hash · display_name · avatar_url · bio
  role (USER | ADMIN) · status (ACTIVE | SUSPENDED) · email_verified_at
  phone · payout_phone · payout_operator (MTN | ORANGE)
  created_at · updated_at

categories
  id · name · slug (unique)

videos
  id (uuid, PK) · seller_id (FK users) · category_id (FK)
  title · description · tags (text[]) · language
  price_xaf (int) · duration_seconds · thumbnail_url
  status (DRAFT | PROCESSING | PENDING_REVIEW | PUBLISHED | REJECTED | UNPUBLISHED)
  rejection_reason · source_key (clé du fichier brut) · hls_prefix · preview_hls_prefix
  published_at · created_at · updated_at

orders
  id (uuid, PK) · buyer_id (FK) · video_id (FK)
  amount_xaf · commission_xaf · seller_amount_xaf
  status (PENDING | PAID | FAILED | CANCELLED | REFUNDED)
  provider · provider_reference (unique) · payer_phone
  created_at · paid_at
  UNIQUE (buyer_id, video_id) WHERE status = 'PAID'

purchases (bibliothèque)
  id · buyer_id (FK) · video_id (FK) · order_id (FK)
  created_at
  UNIQUE (buyer_id, video_id)

wallets
  user_id (PK, FK) · available_xaf · pending_xaf · updated_at

wallet_transactions  (journal comptable, append-only)
  id · user_id (FK) · type (SALE | RELEASE | PAYOUT | REFUND | ADJUSTMENT)
  amount_xaf (signé) · order_id (FK, nullable) · payout_id (FK, nullable)
  available_at · created_at

payouts (retraits)
  id · seller_id (FK) · amount_xaf · phone · operator
  status (REQUESTED | PROCESSING | PAID | FAILED | REJECTED)
  provider_reference · created_at · processed_at

reviews
  id · video_id (FK) · buyer_id (FK) · rating (1–5) · comment · created_at
  UNIQUE (video_id, buyer_id)

reports (signalements)
  id · video_id (FK) · reporter_id (FK) · reason · status · created_at

watch_progress
  user_id · video_id · position_seconds · updated_at   (PK : user_id + video_id)

payment_events  (journal brut des webhooks, pour audit et rejeu)
  id · provider · event_id (unique) · payload (jsonb) · processed_at · created_at
```

### 4.2 Points clés
- **Montants en entiers (XAF)** : pas de décimales, pas d'erreurs d'arrondi.
- **`wallet_transactions` est la source de vérité** ; `wallets` est un cumul qu'on peut toujours recalculer.
- **Délai de sécurité (R-03)** : une vente crée une ligne `SALE` en solde « pending » avec `available_at = paid_at + 7 jours` ; un job quotidien la bascule en solde disponible (`RELEASE`).
- **Index** : `videos(status, published_at)`, `videos(seller_id)`, `orders(provider_reference)`, index de recherche plein texte sur `videos(title, description)` (PostgreSQL `tsvector`).

---

## 5. Flux techniques critiques

### 5.1 Upload et publication d'une vidéo (F-010 à F-016)

1. Le vendeur crée la vidéo (`DRAFT`) avec ses métadonnées.
2. Le serveur génère une **URL pré-signée d'upload multipart** vers le stockage ; le navigateur envoie le fichier directement (reprise possible par morceaux, ex. via **tus** ou S3 multipart).
3. À la fin de l'envoi, le client appelle `POST /videos/:id/complete`. Statut → `PROCESSING`, un job est mis en file.
4. Le **worker** :
   - vérifie le fichier avec `ffprobe` (format, durée, codecs, taille) ;
   - encode en **HLS** à plusieurs qualités (ex. 360p, 480p, 720p) ;
   - génère la miniature si absente et l'extrait de prévisualisation ;
   - supprime ou archive le fichier brut selon la politique de stockage.
5. Statut → `PENDING_REVIEW`. L'admin valide (`PUBLISHED`) ou refuse (`REJECTED` + motif). Le vendeur est notifié par e-mail.

> **Maîtrise des coûts** : limiter à 2 qualités (480p et 720p) en V1 et plafonner taille/durée. Un encodage CPU est lent et coûteux : prévoir une file avec **un seul job d'encodage à la fois** au début.

### 5.2 Achat par Mobile Money (F-030 à F-035)

```
Acheteur        App Next.js           Agrégateur           Opérateur (MTN/Orange)
   │  Acheter       │                      │                       │
   ├───────────────►│ crée order PENDING   │                       │
   │                ├─────────────────────►│ initie le paiement    │
   │                │                      ├──────────────────────►│ demande de validation
   │◄───────────────┤ "Validez sur votre   │                       │ (USSD / appli)
   │   téléphone"   │  téléphone"          │◄──────────────────────┤ confirmation
   │                │◄─────────────────────┤ WEBHOOK (statut)      │
   │                │ vérifie signature,   │                       │
   │                │ re-vérifie via API,  │                       │
   │                │ puis TRANSACTION :   │                       │
   │                │  order → PAID        │                       │
   │                │  crée purchase       │                       │
   │                │  crédite wallet vendeur (pending)             │
   │◄───────────────┤ accès débloqué       │                       │
```

**Règles de robustesse (très importantes)**
- **Ne jamais faire confiance à la redirection du navigateur** : seul le **webhook vérifié** (signature) + une **re-vérification serveur à serveur** de la transaction valident un paiement.
- **Idempotence** : `payment_events.event_id` unique ; si le même webhook arrive deux fois, le second est ignoré.
- **Vérification du montant** : le montant payé doit être égal au `amount_xaf` de la commande.
- **Réconciliation** : un job périodique interroge l'agrégateur pour les commandes `PENDING` de plus de X minutes (webhook perdu) et les met à jour.
- **Expiration** : une commande `PENDING` non payée après 30 min passe en `CANCELLED`.
- Commission calculée **côté serveur** au moment de la commande et stockée (`commission_xaf`), pour qu'un changement de taux n'altère pas l'historique.

### 5.3 Lecture protégée (F-040 à F-043)

1. L'utilisateur ouvre la page de lecture : `GET /api/videos/:id/playback`.
2. Le serveur vérifie : session valide **et** (`purchases` existe **ou** utilisateur = vendeur **ou** admin).
3. Il renvoie une **URL du manifeste HLS signée**, valable ~2 à 4 heures (ou renouvelée toutes les X minutes).
4. Le lecteur (hls.js) charge le manifeste et les segments via le CDN. Les segments sont servis avec des URLs/cookies signés ; le dossier HLS n'est **pas public**.
5. Toutes les ~15 s, le client envoie `PUT /api/videos/:id/progress` (reprise de lecture).

**Limites assumées** : une vidéo diffusée en streaming peut toujours être enregistrée à l'écran. Le but est de bloquer le partage de liens et le téléchargement facile, pas d'atteindre une protection absolue (le DRM est hors périmètre V1). Le **filigrane dynamique** (F-044) est la prochaine étape logique.

### 5.4 Retrait des gains (F-018, F-064)

1. Le vendeur demande un retrait ≤ `available_xaf` et ≥ seuil minimum.
2. Transaction : débit du solde disponible, création du `payout` (`REQUESTED`), ligne `PAYOUT` dans le journal.
3. **V1 : validation manuelle par l'admin** (plus sûr au démarrage), puis envoi du transfert via l'API de décaissement de l'agrégateur ou manuellement.
4. Statut → `PAID` ou `FAILED` (dans ce cas, re-crédit du solde par une ligne `ADJUSTMENT`).

---

## 6. API (aperçu)

Style REST, JSON, préfixe `/api`. Authentification par cookie de session.

### Auth & profil
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/auth/register` | Inscription |
| POST | `/auth/login` · `/auth/logout` | Session |
| POST | `/auth/verify-email` · `/auth/forgot-password` · `/auth/reset-password` | Cycle du compte |
| GET/PATCH | `/me` | Mon profil |

### Catalogue (public)
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/videos?query=&category=&sort=&page=` | Recherche / liste paginée |
| GET | `/videos/:id` | Détail + aperçu |
| GET | `/sellers/:id` | Profil vendeur et ses vidéos |
| GET | `/videos/:id/reviews` | Avis |

### Vendeur
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/seller/videos` | Créer le brouillon |
| POST | `/seller/videos/:id/upload-url` | URL d'upload pré-signée |
| POST | `/seller/videos/:id/complete` | Fin d'upload → traitement |
| PATCH/DELETE | `/seller/videos/:id` | Modifier / dépublier |
| GET | `/seller/dashboard` | Ventes, solde, stats |
| POST | `/seller/payouts` | Demander un retrait |

### Acheteur
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/orders` | Créer une commande + lancer le paiement |
| GET | `/orders/:id` | Statut (polling côté client) |
| GET | `/library` | Mes vidéos achetées |
| GET | `/videos/:id/playback` | URL de lecture signée |
| PUT | `/videos/:id/progress` | Progression |
| POST | `/videos/:id/reviews` · `/videos/:id/report` | Avis / signalement |

### Webhooks & admin
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/webhooks/payments` | Réception des statuts de paiement (signature vérifiée) |
| GET/POST | `/admin/videos/pending` · `/admin/videos/:id/approve` · `/reject` | Modération |
| GET | `/admin/orders` · `/admin/payouts` | Suivi financier |
| POST | `/admin/payouts/:id/mark-paid` | Valider un retrait |
| POST | `/admin/users/:id/suspend` | Suspension |

**Conventions** : pagination (`page`, `limit`), erreurs au format `{ "error": { "code": "...", "message": "..." } }`, validation des entrées avec **Zod**, codes HTTP standards.

---

## 7. Sécurité

| Sujet | Mesure |
|---|---|
| **Mots de passe** | Hachage Argon2id (ou bcrypt coût ≥ 12) |
| **Sessions** | Cookies HttpOnly, Secure, SameSite=Lax ; protection CSRF |
| **Autorisation** | Contrôle systématique côté serveur (propriétaire, acheteur, admin) ; jamais seulement côté client |
| **Entrées** | Validation Zod sur toutes les routes ; requêtes paramétrées via Prisma (anti-injection SQL) ; échappement des contenus affichés (anti-XSS) |
| **Upload** | Types MIME et extensions vérifiés, contrôle réel avec `ffprobe`, taille max, fichiers traités en isolation (worker) |
| **Rate limiting** | Sur login, inscription, mot de passe oublié, création de commande, webhooks |
| **Webhooks** | Vérification de signature + re-vérification API + idempotence |
| **Secrets** | Variables d'environnement, jamais dans le dépôt Git ; rotation des clés |
| **Vidéos** | Bucket privé, URLs signées à courte durée, pas d'URL directe vers le fichier brut |
| **Données perso** | Collecte minimale ; numéros de téléphone protégés ; journalisation sans données sensibles |
| **En-têtes** | CSP, HSTS, X-Content-Type-Options, X-Frame-Options |
| **Sauvegardes** | Sauvegarde PostgreSQL quotidienne chiffrée, test de restauration |
| **Audit** | Journal des actions admin et des mouvements financiers |

---

## 8. Performance et scalabilité

- **Catalogue** : rendu serveur + cache (ISR / Redis) pour les pages populaires ; pagination par curseur.
- **Images** : miniatures redimensionnées et servies en WebP via le CDN.
- **Vidéo** : HLS adaptatif ; segments de 4–6 s ; cache CDN.
- **Recherche** : PostgreSQL full-text au départ ; passage à Meilisearch/Typesense si le catalogue grossit.
- **Évolution** : les workers d'encodage se multiplient horizontalement sans toucher à l'app web.

---

## 9. Déploiement et environnements

| Environnement | Usage |
|---|---|
| **local** | Docker Compose : app, PostgreSQL, Redis, MinIO (S3 local), FFmpeg |
| **staging** | Test avec paiements en **mode sandbox** de l'agrégateur |
| **production** | Domaine HTTPS, base managée ou sauvegardée, workers séparés |

**Pipeline CI/CD (GitHub Actions)** : lint → tests → build → migration Prisma → déploiement.
**Conteneurs** : `web`, `worker`, `postgres`, `redis`.

---

## 10. Stratégie de tests

| Type | Outils | Cible prioritaire |
|---|---|---|
| Unitaires | Vitest | Calcul de commission, règles de solde, droits d'accès |
| Intégration | Vitest + base de test | Flux commande → webhook → bibliothèque ; idempotence des webhooks |
| E2E | Playwright | Inscription, upload, achat (sandbox), lecture |
| Sécurité | Revue OWASP, tests d'autorisation | Accès vidéo sans achat, accès admin |
| Charge | k6 | Catalogue et lecture simultanée |

**Cas critiques à tester absolument**
- Webhook reçu deux fois → un seul achat
- Webhook jamais reçu → réconciliation corrige la commande
- Paiement d'un montant incorrect → refusé
- Accès à `/playback` sans achat → 403
- Deux retraits simultanés → un seul passe (verrou transactionnel)

---

## 11. Observabilité

- **Erreurs** : Sentry (front + back + workers)
- **Logs** : JSON structurés avec identifiant de requête
- **Métriques métier** : commandes créées/payées/échouées, durée d'encodage, taux d'échec des webhooks
- **Alertes** : échec d'encodage, webhooks en erreur, file de jobs bloquée, espace de stockage

---

## 12. Structure du projet (proposition)

```
videomarket/
├─ src/
│  ├─ app/                 # pages et routes API (Next.js App Router)
│  │  ├─ (public)/         # accueil, catalogue, détail vidéo
│  │  ├─ (auth)/           # connexion, inscription
│  │  ├─ dashboard/        # espace vendeur + bibliothèque acheteur
│  │  ├─ admin/            # modération, finances
│  │  └─ api/              # endpoints + webhooks
│  ├─ server/
│  │  ├─ services/         # orders, payments, wallet, videos, payouts
│  │  ├─ providers/        # adaptateur agrégateur de paiement, stockage
│  │  └─ jobs/             # encodage, réconciliation, release des soldes
│  ├─ lib/                 # auth, validation Zod, utilitaires
│  └─ components/          # UI (lecteur, cartes vidéo, formulaires)
├─ prisma/                 # schema.prisma + migrations
├─ worker/                 # processus BullMQ + FFmpeg
├─ docker-compose.yml
└─ .github/workflows/
```

> **Bonne pratique** : cacher l'agrégateur de paiement derrière une interface `PaymentProvider` (initier, vérifier, décaisser). Changer de fournisseur ou ajouter la carte bancaire en V2 ne touchera alors qu'un seul fichier.

---

## 13. Plan technique par étapes (aligné sur le PRD)

| Étape | Contenu | Livrable vérifiable |
|---|---|---|
| **1. Fondations** | Projet, Docker, PostgreSQL, Prisma, CI | Le projet démarre en local et en CI |
| **2. Comptes** | Inscription, connexion, vérification e-mail, profil | Un utilisateur peut se connecter |
| **3. Upload & traitement** | Upload pré-signé, worker FFmpeg, HLS | Une vidéo uploadée est lisible en HLS |
| **4. Catalogue & modération** | Liste, recherche, détail, file admin | Une vidéo validée apparaît au catalogue |
| **5. Paiement** | Intégration sandbox, webhooks, bibliothèque | Un achat sandbox débloque la vidéo |
| **6. Lecture protégée** | URLs signées, contrôle d'accès, reprise | Un non-acheteur est bloqué |
| **7. Gains & retraits** | Wallet, journal, délai de sécurité, payouts | Le vendeur voit son solde et retire |
| **8. Durcissement** | Sécurité, tests E2E, monitoring, CGU | Checklist des critères d'acceptation du PRD validée |

---

## 14. Décisions techniques à confirmer

- [ ] **Pipeline vidéo** : FFmpeg maison *ou* service managé (Mux, Cloudflare Stream, Bunny Stream)
- [ ] **Agrégateur de paiement** (frais, KYC, décaissement automatique ou manuel)
- [ ] **Hébergeur** (VPS vs PaaS) selon le budget mensuel
- [ ] **Taille/durée max** des vidéos et qualités d'encodage
- [ ] **Conservation du fichier brut** après encodage (coût vs possibilité de ré-encoder)
- [ ] **Next.js seul** ou séparation API **NestJS** dès le départ
