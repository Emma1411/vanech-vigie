import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "../components/Card";
import Icon from "../components/Icon";
import SeverityTag from "../components/SeverityTag";
import UrlForm from "../components/UrlForm";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import type { Severity } from "../interfaces/api";
import { runScan } from "../thunks/scanThunks";
import EmailReport from "../widgets/EmailReport";
import FindingList from "../widgets/FindingList";
import HistoryChart from "../widgets/HistoryChart";
import ScoreGauge from "../widgets/ScoreGauge";
import { Certificate, Protections, ScriptDomains, SeverityList } from "../widgets/TechnicalCharts";

const RANK: Severity[] = ["low", "medium", "high", "critical"];

export default function Result() {
  const url = useSearchParams()[0].get("url");
  const dispatch = useAppDispatch();
  const scan = useAppSelector((state) => state.scan);
  const [mail, setMail] = useState(false);

  useEffect(() => {
    if (url && url !== scan.url) dispatch(runScan(url));
  }, [url, scan.url, dispatch]);

  if (!url) return <><h1>Analyser un site</h1><UrlForm /></>;
  if (scan.error)
    return (
      <>
        <p role="alert" className="hot-text">{scan.error}</p>
        <button onClick={() => dispatch(runScan(url))}>Réessayer</button>
      </>
    );
  const result = scan.result;
  if (!result || scan.url !== url) return <p role="status">Analyse en cours…</p>;

  const { snapshot } = result;
  const all = [...result.changes, ...result.findings];
  const worst = RANK[Math.max(-1, ...all.map((i) => RANK.indexOf(i.severity)))];
  const urgent = all.filter((i) => i.severity === "high" || i.severity === "critical").length;

  return (
    <div className="analysis">
      <section className="card">
        <div className="between">
          <div className="mono small">
            <p>{url} · HTTP {snapshot.status ?? "?"}</p>
            <p className="muted">
              Relevé du {new Date(snapshot.scanned_at * 1000).toLocaleString("fr-CA")} · Adresse finale : {snapshot.final_url}
            </p>
          </div>
          <div className="actions no-print">
            <button className="ghost" onClick={() => dispatch(runScan(url))}><Icon name="refresh" /> Relancer</button>
            <Link className="button" to={`/alertes?url=${encodeURIComponent(url)}`}><Icon name="bell" /> Surveiller ce site</Link>
            <button className="ghost" onClick={() => window.print()}><Icon name="print" /> Exporter en PDF</button>
            <button className="ghost" onClick={() => setMail(!mail)}><Icon name="mail" /> Envoyer par courriel</button>
          </div>
        </div>
        <div className="between verdict">
          <h2>{urgent ? `${urgent} point(s) demandent votre attention rapidement.` : "Aucun risque élevé détecté."}</h2>
          {worst && <SeverityTag level={worst} />}
        </div>
      </section>
      {mail && <EmailReport key={url} subject={{ url }} />}

      <div className="row-a">
        <Card title="Score de santé"><ScoreGauge score={result.score} history={result.history} /></Card>
        <Card title="Évolution du site"><HistoryChart history={result.history} /></Card>
      </div>
      <div className="grid">
        <Card title="Problèmes par gravité"><SeverityList items={all} /></Card>
        <Card title="Certificat TLS"><Certificate tls={snapshot.tls} /></Card>
        <Card title="Protections du navigateur"><Protections headers={snapshot.headers} /></Card>
      </div>
      <Card title="Domaines de scripts tiers">
        <ScriptDomains scripts={snapshot.scripts} compared={result.has_reference}
          fresh={result.changes.filter((c) => c.code === "new_script").map((c) => c.detail)} />
      </Card>
      <FindingList title="Changements et constats" items={all} />
      <details className="card">
        <summary>Enregistrements DNS (NS, A, AAAA, MX)</summary>
        {Object.entries(snapshot.dns).map(([type, values]) => (
          <p key={type}><code>{type} : {values?.join(", ") || "aucun"}</code></p>
        ))}
      </details>
    </div>
  );
}
