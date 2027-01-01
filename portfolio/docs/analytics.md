# Mesure d’audience

Ce document décrit ce qui est réellement implémenté. **La collecte est désactivée par défaut** et ne doit pas
être activée avant la validation juridique décrite au §8.

## 1. Activation

La collecte n’a lieu que si **toutes** ces conditions sont réunies (`App\Analytics\Collection`) :

| Condition | Réglage |
|---|---|
| Interrupteur | `ANALYTICS_COLLECTION=true` |
| Revue juridique consignée : date réelle `AAAA-MM-JJ`, non future | `ANALYTICS_LEGAL_REVIEW=` |
| Environnement de production | `APP_ENV=production` (`ANALYTICS_ALLOW_LOCAL=true` uniquement pour un essai local) |

Puis, pour chaque visite : pas d’administrateur connecté, pas de signal Global Privacy Control, pas de robot
reconnu, et consentement donné. Le consentement n’est pas un réglage : il ne peut pas être désactivé.

Quand la collecte est désactivée : aucun bandeau, aucun identifiant, aucune requête, et le tableau de bord
l’indique en tête des écrans.

**Planificateur obligatoire.** Sans `php artisan schedule:run` chaque minute (cron), les durées de
conservation ne sont pas appliquées et un jour sans visite reste « non mesuré » au lieu de valoir zéro
(sauf s’il est consulté le jour même).

- `analytics:aggregate` (00:15, Douala) : marque les jours couverts, calcule les totaux des jours terminés.
- `retention:prune` (00:45, Douala) : applique la conservation (statistiques et messages de contact).

## 2. Données

Par événement (`analytics_events`) : identifiant unique de l’événement, nom, élément actionné, instants de
l’action et de la réception (UTC), jour et heure de début de la session (Africa/Douala), identifiant de
session, identifiant de navigateur, chemin de la page (sans paramètres ni ancre, préfixe `/fr` retiré),
secondes visibles, type d’appareil, navigateur et système (mots généraux), catégorie de source, hôte du site
référent.

Jamais conservés par la mesure : adresse IP, chaîne user-agent, URL complète du référent, contenu du
formulaire, pays (aucun service de géolocalisation). La limitation de débit utilise une empreinte HMAC de
l’adresse IP, jamais l’adresse elle-même. L’ingestion accepte 120 événements par minute et par adresse,
20 000 par jour au total, et seulement pour des pages publiques existantes.

Dans le navigateur (`localStorage`) :

| Clé | Contenu | Durée |
|---|---|---|
| `analytics-consent` | réponse au bandeau et date | 6 mois, puis la question est reposée |
| `analytics-visitor` | identifiant aléatoire | 13 mois à partir de sa création, non prolongé |
| `analytics-session` | identifiant de visite | se termine après 30 minutes sans activité |

Un refus ou un retrait efface les deux identifiants. Le pied de page peut afficher `<ConsentSettings />` pour
changer de réponse. Les deux premières durées viennent de `config/retention.php`.

## 3. Événements

| Événement | Déclencheur | Envoyé par |
|---|---|---|
| `page_view` | chargement et navigation Inertia vers un autre chemin | navigateur |
| `visible_time` | page quittée ou masquée, plafonné à 1800 s | navigateur |
| `interaction` | clic ou appui sur un contrôle du catalogue ; premier focus dans le formulaire | navigateur |
| `contact_accepted` | message accepté et enregistré par le serveur | serveur uniquement |

Catalogue des interactions : `app/Analytics/Events.php` et `resources/js/admin/analytics/events.ts` (à tenir
identiques). Ne comptent pas : survol, défilement, animations, diaporamas automatiques, éléments qui
apparaissent à l’écran. Un clic sur LinkedIn ou GitHub n’est pas un contact ; un clic sur une adresse e-mail
est une intention ; seul un formulaire accepté par le serveur est un envoi réel.

Côté page : un élément `data-track="<id>"` suffit. `form[data-track-start]` enregistre `contact-start`. Les
liens externes et `mailto:` non marqués sont reconnus automatiquement.

`POST /api/v1/events` : 20 événements et 16 000 octets au plus, 120 requêtes par minute, même origine,
horloge du navigateur à moins de 24 h. Un doublon (`event_id`) est ignoré, comme un même élément actionné
deux fois en moins d’une seconde. Réponse 204, que l’événement soit retenu ou écarté.

## 4. Indicateurs

