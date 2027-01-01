# Hébergement : comparaison Heroku / Azure for Students

Étude du 1er janvier 2027. **Rien n'est créé, réservé ni déployé.** Les prix et conditions changent : relire les
pages citées avant de décider. « Non vérifié » signale ce qui n'a pas pu être lu sur une page officielle.

## 1. Ce que l'application demande

| Besoin | Détail |
|---|---|
| PHP | 8.3 ou plus, avec `pdo_pgsql`, `gd`, `exif`, `fileinfo`, `mbstring` (déclarés dans `composer.json`) |
| Base | PostgreSQL ; 11 Mo aujourd'hui |
| **Médias** | fichiers écrits par le tableau de bord (26 Mo aujourd'hui) : **stockage persistant indispensable** |
| Rendu serveur | un processus Node 24 à côté de PHP, sur la même machine. Sans lui les pages s'affichent quand même, mais sans contenu ni balises pour les robots et les aperçus de liens |
| Tâches planifiées | `analytics:aggregate`, `retention:prune`, nettoyage du cache |
| Files de travaux, e-mail | aucun |
| Envois de fichiers | 10 Mo ; le réencodage d'une photo de 40 mégapixels demande plusieurs centaines de Mo de mémoire |
| Sauvegardes | la base **et** les médias |

## 2. Option A : Heroku

| Sujet | Constat |
|---|---|
| Offre étudiante | 13 $ de crédit par mois pendant 24 mois, 18 ans et plus, **carte bancaire obligatoire**, non renouvelable. Ne couvre pas les modules tiers payants ([page officielle](https://www.heroku.com/github-students), datée de mars 2025) |
| Serveur | Basic 7 $/mois, 512 Mo, toujours allumé. Eco 5 $/mois s'endort après 30 minutes sans visite ([tarifs](https://www.heroku.com/pricing)) |
| PostgreSQL | « Mini » ne figure plus parmi les plans ; l'entrée de gamme est **Essential-0** : 5 $/mois, 1 Go, 20 connexions, sauvegardes logiques quotidiennes à activer (gratuites), pas de retour à un instant donné ([plans](https://devcenter.heroku.com/articles/heroku-postgres-plans)) |
| PHP | 8.3 à 8.5 ; extensions activées par `composer.json` ([PHP](https://devcenter.heroku.com/articles/php-support)) |
| **Médias** | **le disque est effacé à chaque redémarrage**, au moins quotidien, et à chaque déploiement ([dynos](https://devcenter.heroku.com/articles/dynos)). Un stockage objet externe est obligatoire |
| Planification | module Scheduler gratuit : toutes les 10 minutes, heures ou jours, heure UTC, exécution « attendue mais non garantie » ([Scheduler](https://devcenter.heroku.com/articles/scheduler)). Pas de cron chaque minute |
| HTTPS, domaine | certificat automatique et domaine personnalisé inclus |
| Variables | réglages « Config Vars » ; `APP_KEY`, base, `TRUSTED_PROXIES`, journaux vers la sortie standard |
| Avenir | depuis février 2026, Heroku privilégie la stabilité aux nouveautés ; aucun changement annoncé pour les clients payant par carte ([annonce](https://www.heroku.com/blog/an-update-on-heroku/)) |

**Travail préalable dans le code** (non fait) : pilote S3 (`league/flysystem-aws-s3-v3`) et
`FILESYSTEM_DISK=s3` ; fichier de démarrage lançant le serveur web et le rendu Node dans le même dyno
(512 Mo, à mesurer) ; planification des commandes dans Scheduler, dont une commande à écrire pour le nettoyage du
cache ; limites d'envoi PHP.

Stockage des médias : Cloudflare R2, 10 Go gratuits par mois puis 0,0185 $/Go
([tarifs](https://developers.cloudflare.com/r2/pricing/)) ; carte exigée à l'inscription : non vérifié. Ou le
module Bucketeer, jusqu'à 5 $/mois pour 5 Go ([fiche](https://elements.heroku.com/addons/bucketeer)), **non
couvert** par le crédit.

## 3. Option B : Microsoft Azure for Students

| Sujet | Constat |
|---|---|
| Éligibilité | 18 ans et plus, étudiant **à temps plein** dans un établissement délivrant des diplômes, vérification par l'adresse e-mail de l'établissement, places limitées ([offre](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p)) |
| Crédit | 100 $ pour 12 mois, sans carte ; renouvelable chaque année tant qu'on est étudiant. Crédit épuisé : abonnement désactivé |
| Usage permis | offre « expressément destinée à l'enseignement et à la recherche non commerciale ». Un portfolio n'est ni interdit ni explicitement permis ; y proposer des services serait hors cadre |
| Gratuit 12 mois | 750 h/mois de VM B1s, B2pts v2 (ARM) ou B2ats v2 (AMD), **1 Go de RAM** ; PostgreSQL Flexible B1ms 750 h, 32 Go et 32 Go de sauvegarde ([services gratuits](https://azure.microsoft.com/en-us/free/students)). B1s est en fin de vie |
| Disque, IP publique, trafic, stockage de fichiers | quotas gratuits **non vérifiés** : à considérer comme prélevés sur le crédit |
| Régions | des étudiants signalent une liste limitée à quelques régions, variable d'un abonnement à l'autre ([forum Microsoft](https://learn.microsoft.com/answers/a/12227361), non officiel). À lire dans Azure Policy avant tout |
| Médias | le disque de la VM est persistant : **aucun changement de code** |
| À ta charge | système et mises à jour de sécurité, serveur web, certificat (Let's Encrypt), cron, supervision, sauvegardes hors de la VM |

Prix à l'heure en Europe de l'Ouest ([API de tarifs](https://prices.azure.com/api/retail/prices), valables
jusqu'au 31 janvier 2027), ramenés au mois : VM B2ats v2 ≈ 7,9 $ ; PostgreSQL B1ms ≈ 14,5 $ (calcul seul,
stockage en plus) ; IP publique fixe ≈ 3,7 $.

## 4. Coûts prévisibles

| | Heroku (Basic + Essential-0 + R2) | Azure (VM + PostgreSQL managé) | Azure (tout sur la VM) |
|---|---|---|---|
| Année 1 | 12 $/mois, couverts par le crédit | services gratuits ; IP et disque sur les 100 $ | idem |
| Année 2 | couverts par le crédit | ≈ 26 $/mois + disque : **dépasse** 100 $/an | ≈ 12 $/mois + disque : dépasse 100 $/an |
| Après l'offre | à partir du mois 25 : ≈ 144 $/an | à ta charge | à ta charge |
| Fin des études | sans effet sur les 24 mois déjà accordés (à confirmer) | plus de renouvellement | plus de renouvellement |

Dans les deux cas : **nom de domaine** payant (prix non vérifié), facultatif au départ.
Il n'est pas vérifié que les services gratuits d'Azure repartent au renouvellement : le tableau suppose que non.

## 5. Sauvegarde et restauration

- Heroku : activer les sauvegardes quotidiennes de PostgreSQL ; copier les médias du stockage objet vers ta
  machine à intervalle régulier.
- Azure : sauvegardes du service managé (durée de conservation à vérifier) ou `pg_dump` planifié ; archive des
  médias copiée hors de la VM.
- Dans les deux cas : **faire une restauration d'essai avant d'ouvrir le site**
  ([commandes](operations.md#database)).

## 6. Recommandation

**Heroku (Basic + PostgreSQL Essential-0 + médias sur stockage objet S3)**, si tu as une carte acceptée et que
ton statut d'étudiant permet d'obtenir le crédit.

- Pour : aucun système à administrer, HTTPS automatique, 24 mois couverts, reste en ligne après l'année
  universitaire, pas de restriction d'usage liée à une offre d'enseignement.
- Contre : quelques adaptations du code, un compte de stockage en plus, 512 Mo de mémoire, planificateur moins
  précis, plateforme qui n'évolue plus beaucoup.

**Sinon, la VM Azure** : sans carte et sans changement de code, mais avec l'administration d'un serveur, 1 Go de
mémoire pour PHP et Node, et une facture après la première année. Une VM équivalente chez un autre hébergeur
reste possible (prix non étudié).

## 7. Avant de choisir

- Es-tu actuellement inscrit comme étudiant, et jusqu'à quand ?
- As-tu une carte bancaire utilisable en ligne à l'étranger ? (Acceptation des cartes camerounaises : non vérifié ;
  [conditions Heroku](https://devcenter.heroku.com/articles/account-verification).)
- Loi n° 2024/017 : les deux options sortent les données du Cameroun, ce qui demande une autorisation préalable
  (art. 32) : voir [analytics.md](analytics.md) §8. Ce n'est pas un avis juridique.
