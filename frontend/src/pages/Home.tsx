import { Link } from "react-router-dom";
import SeverityTag from "../components/SeverityTag";
import UrlForm from "../components/UrlForm";

export default function Home() {
  return (
    <>
      <div className="split">
        <div>
          <h1 className="hero">Qu'est-ce qui a changé sur votre site ?</h1>
          <p className="muted">Scripts, certificat, DNS et protections : observés de l'extérieur, expliqués clairement.</p>
          <UrlForm />
          <Link to="/demo">Voir les 4 incidents de démonstration →</Link>
        </div>
        <figure className="card">
          <svg viewBox="0 0 400 260" role="img" aria-label="Illustration d'une anomalie">
            {[40, 90, 140, 190].map((y) => (
              <path key={y} d={`M0 ${y}C130 ${y} 210 140 270 130S350 ${y + 40} 400 ${y + 30}`} fill="none" stroke="var(--blue-700)" />
            ))}
            <path d="M270 118l12 20h-24z" fill="var(--alert)" />
          </svg>
          <figcaption className="muted">Illustration : une anomalie déforme les courbes.</figcaption>
        </figure>
      </div>
      <section className="card">
        <p className="muted">Exemple de constat · données fictives</p>
        <h2>Nouveau script tiers <SeverityTag level="high" /></h2>
        <p>Un programme externe inconnu a été ajouté à la page. Confirmez qu'il est voulu, sinon retirez-le.</p>
      </section>
    </>
  );
}