`GET /admin/api/v1/analytics/report?from=AAAA-MM-JJ&to=AAAA-MM-JJ` (session administrateur, 366 jours au plus).
La forme de la réponse est le type `Report` de `resources/js/admin/analytics/types.ts`.

| Indicateur | Calcul | Limite |
|---|---|---|
| Visiteurs estimés | identifiants de navigateur distincts sur la période | ce ne sont pas des personnes uniques |
| Sessions | visites ; fin après 30 min d’inactivité | |
| Pages vues | `page_view` | |
| Engagement projets / recherche | sessions ayant ouvert une page de détail ÷ sessions | ouvrir n’est pas lire |
| Taux d’action de contact | sessions avec un bouton de contact, l’adresse e-mail ou un envoi accepté ÷ sessions | intention ≠ message |
| Temps visible moyen | secondes visibles ÷ sessions | estimation ; les derniers instants peuvent manquer |
| Rebond | une seule page vue et aucune interaction ÷ sessions | à lire avec prudence sur un site d’une page |

Une session appartient au jour et à l’heure de Douala où elle a commencé. La période précédente, de même
longueur, n’est comparée que si elle a été entièrement mesurée ; une période qui finit aujourd’hui s’arrête à
l’heure actuelle, des deux côtés.

« Ce qui ressort » est calculé par des règles fixes (`insights.ts`), à partir de 30 sessions.

## 5. `null` n’est pas zéro

| Situation | Valeur |
|---|---|
| Jour où la mesure ne tournait pas | points de série `null` |
| Aucune mesure depuis l’origine / période antérieure | `status` `never` / `before` |
| Période mesurée sans visite | `status` `quiet`, totaux à 0 |
| Visiteurs estimés au-delà de la conservation du détail | `null`, motif `retention` |
| Sessions sans aucun rapport de temps | `visibleSeconds` `null`, motif `not-measured` |
| Pays | `null`, motif `not-measured` |
| Comparaison impossible | `previous` `null` |
| Action impossible sur le site (pas d’e-mail affiché, pas de CV publié) | absente du rapport, affichée « non mesurée » |

## 6. Conservation

Valeurs **provisoires**, à confirmer par la revue juridique. Leur seule source est `config/retention.php`
(variables `ANALYTICS_DETAIL_MONTHS`, `ANALYTICS_AGGREGATE_MONTHS`, `CONTACT_RETENTION_MONTHS`) :

- événements détaillés : 13 mois ;
- totaux quotidiens (sans identifiant) : 24 mois ; à la suppression du détail, les sites référents vus moins de
  5 fois dans la journée sont regroupés.

Le tableau de bord et le navigateur du visiteur reçoivent ces durées du serveur. Une valeur qui n’est pas un
nombre entier de mois vaut « non définie » : rien n’est supprimé, et la collecte est refusée.

`php artisan retention:prune --dry-run` compte ce qui serait supprimé ; sans l’option, il supprime. La commande
peut être relancée sans effet supplémentaire.

### Effacement à la demande d’un visiteur

`php artisan analytics:erase-visitor` demande un identifiant de visiteur ou de visite (l’identifiant n’apparaît
ni dans l’historique du terminal ni dans le journal d’activité). Il supprime les visites concernées et recalcule
les totaux des jours touchés.

Limites :

- le visiteur doit fournir son identifiant, lisible dans le stockage local de son navigateur (clé
  `analytics-visitor`) ; après un refus ou un retrait, le navigateur l’a effacé et ses anciens événements ne
  peuvent plus lui être rattachés ;
- au-delà de la conservation du détail, les totaux ne contiennent aucun identifiant : on ne peut rien en
  retirer pour une personne donnée ;
- les sauvegardes faites avant l’effacement contiennent encore les événements.

## 7. Hors de la mesure, mais à connaître

- Les sessions sont en base de données, sans adresse IP ni user-agent (`App\Session\PrivateSessionHandler`).
- Les limitations de débit (connexion, formulaire, mesure) utilisent une empreinte HMAC de l’adresse IP ; les
  entrées expirées sont supprimées chaque jour par le planificateur.
- Le formulaire de contact est **fermé en production** tant que `CONTACT_FORM_ENABLED=true` et
  `CONTACT_LEGAL_REVIEW=<date>` ne sont pas tous deux définis ([exploitation](operations.md)).
- Le formulaire de contact conserve nom, e-mail, sujet et message jusqu’à suppression manuelle, ou pendant la
  durée `CONTACT_RETENTION_MONTHS` une fois qu’elle est définie.
