# PANAMA MARITIME TRAINING SERVICES (PMTS)

Site web d'une école de formation maritime du Panama (cours STCW / MLC), réalisé pour un client externe.
Le **site public est en anglais** (depuis le 2026-11-02, anglais britannique comme le catalogue : « Specialised », « programme »). L'espace d'administration `/admin` reste **en français** (outil interne du personnel). Le code (identifiants, types) est en anglais ; les commentaires de code et ce fichier sont en français.

- Production : https://maritime-training-app.web.app (Firebase Hosting)
- Dépôt : https://github.com/benaja-bendo/maritime-training — **public**
- Projet Firebase : `maritime-training-app` (console : https://console.firebase.google.com/project/maritime-training-app), formule gratuite Spark
- Domaine personnalisé : **`p-mts.online`** (`www` redirige dessus) ; canonique, sitemap, robots et `og:image` pointent dessus. Ne pas brancher de domaine reprenant le nom d'un autre organisme (`panamamaritimetraining.co` retiré de Hosting le 2026-11-30).
- E-mail : aucune adresse affichée sur le site (`SITE.emails` vide, demande du client) ; l'adresse `contact.admin@…` sert sur les certificats.

## Stack

Vite 7 · React 18 · TypeScript · Tailwind CSS 3 · React Router 7 · lucide-react · Firebase (Hosting + Firestore).
Pas de tests automatisés pour le moment.

## Commandes

```bash
npm run dev         # serveur de développement
npm run typecheck   # tsc sans émission
npm run lint        # ESLint
npm run build       # build de production dans dist/
npm run deploy      # build + firebase deploy --only hosting
firebase deploy --only firestore:rules   # publier firestore.rules
```

Avant de livrer un changement : `typecheck`, `lint` et `build` doivent passer.

Mise en route sur un nouveau poste : `npm ci`, puis créer `.env` à partir de `.env.example`
(valeurs : `firebase apps:sdkconfig WEB 1:797540641529:web:ae1a42e0c039b951531028`). Sans `.env`,
le site fonctionne mais l'inscription répond « not available yet ».

## Structure

- `src/App.tsx` : routes (`/`, `/about`, `/courses`, `/courses/:id`, `/register`, `/verification`, `/volunteers`, `/contact`). Les anciennes adresses françaises (`/a-propos`, `/formations`, `/formations/:id`, `/inscription`, `/volontaires`) redirigent vers les nouvelles, query string conservée (liens déjà partagés). La page d'inscription lit `?course=<id>` et, pour les anciens liens, `?cours=<id>`.
- `src/pages/` : une page par route. `src/components/` : Header, Footer, Hero, Layout, ScrollToTop. Le contenu de `AboutPage` et `ContactPage` (textes du client) est en tête de fichier, sous forme de tableaux.
- `src/components/LogoMark.tsx` : écusson du logo (`public/logo-mark-sm.webp`), utilisé dans l'en-tête, le pied de page et l'administration. Le nom reste écrit en texte à côté (net à toute taille, lisible par les lecteurs d'écran).
- `design/` : logo du client (`logo-source.jpg`, fichier JPEG 1536×1024 reçu le 2026-10-29), script `build-logo.py` qui le détoure (fond bleu nuit rendu transparent, bords reconstitués sans liseré) et produit `public/logo-mark-sm.webp`, `public/icon-*.png`, `public/favicon.ico`, `public/og-image.jpg` et les maîtres transparents `design/logo-mark.png` et `design/logo-complet.png`. Relancer `python3 design/build-logo.py` (Pillow, NumPy, SciPy) si le client envoie un meilleur fichier, de préférence un SVG.
- `src/config/site.ts` : **nom, pays, slogan, adresse, horaires, téléphone, WhatsApp, e-mail, instructions de paiement**. Un champ à `null` n'est pas affiché (en-tête de page Contact, pied de page).
- `src/lib/data.ts` : **seul point d'accès aux données**. Les pages n'importent rien d'autre pour lire ou écrire.
- `src/lib/pricing.ts` : taux d'avance (`DEPOSIT_RATE`), pack BST (`BST_PACK`), calcul en centimes, format USD.
- `src/lib/format.ts` : durées en anglais (point décimal, « 0.5 days », « 1 day », « 13.25 h »). À utiliser pour tout affichage de durée.
- `src/lib/verification.ts` : normalisation des numéros, clé de recherche (SHA-256), statut d'un certificat (valide / expiré / révoqué).
- `src/lib/certificates.ts` (règles de publication, sans Firebase), `src/lib/csv-import.ts` (lecture et contrôle d'un CSV), `src/lib/admin-data.ts` et `src/lib/auth.ts` (accès Firestore et connexion de l'administration).
- `src/pages/admin/` : espace d'administration, chargé à part (`/admin`). `public/modele-certificats.csv` : modèle d'import.
- `src/lib/image.ts` : traitement de la photo d'identité. `src/lib/countries.ts` : liste des pays (français, Panama en tête).
- `src/lib/firebase.ts` : initialisation Firebase, chargée à la demande (import dynamique) pour ne pas alourdir les autres pages.
- `src/data/courses.ts` : **liste d'origine** des 63 formations (51 STCW/MLC de la liste du client + 12 formations offshore et spécialisées, `framework: 'industry'`). Depuis le 2026-10-29 le catalogue vivant est dans Firestore (`catalog/courses`, modifié depuis `/admin` > Formations) : ce fichier ne sert plus que de **secours** (base vide, hors ligne) et d'amorce (la première modification depuis `/admin` enregistre toute la liste). `src/lib/catalog.ts` lit le catalogue (API REST de Firestore, sans charger le SDK Firebase, une requête par visite). `src/data/positions.ts` : 22 fonctions à bord et leurs formations (non versionné jusqu'au 2026-11-02 : le `.gitignore` ignorait tout dossier `data/` ; il n'ignore plus que `/data/` à la racine).
- `src/types/index.ts` : modèles. `firestore.rules` : règles de sécurité Firestore.
- `src/index.css` : classes utilitaires du design (`container-app`, `btn-primary`, `btn-secondary`, `card`, `input-field`, `section-label`, `gold-rule`).

## Conventions

- Importer avec l'alias `@/` (= `src/`), pas de chemins relatifs profonds.
- Icônes : `lucide-react` uniquement. Ne pas ajouter de dépendance UI sans raison.
- Style : Tailwind + les classes de `src/index.css`. Palette : fond `#0b1b30`, bandeaux `#172f4e`, bordures `#294769`, accent or `#e1b936` (hover `#f0cc58`). Sur fond sombre, libellés en `text-slate-200`.
- Dans le texte JSX, écrire les apostrophes typographiques directement (`’`). La séquence d'échappement unicode n'y est **pas** interprétée et s'afficherait telle quelle (bug déjà corrigé une fois).
- Textes et messages d'erreur du site public en anglais (pas de système d'internationalisation : les textes sont écrits dans les pages). Monnaie : dollar américain (USD), devise du Panama, affichée « USD 1,380.00 ».
- Le nom de l'organisme vient de `SITE.name`, sauf dans l'en-tête et le pied de page où il est écrit sur deux lignes.

## Inscription en ligne (`/register`)

Parcours voulu par le client : le candidat remplit le formulaire (nom, prénoms, e-mail, **date de naissance obligatoire**, nationalité, CNI **ou** passeport + numéro, photo d'identité, copie facultative de la pièce, choix des formations). Le prix de chaque formation s'affiche à la sélection, avec le total, l'**avance** (`DEPOSIT_RATE`) et le **solde**. L'inscription n'est finalisée qu'après paiement de l'avance ; le solde est payé après la formation, pour recevoir les documents.

- **Fonction à bord** (étape 3, facultative) : le candidat choisit son poste ; les formations correspondantes sont cochées (en tête de liste, marquées « Recommended for your role »), il peut en retirer ou en ajouter. Changer de fonction remplace les formations de l'ancienne fonction mais garde celles que le candidat a cochées lui-même. Certaines formations sont proposées « Depending on your situation » (non cochées). Les titres et licences délivrés hors de nos formations (brevet d'officier, licence de pilotage...) sont rappelés au candidat sans être vendus (`prerequisites`). Tant qu'une formation n'a pas de prix, le total et l'avance ne sont pas calculés (« Price to be confirmed ») : 8 fonctions sont concernées (foreur, gréeur, grutier, pilote ROV, DPO, cuisinier, officier mécanicien, ETO, opérateur radio). Le libellé choisi est stocké dans `position` (≤ 100 caractères, champ optionnel des règles) et affiché dans l'administration. Pour modifier une fonction : `src/data/positions.ts` (référence = numéro IMO, ou début du nom pour les formations sans numéro).
- `submitRegistration` crée un document `registrations/PMTS-XXXXXXXX` (référence aléatoire, affichée au candidat) avec `status: 'pending_deposit'`.
- Les montants stockés (`quote_total_usd`, `quote_deposit_usd`, `quote_discount_usd`) sont **indicatifs** : le personnel recalcule à partir des tarifs en vigueur. `quote_discount_usd` est optionnel dans les règles (compatibilité avec les anciennes pages ouvertes).
- **Tarifs** : liste fournie par le client le 2026-10-28, appliquée à 49 formations (`price_usd` : liste d'origine dans `src/data/courses.ts`, modifiable ensuite dans `/admin` > Formations). **Complete BST Pack** (`BST_PACK.label`) à 395 USD (1.13 + 1.19 + 1.20 + 1.21, soit 440 USD à l'unité) : remise automatique quand les quatre sont cochées, bouton « Add the pack » sur la page d'inscription. Le pack n'est pas une formation du catalogue.
- **Copie de la pièce** (2026-11-12, `id_document_data_url`, facultative) : PDF ≤ 500 Ko, ou image réduite en JPEG (≤ 500 Ko) dans le navigateur, stockée en base64 dans le document (limite Firestore 1 Mo, photo comprise ; Cloud Storage exige Blaze). Visible et téléchargeable dans `/admin` > Inscriptions. La liste des inscriptions charge ces fichiers : à surveiller si le volume augmente.
- **Photo** : recadrée en 420×540 (35×45 mm) et compressée en JPEG dans le navigateur, stockée en base64 dans le document (champ `photo_data_url`). Choix fait pour rester sur la formule gratuite, car Cloud Storage exige la formule Blaze. À revoir si le volume augmente.
- **Sécurité** (`firestore.rules`) : le public peut **créer** un dossier (forme et tailles validées), jamais le lire, le modifier ni le supprimer. Tout le reste est fermé. Vérifié depuis l'extérieur : lecture, liste, modification, suppression et écriture hors schéma renvoient 403.
- Le personnel consulte et traite les dossiers dans l'espace `/admin` (onglet Inscriptions) ou dans la console Firebase (Firestore > `registrations`). Pas encore de notification par e-mail.
- Pas de paiement en ligne : l'écran de confirmation dit que les modalités seront communiquées par l'équipe, sauf si `SITE.paymentInstructions` est renseigné.
- Recommandé avant une large diffusion : activer **App Check** (anti-abus) sur Firestore.

## Lien personnel par certificat (`/certificate/<jeton>`)

Depuis le 2026-11-30 (demande du client), la recherche publique `/verification` est **retirée** (redirige vers l'accueil). À la publication, chaque certificat reçoit un jeton aléatoire de 24 caractères (`link_token`) et un document public `certificate_links/{jeton}` : nom, numéro de pièce **masqué** (`••••` + 4 derniers caractères, jamais le numéro complet), n° de certificat, formation, date de délivrance. Écrit dans le même lot que le journal ; supprimé à la révocation ou à la suppression (le lien affiche alors « Certificate not found »). Lecture d'un document précis seulement (pas de liste). Dans `/admin` > Certificats : lien affiché avec « Copier le lien », et « Générer les liens manquants » pour les certificats publiés avant cette fonction. La page porte le nom complet de l'école (ne pas imiter la page de vérification d'un autre organisme). Ce qui suit décrit l'ancienne recherche, dont les données (`students`, `certificate_keys`) restent écrites.

## Vérification des certificats (`/verification`, retirée le 2026-11-30)

Trois méthodes de recherche (depuis le 2026-11-12) : **numéro de certificat**, numéro de carte d'identité, numéro de passeport (l'identifiant étudiant n'est plus proposé). Par numéro de certificat, seul le certificat portant ce numéro est affiché (les 4 modules pour un BST) ; par pièce d'identité ou passeport, tous les cours de la personne. Le résultat affiche le **nom, la photo d'identité** (approuvée par le client le 2026-11-12, copiée dans le document public `students` à chaque enregistrement depuis `/admin`) et les formations suivies, chacune avec son statut : **Valid** (« en cours de validité », jusqu'à sa date d'échéance incluse, ou sans échéance), **Expired** (échéance dépassée, à la date du jour au Panama) (les certificats **révoqués ne sont plus affichés** au public, demande du client : ils ne sont plus publiés dans `students` ni indexés, et une personne sans certificat valide ou expiré est « introuvable »). Dates affichées « 1 November 2026 ». Ni date de naissance, ni nationalité, ni numéro de pièce ne sont affichés. **Risque connu** : les numéros de certificat sont séquentiels (`PMTS-AAAA-MM-NNNNN`, départ 43289), donc énumérables, et ouvrent désormais une photo : à traiter avec App Check ou des numéros aléatoires. Les dossiers enregistrés avant le 2026-11-12 n'ont ni photo publique ni clé « numéro de certificat » tant qu'ils ne sont pas ré-enregistrés dans `/admin`.

**Modèle Firestore** : le public ne peut lire qu'UN document précis, jamais lister ; l'écriture est réservée au personnel (voir ci-dessous).
- `certificate_keys/{sha256}` → `{ student_id, audit_id }`. La clé est l'empreinte de `méthode:numéro normalisé` (majuscules, sans accents, espaces ni tirets : « 8-123-456 » = « 8123456 »). Aucun numéro en clair.
- `students/{id aléatoire}` → version **publique** : `student_code, full_name, certificates[]` (certificats publiés ou révoqués seulement).
- `admin_students/{id}` → dossier de **travail** du personnel : brouillons, numéros de pièce, notes. Jamais public.
- `site_status/verification` → `{ open: true }`, écrit à la première publication. **Tant qu'il est absent, la page affiche « Opening soon »** : une base vide répondrait « aucun dossier » à de vrais diplômés.

**Limites connues** : un numéro de pièce ou un identifiant fonctionne comme un mot de passe faible. Sans serveur, rien ne limite le nombre d'essais. Les identifiants générés (`STU-` + 8 caractères aléatoires) résistent, pas des numéros de carte prévisibles. À renforcer avec **App Check** avant une large diffusion. Les données élèves de l'ancien prototype ne sont pas migrées.

## Espace d'administration (`/admin`)

Page interne (non liée depuis le site, `noindex`), chargée à part. Onglets : **Certificats**, **Formations**, **Inscriptions**, **Messages**, **Journal**.

**Accès** : connexion Google. Un compte n'entre que si son e-mail (vérifié, en minuscules) est l'identifiant d'un document de la collection `admins`, créé **à la main** dans la console Firebase (Firestore > `admins` > nouveau document, ID = e-mail). Les règles Firestore font foi (fonction `isAdmin`), pas l'interface.

**Cycle d'un certificat** (non négociable, voulu pour que le portail ne confirme que des formations réellement suivies) :
- `brouillon` : invisible du public. Saisie libre, import CSV, ajout depuis le catalogue.
- `publié` : visible dans la vérification. Exige : n° de certificat, date d'obtention, début et fin de session, mode (présentiel / en ligne / mixte), résultat « réussi », évaluateur, et des dates cohérentes (pas dans le futur). Depuis le 2026-11-12 (demande du client), un certificat publié **reste modifiable** (mêmes contrôles qu'à la publication) et **supprimable** (confirmation, retrait immédiat du portail) ; chaque modification ou suppression est inscrite au journal (`MODIFICATION…`, `SUPPRESSION…`). Seul un certificat révoqué ne change plus. **BST** : l'ajout de « Basic Safety Training (BST) » crée ses 4 modules (1.13, 1.19, 1.20, 1.21) avec **un seul numéro de certificat partagé** et le champ `bundle` ; le portail les affiche ensemble sous ce numéro.
- `révoqué` : exige un motif ; la vérification publique l'affiche « Révoqué ». Une erreur se corrige en révoquant puis en créant un nouveau certificat.

