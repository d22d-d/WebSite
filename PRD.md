# PRD — Marketplace de vidéos (nom provisoire : **VidéoMarket**)

| | |
|---|---|
| **Version** | 0.1 (brouillon) |
| **Date** | 21/11/2026 |
| **Auteur** | Daril Nzepang |
| **Statut** | À valider |

---

## 1. Contexte et vision

### 1.1 Problème
Les créateurs de vidéos au Cameroun et en Afrique francophone n'ont pas de moyen simple de vendre leurs vidéos (formations, clips, films, contenus créatifs) et d'être payés localement. Les plateformes internationales sont mal adaptées : paiement par carte bancaire peu répandu, commissions élevées, interface peu localisée.

### 1.2 Vision
Une plateforme web où **tout utilisateur peut créer un compte, publier des vidéos et les vendre**, et où **tout autre utilisateur peut les acheter** et les regarder en streaming protégé. Le paiement se fait en priorité par **Mobile Money** (MTN MoMo, Orange Money).

### 1.3 Objectifs
| # | Objectif | Indicateur de succès |
|---|---|---|
| O1 | Permettre à un utilisateur de devenir vendeur en moins de 5 minutes | Taux de conversion inscription → première vidéo publiée |
| O2 | Permettre un achat en moins de 3 minutes via Mobile Money | Taux de succès des paiements > 90 % |
| O3 | Protéger les vidéos contre le piratage de base | Aucun lien direct permanent vers les fichiers |
| O4 | Générer un revenu via une commission sur chaque vente | Revenu commission mensuel |

### 1.4 Hors périmètre (V1)
- Application mobile native (la V1 est un site web responsive)
- Abonnements récurrents et location temporaire
- Téléchargement des vidéos (V1 = streaming uniquement)
- Live streaming
- Paiement par carte bancaire (prévu en V2)

---

## 2. Utilisateurs cibles (personas)

**Vendeur (créateur)** — Formateur, vidéaste ou étudiant qui veut monétiser ses vidéos. Besoin : publier facilement, suivre ses ventes, être payé en Mobile Money.

**Acheteur** — Personne qui cherche un contenu précis (cours, tutoriel, film). Besoin : trouver, prévisualiser, payer simplement et revoir sa vidéo à tout moment.

**Administrateur** — Équipe de la plateforme. Besoin : modérer les contenus, gérer les litiges, suivre les paiements et reverser les gains.

> Un même compte peut être **à la fois acheteur et vendeur** (un seul type de compte, pas de séparation).

---

## 3. Parcours utilisateurs principaux

### 3.1 Vendeur : publier et vendre
1. Crée un compte, vérifie son e-mail ou son téléphone
2. Complète son profil vendeur (nom public, numéro Mobile Money pour recevoir ses gains)
3. Clique sur « Vendre une vidéo » : téléverse le fichier, ajoute titre, description, catégorie, miniature, prix (XAF), extrait gratuit (optionnel)
4. La vidéo est traitée (encodage), puis soumise à modération
5. Une fois validée, elle est publiée dans le catalogue
6. Il suit ses ventes et son solde dans son tableau de bord, puis demande un retrait

### 3.2 Acheteur : découvrir et acheter
1. Parcourt ou recherche dans le catalogue (catégories, filtres, tri)
2. Ouvre la page d'une vidéo : aperçu/bande-annonce, description, prix, avis, profil du vendeur
3. Clique sur « Acheter » (connexion requise)
4. Choisit MTN MoMo ou Orange Money, saisit son numéro et valide sur son téléphone
5. Reçoit la confirmation ; la vidéo apparaît dans sa **bibliothèque**
6. Regarde la vidéo en streaming, quand il veut (accès définitif)
7. Peut laisser une note et un avis

---

## 4. Exigences fonctionnelles

Priorités : **P0** = indispensable au lancement, **P1** = important, **P2** = plus tard.

### 4.1 Comptes et authentification
| ID | Exigence | Priorité |
|---|---|---|
| F-001 | Inscription par e-mail + mot de passe | P0 |
| F-002 | Vérification de l'e-mail (lien) | P0 |
| F-003 | Connexion, déconnexion, mot de passe oublié | P0 |
| F-004 | Connexion via Google | P1 |
| F-005 | Profil public (nom, photo, bio) modifiable | P0 |
| F-006 | Vérification par numéro de téléphone (OTP SMS) | P1 |
| F-007 | Suppression du compte | P1 |