- Les journaux du serveur web et de l’hébergeur peuvent contenir des adresses IP.

## 8. Cadre juridique

Ce qui suit n’est **pas un avis juridique**.

### 8.1 Cameroun : loi n° 2024/017 du 23 décembre 2024

Texte lu : copie certifiée conforme publiée par la Présidence
([page officielle](https://prc.cm/fr/actualites/actes/lois/7588),
[PDF](https://prc.cm/files/2b/9f/21/1055fa3c2251b4c4248fd301f584daaf.pdf)), consultée le 31 décembre 2026. Le PDF
est un scan : il a été lu par reconnaissance de caractères, et les articles 1 à 3, 9 à 19, 21, 31, 32, 65 et
69 à 73 ont été contrôlés sur l’image des pages. Les autres articles cités le sont d’après la seule
reconnaissance.

| Article | Contenu | Conséquence ici |
|---|---|---|
| 2 | s’applique notamment aux traitements faits par un responsable établi au Cameroun | |
| 9 | consentement préalable, libre, éclairé, spécifique et univoque ; les seules dérogations listées sont l’obligation légale, l’intérêt public et la santé ; pour un mineur, appui des parents | pas d’« intérêt légitime » ni d’exemption pour la mesure d’audience : consentement obligatoire. Le bandeau ne vérifie pas l’âge |
| 13 | conservation limitée au nécessaire ; la durée est précisée dans l’autorisation | 13 et 24 mois restent des propositions |
| 14, 21 | information claire ; liste des mentions à fournir au plus tard à la collecte | voir `privacy-notice-draft.md` |
| **19 (1)** | **« Le traitement des données à caractère personnel est soumis à l’obtention préalable d’une autorisation » de l’Autorité de protection** | tel qu’écrit, vise la mesure d’audience **et le formulaire de contact** |
| 22, 29 | notification des violations ; registre des traitements | à organiser |
| 27 (2) | rapport annuel sur les mesures de sécurité | à organiser |
| **32** | transfert hors du Cameroun soumis à autorisation préalable | dépend du lieu d’hébergement |
| 37 à 46 | droits d’effacement, d’accès, d’opposition, de portabilité, de limitation | effacement des statistiques par identifiant (§6) et suppression d’un message dans le tableau de bord ; pas d’outil d’export ni de limitation |
| 65, 69 | sanctions pénales : traitement à des fins de profilage ; transfert irrégulier | à vérifier : la mesure n’évalue aucune personne |
| 73 | 18 mois pour se conformer à compter de la promulgation, soit jusqu’au 23 juin 2026 | délai écoulé |

**Non vérifié** :

- si l’Autorité est constituée et délivre des autorisations, et comment en demander une ;
- les textes d’application (modalités réglementaires prévues aux articles 13, 19, 32, 47) ;
- une éventuelle prorogation du délai de l’article 73 ;
- la portée de l’article 3, qui exclut certains traitements « à des seules fins […] statistiques » dans le
  respect des règles d’une profession : **ne pas s’appuyer dessus** sans avis ;
- la version anglaise du texte.

### 8.2 Union européenne / France

Seule la page de la CNIL
[« Cookies : solutions pour les outils de mesure d’audience »](https://www.cnil.fr/fr/cookies-solutions-pour-la-mesure-daudience)
(datée du 4 juillet 2025) a été lue. Elle exempte de consentement, sous conditions, des traceurs limités à la
mesure d’audience pour le seul éditeur, produisant des statistiques **anonymes**, sans recoupement ni suivi
entre sites ; elle recommande d’informer, 13 mois pour le traceur sans prolongation, 25 mois au plus pour les
données. **Le site ne s’appuie pas sur cette exemption** : il demande le consentement.

**Non vérifié** : d’éventuelles mises à jour postérieures, la directive ePrivacy et le RGPD eux-mêmes, leur
applicabilité à ce site, et le droit des autres pays.

### 8.3 Avant d’activer

1. Faire confirmer par un juriste : autorisation (art. 19), hébergement et transfert (art. 32), consentement,
   mineurs, durées.
2. Obtenir les autorisations requises.
3. Compléter et publier la politique de confidentialité, et la passer en `noticeUrl` à `<VisitorAnalytics />`.
4. Installer le cron.
5. Renseigner `ANALYTICS_LEGAL_REVIEW` puis `ANALYTICS_COLLECTION=true`.

La date de revue est une déclaration : le code ne peut pas vérifier qu’elle a eu lieu.