**Formations** (catalogue modifiable) : tableau avec, par formation, visibilité sur le site, durée (jours, heures) et **prix** modifiables sur place ; clic sur le nom pour changer nom, catégorie, n° IMO, image, mention « hors STCW/MLC » ; bouton « Ajouter une formation ». Aucune suppression : décocher « Visible » masque la formation du site (catalogue et inscription) tout en gardant les dossiers existants cohérents. Les formations sans prix sont filtrables. Modèle : **un seul document** `catalog/courses` (`courses[]`, `version`, `updated_at`, `audit_id`), lisible par tout le monde (une lecture par visite, pour rester dans le quota gratuit), écrit seulement par un administrateur, avec `version = ancienne + 1` (deux administrateurs ne s'écrasent pas : le second voit « modifié par quelqu'un d'autre ») et une entrée `audit_log` dans la même transaction (les règles l'exigent). Tant que le document n'existe pas, le site affiche `src/data/courses.ts`. **Après la première modification, le fichier n'est plus la référence** : ne pas y changer un prix en s'attendant à voir le site bouger. Le **prix du pack BST** (`BST_PACK`) et le **taux d'avance** (`DEPOSIT_RATE`) restent dans `src/lib/pricing.ts`. Le nom et le n° IMO servent de repère aux fonctions de `src/data/positions.ts` : renommer une formation peut la détacher d'une fonction.

