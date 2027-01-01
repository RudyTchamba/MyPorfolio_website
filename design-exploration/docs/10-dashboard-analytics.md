# Statistiques : définitions et contrat frontend / backend

**Référence de conception du prototype.** L'application réelle est décrite dans
[`portfolio/docs/analytics.md`](../../portfolio/docs/analytics.md), qui fait foi en cas d'écart.

**Rien n'est collecté.** Tous les chiffres de fréquentation du prototype sont
inventés et signalés « Demonstration data ». Les chiffres de « Your content » viennent, eux, du contenu saisi
dans le dashboard : ils décrivent ce qui est publié, jamais ce qui est regardé.

Deux règles valent partout :
- **aucune donnée ne désigne une personne** : des comptages, jamais un parcours individuel à l'écran ;
- **`null` veut dire « inconnu »** et ne s'affiche ni ne s'additionne comme un zéro.

## 1. Les écrans

| Route (`#/a/admin…`, `#/c/admin…`) | La question à laquelle il répond |
|---|---|
| Overview | Où en est le site, qu'est-ce qui ressort, qu'est-ce qui attire ? |
| `/traffic` | Comment la fréquentation évolue-t-elle, et quand vient-on ? |
| `/page-views` | Quelles pages sont consultées, et comment se comportent-elles ? |
| `/interactions` | Que font les visiteurs, et que terminent-ils ? |
| `/audience` | D'où viennent-ils, et avec quels appareils ? |

La période et la comparaison sont communes aux cinq.

## 2. Identifiant anonyme

| Sujet | Proposition |
|---|---|
| Forme | Valeur aléatoire (UUID v4) créée par le site, stockée chez le visiteur, propre à ce site |
| Durée | 13 mois à partir de sa création, **non prolongée** par les visites suivantes |
| Interdits | Empreinte de navigateur, lien avec un nom ou une adresse e-mail, recoupement entre appareils |
| Adresse IP | Lue le temps de la requête (pays, limitation de débit), jamais enregistrée |
| User-Agent | Réduit à famille de navigateur, système et type d'appareil ; la chaîne complète n'est pas gardée |

**En cas de refus** (bandeau, ou signal *Global Privacy Control* traité comme un refus) : rien n'est envoyé.
C'est le choix retenu dans l'application ; les personnes qui refusent manquent donc à tous les chiffres.

Identifiant supprimé : un nouveau est créé, le même navigateur compte deux fois. Deux appareils : deux
visiteurs. Ordinateur partagé : un seul. Bloqueur : rien. La mesure n'est donc jamais exhaustive.

À exclure dès la collecte : vos propres visites (session administrateur ouverte) et les robots connus.

## 3. Indicateurs

| Indicateur | Compté | Doublons | Limite connue |
|---|---|---|---|
| **Estimated visitors** | Identifiants distincts vus dans la période | Un identifiant compte une fois sur toute la période | Des navigateurs, pas des personnes. Non additionnable d'un jour à l'autre |
| **Sessions** | Suites d'activité ; une session finit après 30 minutes sans événement | Les onglets d'un navigateur partagent la session | Rattachée au jour où elle commence (Douala) |
| **Page views** | Chargement initial et chaque changement de route | Même `event_id` renvoyé : ignoré. Un rechargement compte | Défiler vers une section n'est pas une page vue |
| **Project engagement** | Sessions avec ≥ 1 page `/projects/{slug}` ÷ sessions | Une session compte une fois | Ouvrir n'est pas lire. La liste `/projects` ne compte pas |
| **Research engagement** | Idem pour `/research/{slug}` | Idem | Idem |
| **Contact action rate** | Sessions avec ≥ 1 action de contact ÷ sessions | Une session compte une fois | Un clic est une intention, pas un message |
| **Forms accepted** | Formulaires acceptés **par le serveur** (validation et anti-spam passés) | Un envoi, un compte | Peut différer de la boîte de réception (suppressions) |
| **Interactions** | Clics et touchers sur les contrôles du catalogue | Même contrôle, même session, moins d'1 s : une fois | Mélange actions utiles et navigation |
| **Pages per session** | Pages vues ÷ sessions | | Sans session : inconnu, pas zéro |
| **Average visible time** | Secondes où l'onglet est visible ÷ sessions | Plafond de 30 minutes par vue | Estimation : la fin d'une visite peut se perdre ; un écran visible n'est pas un lecteur |
| **Bounce rate** | Sessions d'une seule page vue **et** sans interaction ÷ sessions | | Un visiteur peut tout trouver sur une page |

Le mot « engagement » n'a que les deux sens ci-dessus. Il n'y a aucune « conversion » : la seule action
achevée et vérifiable est le formulaire accepté.

**Retirés de la synthèse :** l'ancien « Visitors » (somme des visiteurs de chaque jour, facile à confondre
avec les visiteurs estimés). Durée et rebond sont passés dans Traffic, avec leurs limites.

## 4. Événements à envoyer

