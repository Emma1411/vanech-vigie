# Politique de sécurité

## Versions maintenues

Seule la branche `main` est maintenue. Le code déployé en production correspond au dernier commit publié après la réussite de la CI.

## Signaler une vulnérabilité

Ne publiez pas une vulnérabilité dans une issue publique. Utilisez l'onglet **Security → Report a vulnerability** du dépôt GitHub.

Un signalement utile contient :

- Une description claire de la vulnérabilité.
- Les étapes permettant de reproduire le problème.
- Les URL, les entrées ou les comptes concernés.
- Les résultats observés et les résultats attendus.
- Toute preuve limitée nécessaire à la confirmation, sans données réelles de tiers.

Ne tentez pas d'accéder à des données qui ne vous appartiennent pas, de contourner les protections de production ou d'interrompre le service.

## Périmètre autorisé

Les tests sont autorisés sur :

- Les environnements Docker locaux fournis par le dépôt.
- Les environnements staging explicitement autorisés.
- Les fonctionnalités publiques de la production, uniquement avec une utilisation raisonnable et non destructive.

Sont exclues les actions agressives ou destructrices :

- Déni de service ou saturation.
- Exploitation de comptes ou de données de tiers.
- Contournement de l'authentification ou modification durable de données.
- Scans à haut volume sur une cible non autorisée.
- Publication d'un secret ou d'une clé privée découverte.

## Protections intégrées

Vanech Vigie utilise notamment :

- Cloudflare Turnstile et un défi d'entrée avant la création de session.
- Des jetons de session, des cookies sécurisés et une protection CSRF.
- Des quotas sur les scans, les sessions, les courriels et les alertes.
- Une vérification des adresses publiques et une nouvelle validation des redirections.
- Des journaux sans conservation de données sensibles inutiles.
- HTTPS, des en-têtes sécurisés et une séparation des secrets.

## Tests automatisés

La CI bloque les changements sur lesquels :

- Trivy détecte une vulnérabilité High/Critical corrigeable dans l'image.
- OWASP ZAP détecte une alerte High/Critical.
- Nuclei détecte un résultat High/Critical.
- Nmap révèle une exposition réseau inattendue dans l'environnement éphémère.

Les rapports ZAP, Nuclei et Nmap sont conservés comme artefacts GitHub Actions. Les faux positifs sont examinés avant toute modification des seuils.

## Tests manuels

Burp Suite, les tests de logique métier et les tests de contrôle d'accès restent manuels. Ils doivent être réalisés uniquement sur un environnement autorisé, avec des comptes de test et une portée documentée.

## Limites

Une observation externe ne confirme pas une intrusion. Les résultats ne constituent ni une certification, ni une garantie absolue de sécurité. Vanech Vigie ne remplace pas un audit professionnel ni les tests internes réalisés par les équipes du site observé.
