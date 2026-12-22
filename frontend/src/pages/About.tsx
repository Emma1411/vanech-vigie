export default function About() {
  return (
    <>
      <h1>Comment fonctionne le poste de vigie</h1>
      <p>Conçu par MBENGALA EMMANUEL VANECH.</p>
      <ol className="card">
        <li>React et TypeScript : l'interface.</li>
        <li>Cloudflare Worker : proxy, limite de débit et planification.</li>
        <li>FastAPI sur Cloud Run : Turnstile, scans protégés contre le SSRF, score.</li>
        <li>Upstash Redis : sessions, cache, historique et abonnements.</li>
        <li>DeepSeek : explications à la demande. Gmail SMTP : courriels.</li>
      </ol>
      <a href="https://github.com/Emma1411/vanech-vigie">Code source sur GitHub</a>
    </>
  );
}
