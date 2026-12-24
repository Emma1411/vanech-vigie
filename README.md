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

## Architecture

- **Frontend** : React, TypeScript, Redux Toolkit, React Router et Vite.
- **Backend** : FastAPI, Redis, Pydantic et Uvicorn.
- **Proxy et ressources statiques** : Cloudflare Worker, Turnstile et Cloudflare Assets.
- **Production backend** : Google Cloud Run.
- **Infrastructure** : Terraform avec Secret Manager, Workload Identity Federation, Artifact Registry et Cloud Run.
- **Courriels** : SMTP configuré via les secrets de production.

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
