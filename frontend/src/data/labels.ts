export const LABELS: Record<string, [title: string, meaning: string, action: string]> = {
  unreachable: ["Site injoignable", "Le site n'a pas répondu.", "Vérifiez votre hébergement."],
  tls_invalid: ["Certificat non valide", "Les visiteurs verront un avertissement.", "Renouvelez le certificat."],
  tls_expiring: ["Certificat bientôt expiré", "Le site affichera une alerte à l'expiration.", "Renouvelez-le maintenant."],
  header_missing: ["Protection absente", "Le navigateur est moins bien protégé.", "Ajoutez cet en-tête au serveur."],
  header_removed: ["Protection retirée", "Un en-tête présent a disparu.", "Vérifiez le dernier déploiement."],
  new_script: ["Nouveau script tiers", "Un programme externe inconnu a été ajouté.", "Confirmez qu'il est voulu, sinon retirez-le."],
  tls_issuer_changed: ["Émetteur du certificat changé", "Le certificat vient d'une autre autorité.", "Confirmez ce changement."],
  dns_ns_changed: ["Serveurs DNS changés", "Le contrôle du domaine a peut-être changé.", "Vérifiez votre registraire sans tarder."],
  dns_mx_changed: ["Serveurs de courriel changés", "Vos courriels peuvent être détournés.", "Vérifiez la configuration DNS."],
  dns_a_changed: ["Adresse du site changée", "Le site pointe vers un autre serveur.", "Confirmez la migration."],
  dns_aaaa_changed: ["Adresse IPv6 changée", "Le site pointe vers un autre serveur.", "Confirmez la migration."],
};

export const SEVERITY = { low: "Faible", medium: "Moyen", high: "Élevé", critical: "Critique" };

export const HEADER_HELP: Record<string, string> = {
  "strict-transport-security": "Le navigateur n'est pas obligé d'utiliser HTTPS.",
  "content-security-policy": "Rien ne limite ce que la page peut charger.",
  "x-content-type-options": "Le navigateur peut mal deviner le type d'un fichier.",
  "x-frame-options": "Un autre site pourrait intégrer votre page pour piéger des clics.",
  "referrer-policy": "L'adresse de vos pages peut être transmise à d'autres sites.",
};