### 4.2 Espace vendeur
| ID | Exigence | Priorité |
|---|---|---|
| F-010 | Téléversement de vidéo avec barre de progression et reprise en cas de coupure | P0 |
| F-011 | Formats acceptés : MP4, MOV, MKV, WebM ; taille max à définir (ex. 2 Go) | P0 |
| F-012 | Métadonnées : titre, description, catégorie, tags, langue, prix en XAF | P0 |
| F-013 | Miniature personnalisée (ou générée automatiquement) | P0 |
| F-014 | Extrait/bande-annonce gratuit (premières secondes ou segment choisi) | P1 |
| F-015 | Statut de la vidéo : brouillon, en traitement, en modération, publiée, refusée, retirée | P0 |
| F-016 | Modifier prix, titre, description ; dépublier une vidéo | P0 |
| F-017 | Tableau de bord : ventes, revenus, solde disponible, vues | P0 |
| F-018 | Demande de retrait des gains vers Mobile Money | P0 |
| F-019 | Réponse aux avis | P2 |

### 4.3 Catalogue et découverte
| ID | Exigence | Priorité |
|---|---|---|
| F-020 | Page d'accueil : nouveautés, populaires, catégories | P0 |
| F-021 | Recherche texte (titre, description, tags) | P0 |
| F-022 | Filtres : catégorie, prix, langue, note ; tri : récent, populaire, prix | P0 |
| F-023 | Page détail d'une vidéo avec aperçu | P0 |
| F-024 | Page publique d'un vendeur | P1 |
| F-025 | Recommandations de vidéos similaires | P2 |

### 4.4 Achat et paiement
| ID | Exigence | Priorité |
|---|---|---|
| F-030 | Paiement par Mobile Money (MTN MoMo, Orange Money) via un agrégateur | P0 |
| F-031 | Une vidéo achetée est ajoutée définitivement à la bibliothèque de l'acheteur | P0 |
| F-032 | Un utilisateur ne peut pas acheter deux fois la même vidéo ni sa propre vidéo | P0 |
| F-033 | Reçu / confirmation par e-mail | P1 |
| F-034 | Historique des achats | P0 |
| F-035 | Gestion des paiements échoués ou en attente (relance, statut clair) | P0 |
| F-036 | Panier multi-vidéos | P2 |
| F-037 | Paiement par carte bancaire | P2 |
| F-038 | Codes promo | P2 |

