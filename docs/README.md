# Documentation générale

État au 1er janvier 2027. Ce document explique comment le portfolio est conçu et réalisé, et renvoie vers le
détail. **Rien n'est déployé.**

## 1. L'espace de travail

| Dossier | Rôle |
|---|---|
| `portfolio/` | L'application : site public, API des statistiques, CMS et tableau de bord |
| `design-exploration/` | Prototypes des directions A et C, maquettes et photographies originales |
| `docs/` | Ce document |

Les deux projets s'installent et se lancent indépendamment. La direction **A** est intégrée à l'application ;
la direction **C** reste une exploration.

## 2. Conception

- Une barre supérieure qui se transforme physiquement en rail latéral, sur une seule page et un seul DOM
  ([les deux modes de navigation](../portfolio/docs/navigation-modes.md)).
- Trois axes : génie logiciel, science des données, recherche. Thèmes clair, sombre et système ; anglais et
  français.
- Le tableau de bord reprend la charte de A.

## 3. Technologies

Laravel 13 (PHP 8.3+), Inertia 3, React 19, TypeScript, Vite, PostgreSQL 16, Node 24. Une seule application ;
la seule API à part est celle des statistiques. Détail et justification :
[architecture](../portfolio/docs/architecture.md).

## 4. Backend

| Couche | Emplacement |
|---|---|
| Requêtes HTTP (contrôleurs minces) | `portfolio/app/Http` |
| Déclaration des champs et validation | `portfolio/app/Content` |
| Opérations métier : publication, médias, contact, conservation | `portfolio/app/Services` |
| Statistiques | `portfolio/app/Analytics` |
| Modèles, migrations, contenu initial | `portfolio/app/Models`, `portfolio/database` |

Le backend ne dépend pas de l'habillage : un futur redesign remplace `resources/js` et `resources/css` et
conserve le reste.

## 5. CMS

- Un contenu publiable a une **copie de travail** et une **version publiée**. Le site public ne lit que la
  seconde ; la prévisualisation, réservée à l'administrateur, montre la première.
- États : brouillon, publié, archivé. Les adresses publiées qui changent redirigent (301).
- Les champs sont déclarés une seule fois (`app/Content`) : formulaires et validation en découlent.
- Médiathèque : images réencodées (métadonnées retirées), légendes, cadrage, remplacement. Un fichier n'est
  public que tant qu'un contenu publié l'utilise.

Mode d'emploi : [tableau de bord](../portfolio/docs/dashboard.md).

## 6. Données et relations

| Domaine | Entités | Relations principales |
|---|---|---|
| Identité | profil, réglages, liens sociaux | profil → photo |
| Structure | navigation, pages, modèles de page, redirections | navigation → parent, page |
| Travaux | projets, catégories | projet ↔ compétences |
| Parcours | expériences, formations | expérience ↔ compétences, → projet, recherche |
| Recherche | travaux de recherche, organisations, personnes, productions | recherche ↔ organisations, personnes, compétences |
| Reconnaissance | certifications, distinctions, participations | certification ↔ compétences |
| Fichiers | médias, documents (CV) | document → média |
| Messages et historique | messages de contact, journal d'activité | |
| Mesure | événements, totaux quotidiens, état | aucune relation avec les contenus |

## 7. Contrats entre frontend et backend

Les pages reçoivent des tableaux construits par `App\Services\PublicContent`, typés dans
`portfolio/resources/js/types.ts`. Les trois se modifient ensemble :
[contrats de données](../portfolio/docs/data-contracts.md).

## 8. Statistiques

Elles sont **désactivées**. Il faut deux réglages (`ANALYTICS_COLLECTION=true` et la date de revue juridique
`ANALYTICS_LEGAL_REVIEW`), un environnement de production, puis le consentement du visiteur. Ni adresse IP ni
empreinte de navigateur ne sont enregistrées. Le reste de l'application n'en dépend pas.
[Spécification et cadre juridique](../portfolio/docs/analytics.md) ·
[brouillon de notice de confidentialité](../portfolio/docs/privacy-notice-draft.md).

## 9. Conservation des données

Toutes les durées sont dans `portfolio/config/retention.php`.

| Donnée | Durée proposée |
|---|---|
| Événements détaillés | 13 mois |
| Totaux quotidiens sans identifiant | 24 mois |
| Messages de contact | **à décider** : tant qu'elle ne l'est pas, rien n'est supprimé |

La purge et l'effacement d'un visiteur sont décrits dans [exploitation](../portfolio/docs/operations.md).

Le **formulaire de contact** est ouvert en local, et fermé en production tant qu'il n'est pas activé et que la
revue juridique n'est pas datée.

## 10. Sécurité

Un seul administrateur, sans inscription ; sessions avec expiration, protection CSRF, limitation des
tentatives ; toutes les autorisations côté serveur ; contenu traité comme des données et jamais comme du
code ; politique de sécurité du contenu. Détail : [architecture §5](../portfolio/docs/architecture.md).

## 11. Installation, maintenance, déploiement

```bash
cd portfolio && nvm use && bin/setup   # une fois
composer dev                           # http://localhost:8000, tableau de bord : /admin

cd design-exploration && nvm use && npm install && npm run dev   # http://127.0.0.1:5199
```

- [Installation et commandes](../portfolio/README.md)
- [Sauvegardes, tâches planifiées, besoins d'un déploiement](../portfolio/docs/operations.md)
- [Contenus à vérifier](../portfolio/docs/content-to-verify.md)
- [Comparaison d'hébergement](../portfolio/docs/hosting.md) (aucun hébergeur choisi)

## 12. Avant de pousser ou partager le dépôt

- L'historique publié de l'ancien site doit d'abord être purgé de ses coordonnées personnelles. La procédure et son
  rapport sont conservés hors du dépôt. Ne rien pousser avant : un envoi depuis un ancien clone réintroduirait les
  données.
- Après la purge, régler pour ce dépôt une adresse de commit qui ne soit pas personnelle (adresse `noreply` de
  GitHub).
