# Vanech Vigie

Vanech Vigie est un service de surveillance externe qui relève les changements techniques visibles d'un site web, les compare à un relevé précédent et les présente en français clair.

Production : https://vigie-production.mbengalaemmanuel.workers.dev

## Fonctionnalités

- Analyse des disponibilités, redirections, certificats, DNS et en-têtes de sécurité.
- Détection des nouveaux domaines de scripts tiers.
- Score de santé et historique des relevés.
- Démonstrations locales de quatre incidents fréquents.
- Alertes par courriel avec code à usage unique.
- Rapports envoyés par courriel.
- Détection des changements de surfaces et règles de sécurité raisonnables.
- Interface responsive adaptée aux ordinateurs, tablettes et mobiles.

## Technologies et outils

### Application

- **Interface web** : React 19, TypeScript 6, Vite 8, Redux Toolkit et React Router. ESLint sert au lint; les polices IBM Plex Mono, IBM Plex Sans et Newsreader sont intégrées au frontend.
- **API** : Python 3.12, FastAPI, Uvicorn et Pydantic Settings. `httpx2` sert aux requêtes HTTP et `dnspython` aux vérifications DNS.
- **Redis** : Redis 7 (`redis:7-alpine` en local) avec le client Python `redis`. Il stocke notamment les sessions, quotas, cache, historique et données des alertes. L'API lit son URL depuis `VV_REDIS_URL`; Compose utilise un mot de passe réservé au développement.
- **Courriels** : SMTP sur TLS, configuré par variables secrètes; aucun identifiant n'est stocké dans le dépôt.
- **Protection contre les robots** : Cloudflare Turnstile, validé par le frontend et l'API.

### Développement et tests

- **Conteneurs locaux** : Docker et Docker Compose; l'image API est multi-étape et basée sur Python 3.12 Alpine.
- **Tests backend** : pytest, pytest-cov et fakeredis; la CI exige au moins 90 % de couverture.
- **Qualité Python** : Ruff pour les contrôles et le formatage.
- **Frontend** : Node.js/npm, TypeScript, Vite et ESLint. La CI construit le frontend; le lint est disponible localement avec `npm run lint`.

### Hébergement, infrastructure et livraison

- **Frontend et proxy** : Cloudflare Workers, Workers Assets, Wrangler et Cloudflare Turnstile. Le Worker relaie les appels API et exécute la tâche planifiée de surveillance.
- **API en production** : Google Cloud Run; les images sont stockées dans Artifact Registry et les secrets dans Secret Manager.
- **Infrastructure as code** : Terraform avec le provider Google Cloud.
- **Authentification du déploiement** : GitHub Actions OIDC / Workload Identity Federation, sans clé de compte de service persistante dans le dépôt.
- **Automatisation** : GitHub Actions pour la CI et le déploiement après réussite des contrôles sur `main`.

### Outils de sécurité

- **Trivy** analyse l'image Docker et bloque les vulnérabilités High/Critical corrigeables.
- **Nmap**, **OWASP ZAP Baseline** et **Nuclei** contrôlent l'environnement Docker éphémère; les seuils bloquants sont décrits dans [SECURITY.md](SECURITY.md).
- **CodeQL** analyse le code Python et les workflows GitHub Actions; **Dependabot** surveille les dépendances configurées dans le dépôt.
- **Burp Suite** est réservé aux tests manuels autorisés et n'est pas exécuté dans la CI.

Les versions des outils configurés et les limites exactes des scans sont définies dans les fichiers de dépendances et workflows. Les versions Wrangler et certaines images d'analyse dépendent de la configuration du déploiement ou de tags maintenus.

## Démarrage local

### Docker

```bash
docker compose up --build
```

- API : http://localhost:8000/api/health
- Documentation de développement : http://localhost:8000/docs
- Interface : démarrée séparément avec les commandes ci-dessous

### Frontend

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Le développement utilise la cible locale configurée dans le frontend, avec une API disponible sur `http://localhost:8000`.

## Vérifications

```bash
cd frontend
npm run build
npm run lint

cd ../backend
python -m pytest --cov=app --cov-report=term --cov-fail-under=90
python -m ruff check .
python -m ruff format --check .
```

## Sécurité et CI

La CI vérifie automatiquement :

- Les tests backend et la couverture minimale de 90 %.
- Les règles Ruff et le formatage Python.
- Le build frontend.
- Les vulnérabilités élevées ou critiques corrigeables dans l'image Docker avec Trivy.
- Nmap sur un environnement Docker éphémère.
- OWASP ZAP Baseline sur l'API éphémère.
- Nuclei sur les sévérités High/Critical.

Toute rupture bloquante entraîne l'arrêt du pipeline. Les rapports ZAP, Nuclei et Nmap sont publiés comme artefacts GitHub Actions.

Les tests Burp Suite restent hors pipeline : ils doivent être faits manuellement avec autorisation sur un environnement contrôlé.

Consultez [SECURITY.md](SECURITY.md) pour les limites, les usages autorisés et le signalement de vulnérabilités.

## Infrastructure

Les configurations Terraform se trouvent dans `infra/terraform/`.

- `main.tf` : APIs Google, registre d'images, Secret Manager, comptes de service et Cloud Run.
- `github.tf` : Workload Identity Federation et permissions dédiées au déploiement GitHub Actions.

Les secrets ne sont jamais stockés dans le dépôt. Ils sont configurés dans Secret Manager, GitHub Environment `production` ou les variables d'environnement locales.

## Déploiement

Chaque push sur `main` déclenche :

1. La CI complète avec les gates de sécurité.
2. Une revue automatique des résultats bloquants.
3. Le déploiement backend sur Google Cloud Run.
4. Le déploiement frontend sur Cloudflare Workers.
5. Des vérifications HTTP en production.

## Auteur

Projet portfolio réalisé par **MBENGALA EMMANUEL VANECH**.

Code source : https://github.com/Emma1411/vanech-vigie