Enveloppe commune : `event_id` (UUID), `name`, `occurred_at` (ISO 8601, UTC), `visitor_id` (ou `null`),
`session_id`, `path` (sans paramètres ni fragment), `device` (`phone` · `tablet` · `desktop`), `browser`,
`os`. `referrer_host` sur le premier événement de la session, hôte seul. Le serveur ajoute `received_at` et
`country`, et refuse une horloge décalée de plus de 24 h.

**Jamais transmis :** contenu du formulaire, adresse saisie, adresse IP, URL de provenance complète.

| `name` | Déclencheur | Propriétés en plus |
|---|---|---|
| `page_view` | Chargement et changement de route | `page_type` (`main` · `project` · `research`), `slug` |
| `visible_time` | Onglet masqué ou changement de route (`sendBeacon`) | `seconds` |
| `interaction` | Geste du visiteur | `element` (catalogue ci-dessous), `target` (slug ou hôte) |
| `contact_accepted` | **Émis par le serveur** | aucune |

Catalogue des `element` : [`events.ts`](../src/shared/analytics/events.ts), seule source.

| Catégorie | Identifiants |
|---|---|
| Contact | `cta-touch`* `cta-closing`* `email-link`*† `contact-start` `contact-sent`* (serveur) |
| Profils | `linkedin` `github` |
| Liens de projet | `source` `hackathon` |
| Ouvrir un travail | `project-open` `research-open` |
| Appels à l'action | `cta-work` `cta-about` |
| Documents | `certificate` `cv-download`† |
| Navigation | `menu` `nav-mode` `theme` `language` |
| Affichage | A : `pillar` `curtain` `slides-pause` `covers-pause` · C : `column` `row` `story` |

\* compte comme action de contact. † rien ne peut le déclencher dans A et C (ni e-mail affiché, ni CV) : le
dashboard dit « not measured ». L'application actuelle (`portfolio/`) prévoit ces deux liens. Aucun numéro
de téléphone n'est affiché ; s'il l'était, ajouter `phone-link`.

Ne comptent pas : survol, diaporama qui avance seul, animation, élément qui apparaît à l'écran.

## 5. Périodes, comparaisons, agrégation

**Temps.** Stockage en UTC, découpage en `Africa/Douala` (UTC+1, sans heure d'été). Le jour du 31 décembre
va du 30 à 23:00 UTC au 31 à 22:59:59 UTC. Le fuseau du navigateur ne change rien.

| Période | Définition |
|---|---|
| Today | Depuis minuit (Douala) |
| 7, 30, 90 days | Aujourd'hui et les 6, 29, 89 jours précédents |
| 12 months | Les 365 derniers jours, aujourd'hui compris |
| Custom | Deux dates incluses, 366 jours au plus, dans les 24 derniers mois |

Grain : 1 jour → heure ; ≤ 92 → jour ; ≤ 200 → blocs de 7 jours depuis le début ; au-delà → mois civil.

**Comparaison.** La période de même longueur immédiatement avant. Si la période finit aujourd'hui, les deux
s'arrêtent au même instant (la démonstration coupe à l'heure). Pas de comparaison si la période précédente
n'est pas **entièrement** mesurée. Un taux varie en points ; un compte parti de moins de 10 en valeur
absolue.

**Agrégation.** S'additionnent : sessions, pages vues, rebonds, secondes, interactions, sessions ayant
atteint un projet, une recherche ou un contact (au jour de début de session). Ne s'additionnent pas : les
visiteurs estimés, globaux ou par page : ils se calculent sur les identifiants bruts.

