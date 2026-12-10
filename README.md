# 🎬 VidéoMarket — Plateforme de Vente & Streaming de Vidéos par Mobile Money

> Conforme aux spécifications fonctionnelles (**PRD.md**) et techniques (**TRD.md**).

**VidéoMarket** est une marketplace vidéo web responsive conçue pour les créateurs et formateurs en Afrique francophone (Cameroun, etc.). Elle permet à tout utilisateur de publier et vendre des vidéos protégées, et aux acheteurs de payer directement via **MTN Mobile Money** et **Orange Money**.

---

## 🚀 Fonctionnalités Implémentées

### 1. 👥 Comptes & Authentification unifiée (PRD 4.1)
* Compte unifié : Chaque utilisateur peut être à la fois acheteur et vendeur.
* Inscription et Connexion par email / mot de passe (hachage sécurisé bcrypt).
* Sessions sécurisées avec cookies HttpOnly et JWT.
* Profils créateurs avec biographie, photo de profil et historique public.

### 2. 📺 Catalogue & Découverte (PRD 4.3)
* Page d'accueil moderne avec mise en avant, badges MTN / Orange Money et design dark moderne.
* Filtrage par catégorie (*Développement & Tech, Design, Business, Cinéma, Musique, Langues*).
* Recherche instantanée par mots-clés (titre, description, tags).
* Fiches vidéos complètes avec durée, langue, bande-annonce / aperçu, détails de l'auteur et avis.

### 3. 💳 Achat & Paiement Mobile Money (PRD 4.4 & TRD 5.2)
* **Intégration MTN MoMo & Orange Money** avec détection de préfixes et simulation USSD en direct (`*126#` / `#150*50#`).
* **Simulateur Sandbox interactif** : Permet de tester en 1 clic la validation ou l'échec de transaction.
* Transactions atomiques :
  * Déblocage définitif et ajout instantané dans **Ma Bibliothèque**.
  * Crédit automatique du solde vendeur (85% du montant).
  * Prélèvement automatique de la commission plateforme (15%).
  * Règle anti-doublon et interdiction d'acheter ses propres vidéos (R-09).

### 4. 🔒 Lecture Protégée & Streaming Adaptatif (PRD 4.5 & TRD 5.3)
* Lecteur vidéo personnalisé haute performance basé sur **HLS.js**.
* Streaming multi-résolution adaptatif (faible consommation de données mobiles).
* **Filigrane dynamique anti-piratage** (PRD F-044) incrustant le nom et l'identifiant de l'acheteur pour dissuader les captures d'écran.
* Reprise automatique de la lecture là où l'utilisateur s'était arrêté (sauvegarde périodique de progression).
* Sélecteur de vitesse de lecture (0.75x, 1x, 1.25x, 1.5x) et contrôle de qualité.

### 5. 💼 Espace Vendeur & Tableau de Bord Financier (PRD 4.2)
* Tableau de bord en temps réel :
  * **Solde disponible** (immédiatement retirable).
  * **Solde en attente** (délai de sécurité de 7 jours selon la règle R-03).
  * Nombre de ventes et chiffre d'affaires cumulé.
* **Formulaire de publication & upload vidéo** :
  * Simulation complète du pipeline : téléversement brut, analyse FFprobe (codecs H.264/AAC), encodage des segments HLS, et soumission en modération.
* **Demande de retrait Mobile Money** :
  * Retrait direct vers MTN MoMo ou Orange Money (minimum 5 000 XAF selon règle R-04).
  * Gestion du statut des demandes (*Demandé, Payé, Rejeté*).

### 6. ⭐ Avis & Notes Acheteurs (PRD 4.6)
* Système d'évaluation de 1 à 5 étoiles et commentaires vérifiés, réservé exclusivement aux acheteurs de la vidéo.

### 7. 🛡️ Administration & Modération (PRD 4.7)
* **File de modération** : Validation (`PUBLISHED`) ou Rejet (`REJECTED`) avec motif des vidéos avant apparition au catalogue.
* **Validation des retraits vendeurs** : Traitement et validation des virements Mobile Money.
* **Indicateurs macro** : Volume global de ventes (GMV), commissions perçues par la plateforme, total reversé aux créateurs.

---

## 🔑 Comptes de Test Pré-configurés

La base de données SQLite embarquée a été initialisée avec des comptes prêts à l'emploi (disponibles également via des boutons d'accès rapide sur `/login`) :

| Rôle | Adresse E-mail | Mot de passe | Description |
|---|---|---|---|
| **Administrateur** | `admin@videomarket.cm` | `Admin1234!` | Accès complet modération (`/admin`) et gestion financière |
| **Vendeur 1** | `daril@creators.cm` | `Creator1234!` | Créateur Tech (Next.js, Flutter), vidéos publiées & solde disponible |
| **Vendeur 2** | `marie@design.cm` | `Creator1234!` | Designer UI/UX (Figma), vidéos en modération |
| **Acheteur** | `buyer@test.cm` | `Buyer1234!` | Acheteur avec vidéos déjà dans sa bibliothèque (`/library`) |

---

## 🛠️ Stack Technique

* **Framework Web & API** : Next.js 15 (App Router, Server & Client Components)
* **Langage** : TypeScript
* **Design & UI** : Tailwind CSS, Lucide Icons
* **Base de Données & ORM** : Prisma ORM avec SQLite (`prisma/dev.db` auto-géré sans dépendance externe, convertible en PostgreSQL selon TRD)
* **Authentification** : Sessions JWT chiffrées & cookies HttpOnly
* **Lecteur Vidéo** : HLS.js avec gestion adaptative du bitrate
* **Paiement** : Module Mobile Money MTN MoMo & Orange Money avec mode sandbox

---

## 💻 Démarrage du Projet

### 1. Lancer le serveur de développement
```bash
npm run dev
```
Ouvrez ensuite [http://localhost:3000](http://localhost:3000) dans votre navigateur.

### 2. Lancer la version de production (déjà compilée)
```bash
npm start
```

### 3. Gestion de la base de données (si modification du schéma)
```bash
# Appliquer les modifications Prisma
npm run db:push

# Ré-initialiser les données de démo
npm run db:seed

# Ouvrir l'interface visuelle Prisma Studio
npm run db:studio
```
