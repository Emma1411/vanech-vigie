import PageHeader from "../components/PageHeader";

const NODES: [x: number, y: number, title: string, text: string][] = [
  [10, 20, "React", "TypeScript · Vite"],
  [220, 20, "Cloudflare Worker", "Proxy · Limite de débit"],
  [430, 20, "FastAPI sur Cloud Run", "Turnstile · Relevés"],
  [260, 140, "Upstash Redis", "Cache · Historique · Alertes"],
  [540, 140, "Gmail SMTP", "Codes · Rapports · Alertes"],
];

export default function About() {
  return (
    <div className="home">
      <PageHeader eyebrow="PROJET PORTFOLIO" title="À propos de Vanech Vigie">
        Service conçu et réalisé par MBENGALA EMMANUEL VANECH pour observer un site web depuis
        l'extérieur, détecter ce qui change et expliquer chaque risque sans jargon.
      </PageHeader>
      <section className="card">
        <h2>Architecture technique</h2>
        <svg viewBox="0 0 740 210" role="img" aria-label="React, Cloudflare Worker, FastAPI, Redis et Gmail">
          <path d="M180 50H220M390 50H430M490 80V110H345V140M540 80V110H625V140" fill="none" stroke="var(--blue-500)" />
          {NODES.map(([x, y, title, text]) => (
            <g key={title} textAnchor="middle">
              <rect x={x} y={y} width="170" height="60" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 85} y={y + 26} fill="var(--text)" fontSize="13">{title}</text>
              <text x={x + 85} y={y + 45} fill="var(--muted)" fontSize="10">{text}</text>
            </g>
          ))}
        </svg>
        <a href="https://github.com/Emma1411/vanech-vigie">Code source sur GitHub</a>
      </section>
    </div>
  );
}