**Conservation (valeurs proposées, sans valeur juridique ; dans l'application : `config/retention.php`).**

| Données | Durée | Conséquence visible |
|---|---|---|
| Événements détaillés pseudonymisés | 13 mois au plus | Pas de visiteurs estimés au-delà ; la comparaison sur 12 mois ne les donne pas |
| Agrégats journaliers | 24 mois | Rien de plus ancien n'est sélectionnable |

Dans l'application, à la suppression du détail, les sites référents vus moins de 5 fois dans la journée sont
regroupés. Le prototype ne conserve ni ne supprime rien.

## 6. Réponse attendue

`GET …/analytics/report?from=2026-12-02&to=2026-12-31`, réservé à l'administrateur authentifié (contrôle
côté serveur). Un seul objet `Report` alimente les cinq écrans ; son type exact est dans
[`types.ts`](../src/shared/analytics/types.ts). Extrait (valeurs d'illustration, inventées) :

```json
{
  "range": { "from": "2026-12-02", "to": "2026-12-31" },
  "previousRange": { "from": "2026-11-02", "to": "2026-12-01" },
  "timeZone": "Africa/Douala",
  "generatedAt": "2026-12-31T09:00:00Z",
  "status": "ok",
  "measuredSince": "2026-12-02",
  "granularity": "day",
  "partial": true,
  "totals": { "estimatedVisitors": 689, "sessions": 1115, "identifiedSessions": 1037, "pageviews": 2793,
              "bounces": 390, "visibleSeconds": 125000, "interactions": 2365,
              "projectSessions": 379, "researchSessions": 136, "contactSessions": 101 },
  "previous": null,
  "series": [ { "start": "2026-12-02", "label": "2 Dec", "totals": { "sessions": 38, "pageviews": 96 } } ],
  "previousSeries": [ { "start": "2026-11-02", "label": "2 Dec", "totals": null } ],
  "pages": [ { "path": "/projects/alerte", "title": "ALERTE", "section": "projects", "detail": true,
               "views": 401, "visitors": 253, "averageSeconds": 79, "previousViews": null, "trend": [12, 9] } ],
  "events": [ { "id": "github", "count": 94, "previous": null } ],
  "sources": [ { "key": "search", "label": "Search engines", "sessions": 310, "previous": null } ],
  "referrers": [], "countries": null, "devices": [], "browsers": [], "systems": [],
  "heatmap": [[0, 0, 1]],
  "gaps": { "countries": "not-measured" }
}
```

La mesure commence ici le 2 décembre : la période précédente n'est donc pas comparée (`previous: null`). Les
listes sont abrégées : chaque `totals` porte tous les champs, et `heatmap` compte 7 lignes de 24 valeurs.

Un jour où la collecte était coupée doit revenir avec `totals: null`, pas des zéros.
Erreurs : `401`/`403` (accès), `422` (période invalide), `5xx` → « The figures could not be loaded » et
« Try again ».

**Brancher l'API :** remplacer `demoSource` dans [`source.ts`](../src/shared/analytics/source.ts) par un
adaptateur avec `demo: false` (le badge et le sélecteur « Situation » disparaissent), puis supprimer
`demo.ts`. Aucun écran ne lit `demo.ts`. Le paramètre `site` ne sert qu'aux deux prototypes.

## 7. États à l'écran

Testables avec le sélecteur **Situation** du prototype.

| État | Condition | Ce qu'on voit | Situation |
|---|---|---|---|
| Données | `status: ok` | Les figures | Two years of traffic |
| Jamais rien reçu | `never` | « No event recorded yet », aucun chiffre | No event recorded yet |
| Avant la mesure | `before` | La date de début | Measured for 12 days only, puis des dates anciennes |
| Période sans visite | `quiet` | « No visit recorded… » : personne, ou non enregistré | No visit for 5 weeks |
| Couverture partielle | `measuredSince` dans la période | Note, et trous dans les courbes | Measured for 12 days only |
| Comparaison impossible | `previous: null` | Aucune variation, et pourquoi | idem |
| Non mesuré | `null` + `gaps` | « — » et « Not measured yet » | Some figures not measured |
| Trop ancien | `gaps: retention` | « — » et la raison | dates de plus de 13 mois |
| Chargement | requête en cours | Squelette, ou anciens chiffres atténués | Slow network |
| Erreur | requête rejetée | Message et « Try again » | Loading fails once |

## 8. Observations (« What stands out »)

Règles fixes dans [`insights.ts`](../src/shared/analytics/insights.ts), appliquées au contrat. Elles
décrivent sans expliquer. Rien sous 30 sessions ; au plus 4 par groupe.

| Observation | Condition |
|---|---|
| Visites en hausse ou en baisse | ± 10 %, au moins 10 d'écart, base ≥ 20 |
| Page plus ou moins vue | ± 15 %, au moins 10 d'écart, base ≥ 20 |
| Recherche plus vue | idem, toutes pages de recherche, hausse seulement |
| Actions de contact | ± 15 %, au moins 10 d'écart, base ≥ 10 |
| Aucun contact | ≥ 100 sessions et aucune action |
| Formulaires non terminés | ≥ 10 commencés, moins de la moitié acceptés |
| Écart téléphone / ordinateur | ≥ 8 points en défaveur du téléphone, ≥ 30 sessions chacun |
| Pages de projet rarement ouvertes | moins de 1 % des sessions, ≥ 100 sessions |
| Section, projet, recherche, temps à l'écran | part ≥ 25 % ; ≥ 20 vues ; ≥ 10 sessions de recherche |
| Source, site référent, appareil, type d'action | part ≥ 25 % (≥ 50 % pour l'appareil) ; à moins de 3 points, les deux sont cités |

Sans comparaison, aucune observation de tendance. Ces seuils sont des choix de départ, à ajuster sur du
trafic réel.

## 9. Ce qui reste à valider

Le backend est réalisé. La collecte reste désactivée tant que le cadre juridique (consentement, autorisation,
durées, hébergement) n'est pas confirmé : voir
[`portfolio/docs/analytics.md`](../../portfolio/docs/analytics.md), §8.

## 10. Graphiques

SVG et CSS (`src/shared/charts/`), sans bibliothèque. Hormis les mini-courbes, placées à côté de leur
chiffre, chacun se lit à la souris, au toucher et au clavier ; les principaux s'ouvrent aussi en tableau.
