import { Link } from "react-router-dom";
import UrlForm from "../components/UrlForm";

const CHECKS = [
  ["Disponibilité et redirections", "Adresse finale, code HTTP et temps de réponse"],
  ["Certificat et enregistrements DNS", "Validité, émetteur, jours restants, NS, A, AAAA, MX"],
  ["Protections du navigateur", "Présence ou absence des 5 en-têtes de sécurité"],
  ["Domaines de scripts tiers", "Repérage des nouveaux domaines externes chargés"],
];

export default function Home() {
  return (
    <div className="home">
      <header className="home-intro">
        <p className="eyebrow">OBSERVATION EXTERNE</p>
        <h1>Qu'est-ce qui a changé sur votre site ?</h1>
        <p className="lead">
          Vanech Vigie observe votre site depuis l'extérieur, relève les modifications techniques,
          évalue le risque et traduit chaque constat en français clair.
        </p>
      </header>

      <section className="home-form">
        <UrlForm />
        <div className="home-form-foot">
          <span className="example">
            EXEMPLE FICTIF : <code>https://atelier-maritime.exemple.ca</code>
          </span>
          <Link to="/demo">Voir la démonstration →</Link>
        </div>
      </section>

      <section className="home-checks">
        <div>
          <h2>Un relevé extérieur, sans installation</h2>
          <p className="muted">
            Aucun module à ajouter sur votre serveur. La vigie interroge uniquement ce qui est
            visible publiquement par les navigateurs.
          </p>
        </div>
        <ul>
          {CHECKS.map(([title, text]) => (
            <li key={title}>
              <strong>{title}</strong>
              <span className="muted">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
