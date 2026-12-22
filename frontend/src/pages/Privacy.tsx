export default function Privacy() {
  return (
    <>
      <h1>Confidentialité</h1>
      <ul className="card">
        <li>Résultats : 15 minutes. Référence et historique : 7 jours. Session : 30 minutes.</li>
        <li>Alertes : courriel et site conservés jusqu'à suppression.</li>
        <li>Les courriels envoyés restent dans la boîte Gmail jusqu'à son nettoyage.</li>
        <li>L'adresse IP est transformée en empreinte pour les quotas.</li>
        <li>Le nom du site et les constats vont à DeepSeek (Chine) à votre demande.</li>
        <li>Hébergement : Cloudflare, Google Cloud et Upstash.</li>
      </ul>
    </>
  );
}
