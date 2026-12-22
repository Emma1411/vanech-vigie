export default function Security() {
  return (
    <>
      <h1>Protections et limites</h1>
      <ul className="card">
        <li>Turnstile, défi d'entrée, sessions de 30 minutes et jeton CSRF.</li>
        <li>Quotas par visiteur et globaux.</li>
        <li>Adresses internes refusées et redirections revérifiées.</li>
      </ul>
      <p className="card">Analyse passive de la page publique : aucun test d'intrusion. Elle ne confirme pas une attaque et ne remplace pas un audit.</p>
    </>
  );
}