**Images de formations** : onglet Certificats > « Images des formations » (une photo pour une ou plusieurs formations sans image, recadrée 3:2 et allégée à ~45 Ko, stockée en data URL dans `catalog/courses`) ou, dans l'onglet Formations, une adresse https://. Les data URLs comptent dans la limite de 1 Mo du document catalogue.

**Journal** : toute écriture sur un dossier ou une inscription est accompagnée, dans le même lot, d'une entrée `audit_log` (qui, quand, quoi). Les règles l'exigent (`existsAfter`) ; le journal est en ajout seul, ni modifiable ni supprimable depuis le site.

**Import CSV** (dans l'onglet Certificats, modèle `public/modele-certificats.csv`) : une ligne par certificat, dates AAAA-MM-JJ ou JJ/MM/AAAA, séparateur virgule ou point-virgule (Excel), colonnes `student_code, full_name, national_id, passport, course_name, imo_number, certificate_number, completed_on, valid_until, session_start, session_end, mode, result, assessor`. Tout est contrôlé avant écriture, regroupé par personne (identifiants communs), importé **en brouillon**, relançable sans doublon ; un certificat publié n'est jamais modifié par un import. Plus de script Node ni de clé de compte de service.

**Inscriptions** : statut (en attente d'avance, avance payée, en formation, solde à régler, terminée, annulée), montants et dates reçus, notes ; photo et pièce visibles. **Messages** : à traiter / traité.

**Mise en service en production** (faite le 2026-10-29) : la connexion **Google** est activée par `firebase.json` (section `auth`, déployée avec `firebase deploy --only auth`, e-mail d'assistance : celui du propriétaire du projet). Le premier administrateur est `loncleodiala@gmail.com` (document `admins/loncleodiala@gmail.com`, champ `role: "admin"`, créé dans la console Firestore). Pour ajouter un administrateur : créer `admins/<e-mail en minuscules>` de la même façon. Pour en retirer un : supprimer son document. **Quand un nom de domaine sera branché**, l'ajouter dans la console Firebase > Authentication > Paramètres > Domaines autorisés, sinon la connexion échouera (`auth/unauthorized-domain`). Un `auth/configuration-not-found` signifie que l'authentification n'est pas initialisée sur le projet.

**Tester sans toucher à la production** (Java requis) : `firebase emulators:start --only auth,firestore`, puis `VITE_FIRESTORE_EMULATOR=127.0.0.1:8080 VITE_AUTH_EMULATOR=127.0.0.1:9099 npm run dev`. Créer un administrateur de test : `curl -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' -d '{"fields":{"role":{"stringValue":"test"}}}' "http://127.0.0.1:8080/v1/projects/maritime-training-app/databases/(default)/documents/admins/admin@example.com"`. En mode émulateur seulement, `window.__signInAs('admin@example.com')` ouvre une session sans fenêtre Google. Le serveur de dev charge lentement dans certains Chrome (milliers de fichiers d'icônes) ; le navigateur intégré s'en sort.

**Limites** : pas de notification par e-mail (le personnel consulte l'espace) ni de paiement en ligne (Firebase Blaze requis pour des fonctions serveur) ; la liste des inscriptions charge les photos (200 au plus) ; la sécurité repose sur les règles Firestore et sur le contrôle d'accès à la console du projet (quiconque y est propriétaire peut tout modifier, journal compris).

## Données : état actuel

| Fonction (`src/lib/data.ts`) | État |
| --- | --- |
| `getCourses`, `getCourse`, `getAllCourses` | Lisent le catalogue Firestore `catalog/courses` par l'API REST (`src/lib/catalog.ts`), `src/data/courses.ts` en secours |
| `submitRegistration` (page Inscription) | **Branché sur Firestore** (`registrations`) |
| `submitContactMessage` (page Contact) | **Branché sur Firestore** (`contact_messages`, même principe : création seule, lecture par le personnel dans la console) |
| `findStudent`, `isVerificationOpen` (page Vérification) | **Branché sur Firestore** (`certificate_keys`, `students`, `site_status`) |
| `submitVolunteer` (page Volontaires) | Lève `ServiceUnavailableError` : pas encore branché |

`submitVolunteer` affiche volontairement « Volunteer applications cannot be submitted yet. ». Ne pas la faire répondre « envoyé » sans backend. Pour la brancher : remplacer le corps de la fonction (signature et page inchangées) et ajouter la collection dans `firestore.rules`.

## Dépôt public : règles strictes

- Aucun secret ni fichier `.env` dans git (seul `.env.example` est versionné).
- **Jamais de données personnelles réelles** (noms, dates de naissance, photos, numéros de pièce d'identité, e-mails) dans le dépôt, y compris en jeu de test. Elles vivent uniquement dans Firestore.
- Un test de bout en bout écrit dans la vraie base : utiliser des données manifestement fictives et **supprimer le dossier de test** ensuite (`firebase firestore:delete /registrations/<REF> --force`, puis vérifier dans la console, la commande est silencieuse).
- Les clés web Firebase ne sont pas des secrets : la protection des données repose sur les règles Firestore. Toute modification de `firestore.rules` doit être testée depuis l'extérieur avant publication.

## Déploiement

Le CLI Firebase est installé et connecté sur le poste du développeur. `firebase.json` envoie toutes les URL vers `index.html` (routage côté client) et met en cache long **seulement** les fichiers hachés de `/assets` : les pages HTML sont en `no-cache`, sinon un navigateur garde l'ancienne version jusqu'à une heure après un déploiement (constaté le 2026-10-29). Après une mise en ligne, un navigateur qui avait déjà une ancienne page en cache peut encore avoir besoin d'un rechargement forcé (Cmd+Maj+R) une seule fois. `npm run deploy` ne publie que Hosting : les règles Firestore se publient à part.

### Déploiement automatique

Un `git push` sur `main` déclenche `.github/workflows/deploy.yml` (GitHub Actions) : `npm ci`, `npm run typecheck`, `npm run build`, puis déploiement Hosting sur le canal `live` de `maritime-training-app`. Le build lit la config web Firebase dans les **variables** du dépôt GitHub (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) et le déploiement utilise le secret `FIREBASE_SERVICE_ACCOUNT_MARITIME_TRAINING_APP`. Les règles Firestore **ne sont pas** publiées par ce workflow : `firebase deploy --only firestore:rules` à la main, après test.

## À confirmer avec le client

- **Logo** : fichier reçu en JPEG (1536×1024) sur fond bleu nuit, détouré à partir de cette image : l'écusson ne dépasse pas 507×590 px, il est net jusqu'à environ 110 px de haut sur écran à haute densité, au-delà il faudra l'original vectoriel (SVG/AI/PDF). À 16 px (onglet du navigateur) l'écusson se réduit à une pastille colorée reconnaissable, pas lisible dans le détail. Le client doit aussi confirmer qu'il autorise l'usage de son logo dans cette démonstration.
- **Fonctions à bord** : la liste vient d'un message du client (fonctions et formations requises). Lecture appliquée : « A & B » = les deux formations cochées ; « A / B » = A cochée, B proposée « selon votre cas » (ex. Medical First Aid / Medical Care pour l'officier HSE, Ordinary Seaman / Rating Forming Part of Navigational Watch pour le matelot débutant) ; « Dangerous, Hazardous And Harmful Cargoes (si pétrolier) » proposée mais non cochée pour le peintre. À valider avec lui. Ne sont pas des formations mais des titres (donc pas au catalogue, seulement rappelés) : brevet d'officier STCW, brevet de capitaine au long cours, licence locale de pilotage portuaire, DP Operator Certificate.

- **« Able Seafare Deck » et « Able Seafarer Engine »** : le client a répondu que ce ne sont pas des doublons de « Rating as Able Seafarer for Deck / Engine » et a envoyé 450 USD « pour compléter » (message relayé le 2026-10-29, lu comme 450 USD pour chacune des deux formations restées sans prix). À reconfirmer si besoin. Le catalogue compte désormais 63 formations (voir plus bas), les textes « plus de 50 » restent exacts.
- **12 formations ajoutées sans prix ni durée** (2026-10-29, `framework: 'industry'`, à renseigner à mesure que le client répond) : BOSIET with EBS / CA-EBS, MIST, HUET, IWCF / IADC Well Control (niveau 3 ou 4), Banksman & Rigger Level 1 / 2, Offshore Crane Operator Stage 2 / 3, High Voltage Safety Course, Food Safety & Hygiene / HACCP, IMCA ROV Pilot Technician Grade 2 / 1, NI DP Basic / Induction, NI DP Advanced / Simulator, CAA Offshore Radio Operator. Noms repris de la liste du client, à faire confirmer (niveaux, intitulés exacts). Aucune n'a de n° IMO. Pour chacune : prix, durées et idéalement image, à saisir dans `/admin` > Formations (filtre « Sans prix »). Ces cours sont délivrés selon des organismes de référence différents (OPITO, IWCF, IMCA, Nautical Institute, CAA) : **faire documenter** les agréments avant toute mise en ligne publique, comme pour l'accréditation AMP.
- **Taux d'avance** : le client a dit « 45, voire 50 % ». `DEPOSIT_RATE` est à 0,5 dans `src/lib/pricing.ts`.
- **Liste des formations** : le fichier « heure STCW.txt » fourni par le client (51 lignes : n° IMO, nom, jours, heures) a été comparé au catalogue le 2026-10-28 : il est identique (seule différence : apostrophes `'` / `’`, alignées sur le client). Points laissés tels quels, à lui faire confirmer :
  - **Quasi-doublons** conservés à la demande du client : « Rating as Able Seafarer for Deck / Engine » et « Able Seafare Deck / Able Seafarer Engine » (même durée 5 jours / 40 h, même prix 450 USD).
  - **Fautes dans les noms** : « Seafare » (Able Seafare Deck), « Seafares » (Security Training For Seafares…), « Assesor » (Train The Simulator And Assesor).
  - **Intitulés incohérents** : « Updating » (7.01, 7.03, 7.04) et « Upgrading » (7.02) pour des cours de la même série. Durées très longues (105 à 196 jours) pour ces cours, à vérifier.
- **Données de certificats** : à fournir par le client (nom, n° de carte d'identité et/ou passeport, formation, n° de certificat, dates d'obtention et d'échéance), puis à importer (voir « Vérification »). Il a parlé de « valide » ou « en cours de validité » : les deux mots sont traités comme un seul statut (**Valid**), l'autre étant **Expired**. Si un autre statut est voulu (ex. formation en cours, certificat révoqué), le dire.
- **Espace d'administration** : le client a demandé (note vocale du 2026-10-29) à inscrire lui-même des personnes et à choisir leurs certificats. Après clarification relayée (usage légitime, besoin de maîtriser l'outil pendant les tests), il a été construit **avec les garde-fous ci-dessus** (brouillon, publication conditionnée à des preuves de session, journal). Ne pas les assouplir sans nouvelle clarification : ce sont des certificats de sécurité maritime. À faire : activer Google, créer les comptes `admins` (e-mails à fournir).
- **Mode de paiement** de l'avance et du solde (virement, mobile money, carte...).
- **E-mail de contact** : aucune adresse affichée sur le site (2026-11-29) ; l'adresse `contact.admin@…` est réservée aux certificats. Attention : `pmts.online` (sans tiret) appartient à un tiers.
- **Téléphone** : `+507 833-6462` (bouton d'appel flottant, accueil, portail étudiant). WhatsApp : `null`.
- **Page À propos** (texte fourni par le client, repris tel quel à de petites corrections typographiques près) : contient des affirmations à **faire documenter avant mise en ligne publique** : accréditation complète AMP en 2016, reconnaissance OPITO, 2 000 diplômés de 40 nationalités, fondation en 2014, noms, titres et parcours de 4 instructeurs, équipements (simulateurs, piscine, etc.). Le texte ressemble par endroits à un modèle générique (incohérence copyright 2011 / fondation 2014, coordonnées factices, mentions « Catégorie: » parasites retirées). Pour des certificats de sécurité maritime, une fausse accréditation est un risque juridique sérieux.
- **Chiffres de l'accueil** (50+ formations, 2 000 diplômés, 40+ nationalités, 2014) alignés sur la page À propos du client ; ils remplacent « 1200+ étudiants / 15 ans / 100 % certifiées » du prototype.
- **FAQ** (page Contact) : le client a fourni les questions sans réponses. Les réponses actuelles sont provisoires, rédigées à partir des informations déjà données (parcours d'inscription, plateforme en ligne) et renvoient vers le formulaire pour le reste. À faire valider ou remplacer, surtout : modes de paiement, délai d'obtention du certificat, reconnaissance internationale, réservations de groupe.
- **Pied de page** : la liste « Offshore & BOSIET » fournie par le client n'a **pas été reprise** : elle n'existait pas dans le catalogue de 51 cours. Depuis le 2026-10-29 douze formations offshore et spécialisées existent (voir plus haut) et le pied de page a un groupe « Offshore et opérations spécialisées » ; la liste exacte du client reste à reprendre si besoin.
- **Pages légales manquantes** : « Politique de confidentialité », « Conditions d'utilisation » et « Certifications » sont citées par le client mais n'existent pas. La politique de confidentialité est nécessaire dès maintenant puisque le site collecte des pièces d'identité et des photos.
- **Langue** : le site public est passé en anglais le 2026-11-02 (demande du développeur ; à faire valider par le client). Les textes de `AboutPage` / `ContactPage` (FAQ) viennent de traductions françaises du client : leur anglais a été rétabli à partir du français, à relire. L'administration est restée en français. Le Panama est hispanophone : une version espagnole supposerait d'extraire les textes des pages (aujourd'hui en dur). Les noms de pays du formulaire d'inscription viennent de `Intl.DisplayNames('en')` : les dossiers enregistrés avant le 2026-11-02 portent des noms français (« Allemagne »), les nouveaux des noms anglais (« Germany »).

## Points connus

- Favicon, icône d'écran d'accueil et image de partage (`og-image.jpg`, aperçu WhatsApp) viennent du logo. L'URL de l'image de partage dans `index.html` (`og:image`) est écrite en dur sur `https://maritime-training-app.web.app` : **à changer quand un nom de domaine sera branché** (les aperçus exigent une URL absolue).
- Les images des formations sont des liens directs vers Pexels (pas hébergées ici).
- Sur la page Volontaires, les libellés du formulaire sont en `text-slate-700` sur fond sombre (faible contraste).
- `npm audit` : les alertes « production » viennent de `@grpc/grpc-js`, utilisé seulement par le build Node du SDK Firebase. Il n'est pas dans le code livré aux visiteurs (vérifié : aucune occurrence dans `dist/`). Ne pas lancer `npm audit fix --force` : il rétrograderait Firebase en version 9. Les autres alertes concernent les outils de développement.

## Travailler avec l'utilisateur

L'utilisateur fournit des captures d'écran d'un ancien site et relaie les demandes du client : s'en servir comme référence pour se rapprocher du résultat attendu. Échanger en français.

## Portail étudiant `/learn/<jeton>` (accès aux cours)

Depuis le 2026-12-07, un accès étudiant est stocké en **deux documents** portant le même identifiant (le jeton `PMTS-ACC-XXXXXXXX`) :
- `student_access/{jeton}` : partie **publique**, lue par toute personne qui a le lien. Seulement nom, référence du dossier, formations, statut et dates. Les règles Firestore refusent tout autre champ.
- `admin_student_access/{jeton}` : partie **privée** (e-mail, n° de pièce, identifiant étudiant, notes, auteur et dates de révocation). Personnel seulement.

Le code d'accès est dans `src/lib/student-access-data.ts`. La page `/learn` n'affiche plus l'e-mail. Les accès créés avant cette date ont encore leurs données privées dans le document public : `/admin` > accès étudiants affiche un bandeau « Mettre en conformité » qui les déplace sans changer les liens (toute modification d'un ancien accès le met aussi en conformité). Mise en service : publier `firestore.rules` **en même temps** que le déploiement du code, puis cliquer sur le bouton.