### 4.5 Lecture (streaming protégé)
| ID | Exigence | Priorité |
|---|---|---|
| F-040 | Lecture en streaming adaptatif (la qualité s'ajuste au débit, important pour les connexions mobiles) | P0 |
| F-041 | Accès réservé aux acheteurs de la vidéo et à son vendeur | P0 |
| F-042 | Liens de lecture temporaires (expiration courte), jamais de lien direct permanent | P0 |
| F-043 | Reprise de lecture là où l'utilisateur s'est arrêté | P1 |
| F-044 | Filigrane dynamique (identifiant de l'acheteur) pour dissuader le partage | P2 |

### 4.6 Avis et notes
| ID | Exigence | Priorité |
|---|---|---|
| F-050 | Note de 1 à 5 et commentaire, uniquement par un acheteur de la vidéo | P1 |

### 4.7 Administration et modération
| ID | Exigence | Priorité |
|---|---|---|
| F-060 | File de modération : valider ou refuser une vidéo avec motif | P0 |
| F-061 | Signalement d'un contenu par les utilisateurs | P1 |
| F-062 | Suspension d'un compte ou retrait d'une vidéo | P0 |
| F-063 | Suivi des transactions, remboursements manuels, litiges | P0 |
| F-064 | Gestion des retraits vendeurs (validation, statut) | P0 |
| F-065 | Configuration de la commission et des catégories | P1 |
| F-066 | Statistiques globales (utilisateurs, ventes, revenus) | P1 |

### 4.8 Notifications
| ID | Exigence | Priorité |
|---|---|---|
| F-070 | E-mails transactionnels : inscription, achat, vente réalisée, vidéo validée/refusée, retrait | P0 |
| F-071 | Notifications dans l'application | P2 |

---

## 5. Règles métier

| ID | Règle |
|---|---|
| R-01 | Devise unique en V1 : **XAF (FCFA)**. Prix minimum : à définir (ex. 500 XAF) |
| R-02 | **Commission plateforme** : pourcentage prélevé sur chaque vente (ex. 15 %, à décider). Le vendeur reçoit le reste |
| R-03 | Le gain du vendeur est **crédité dans son solde** après paiement confirmé ; il devient **retirable après un délai de sécurité** (ex. 7 jours) pour couvrir litiges et remboursements |
| R-04 | Montant minimum de retrait : à définir (ex. 5 000 XAF) |
| R-05 | Une vidéo doit être **validée par la modération** avant publication |
| R-06 | Le vendeur certifie détenir les droits sur la vidéo ; contenu illégal, pornographique ou piraté interdit (voir CGU) |
| R-07 | Une vidéo retirée par le vendeur reste accessible aux personnes qui l'ont déjà achetée (à confirmer) |
| R-08 | Remboursement : cas par cas, géré par l'administrateur (ex. vidéo non conforme ou inaccessible) |
| R-09 | Un vendeur ne peut pas acheter ses propres vidéos |

---

## 6. Exigences non fonctionnelles

| Catégorie | Exigence |
|---|---|
| **Performance** | Pages catalogue < 2 s sur une connexion 3G/4G ; démarrage de la lecture < 4 s |
| **Disponibilité** | 99 % mensuel visé en V1 |
| **Sécurité** | HTTPS partout, mots de passe hachés, protection contre les attaques courantes (OWASP Top 10), vidéos jamais exposées par lien permanent |
| **Compatibilité** | Navigateurs récents (Chrome, Firefox, Safari, Edge) ; **mobile-first** (la majorité des utilisateurs sont sur téléphone) |
| **Accessibilité / langue** | Interface en **français** (anglais en V2) |
| **Légal** | CGU, politique de confidentialité, conformité aux lois camerounaises sur les données personnelles et le commerce électronique |
| **Évolutivité** | Architecture capable de passer de quelques centaines à plusieurs milliers d'utilisateurs sans refonte |
| **Coûts** | Stockage et bande passante vidéo maîtrisés (point critique : voir TRD) |

---

## 7. Risques et points ouverts

| Risque / question | Impact | Piste |
|---|---|---|
| **Coût de stockage et de diffusion vidéo** | Élevé | Limiter la taille/durée en V1, stockage objet sans frais de sortie, encodage maîtrisé |
| **Piratage / partage des vidéos achetées** | Moyen | Liens temporaires, streaming HLS, filigrane en V2 (aucune protection n'est absolue) |
| **Contenu illégal ou protégé par droit d'auteur** | Élevé | Modération avant publication, signalement, CGU claires, retrait rapide |
| **Fiabilité des paiements Mobile Money** (délais, échecs) | Élevé | Webhooks + vérification serveur, statut « en attente », réconciliation |
| **Cadre légal des paiements** (agrément, KYC vendeurs) | Élevé | S'appuyer sur un agrégateur déjà agréé ; vérifier les exigences KYC à l'activation |
| **Problème de démarrage** (peu de vidéos = peu d'acheteurs) | Élevé | Recruter un petit groupe de créateurs avant le lancement public |

### Décisions à prendre
- [ ] Nom définitif de la plateforme
- [ ] Taux de commission, prix minimum, seuil et délai de retrait
- [ ] Taille et durée maximales des vidéos
- [ ] Sort d'une vidéo retirée pour ses anciens acheteurs (R-07)
- [ ] Choix de l'agrégateur de paiement

---

## 8. Plan de livraison

| Phase | Contenu | Durée indicative |
|---|---|---|
| **MVP (V1)** | Tous les éléments P0 : comptes, upload, modération, catalogue, achat Mobile Money, streaming protégé, retrait vendeur, admin de base | 10 à 14 semaines |
| **V1.1** | Éléments P1 : connexion Google, avis, page vendeur, signalement, e-mails enrichis, reprise de lecture | 4 à 6 semaines |
| **V2** | Éléments P2 : carte bancaire, panier, codes promo, filigrane, anglais, recommandations | À planifier |

*(Durées données à titre indicatif pour une petite équipe ; à ajuster selon ta disponibilité.)*

---

## 9. Critères d'acceptation du MVP

- [ ] Un utilisateur peut créer un compte, publier une vidéo et la voir passer en statut « publiée » après modération
- [ ] Un autre utilisateur peut trouver cette vidéo, la payer par Mobile Money et la regarder
- [ ] Le vendeur voit la vente et son solde dans son tableau de bord, et peut demander un retrait
- [ ] Un utilisateur n'ayant pas acheté la vidéo ne peut pas la lire, même en copiant une URL
- [ ] Un paiement échoué ou annulé n'accorde aucun accès et n'est pas compté comme une vente
- [ ] L'administrateur peut valider/refuser une vidéo et suivre toutes les transactions
