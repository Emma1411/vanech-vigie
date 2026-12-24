import PageHeader from "../components/PageHeader";

const COLUMNS = {
  "Protections en place": [
    "Défi et Cloudflare Turnstile avant toute session.",
    "Blocage des adresses IP locales ou privées, redirections revérifiées.",
    "Limites de fréquence sur les relevés et les envois de codes.",
    "Code à usage unique avant une alerte ou un rapport.",
  ],
  "Limites assumées": [
    "Observation externe : ni code source privé ni journaux serveur.",
    "Aucun test d'intrusion sur le site observé.",
    "Les pages protégées par authentification restent inaccessibles.",
    "Un score élevé n'est pas une garantie absolue.",
  ],
};

export default function Security() {
  return (
    <div className="home">
      <PageHeader eyebrow="CADRE TECHNIQUE" title="Sécurité : protections et limites">
        Vanech Vigie observe sans accéder aux systèmes internes des sites.
      </PageHeader>
      <div className="grid">
        {Object.entries(COLUMNS).map(([title, items]) => (
          <section className="card" key={title}>
            <h2>{title}</h2>
            {items.map((item) => <p key={item}>{item}</p>)}
          </section>
        ))}
      </div>
    </div>
  );
}
