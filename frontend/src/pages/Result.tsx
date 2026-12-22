import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "../components/Card";
import UrlForm from "../components/UrlForm";
import AssistantPanel from "../widgets/AssistantPanel";
import EmailReport from "../widgets/EmailReport";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { runScan } from "../thunks/scanThunks";
import FindingList from "../widgets/FindingList";
import HistoryChart from "../widgets/HistoryChart";
import ScoreGauge from "../widgets/ScoreGauge";
import { CertificateRuler, HeaderFlags, ScriptMap, SeverityStrata } from "../widgets/TechnicalCharts";

export default function Result() {
  const url = useSearchParams()[0].get("url");
  const dispatch = useAppDispatch();
  const scan = useAppSelector((state) => state.scan);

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

  const all = [...result.changes, ...result.findings];
  const urgent = all.filter((i) => i.severity === "high" || i.severity === "critical").length;
  const { snapshot } = result;
  return (
    <>
      <p className="muted">{snapshot.final_url} · HTTP {snapshot.status ?? "?"} · {snapshot.response_ms ?? "?"} ms</p>
      <h1>{urgent ? `${urgent} point(s) demandent votre attention rapidement.` : "Aucun risque élevé détecté."}</h1>
      {!result.has_reference && <p className="muted">Premier relevé : il servira de référence.</p>}
      <p className="no-print">
        <Link to={`/alertes?url=${encodeURIComponent(url)}`}>Surveiller ce site</Link>{" "}
        <button onClick={() => window.print()}>Exporter en PDF</button>
        {" "}
        <button onClick={() => dispatch(runScan(url))}>Relancer l'analyse</button>
        <span className="muted"> Relevé de {new Date(snapshot.scanned_at * 1000).toLocaleTimeString("fr-CA")}</span>
      </p>
      <div className="grid">
        <Card title="Score de santé"><ScoreGauge score={result.score} /></Card>
        <Card title="Évolution du site"><HistoryChart history={result.history} /></Card>
        <Card title="Problèmes par gravité"><SeverityStrata items={all} /></Card>
        <Card title="Certificat" meaning="le temps restant avant expiration."><CertificateRuler tls={snapshot.tls} /></Card>
        <Card title="Protections du navigateur"><HeaderFlags headers={snapshot.headers} /></Card>
        <Card title="Scripts tiers" meaning="les autres sites qui exécutent du code chez vous.">
          <ScriptMap host={snapshot.host} scripts={snapshot.scripts}
            fresh={result.changes.filter((c) => c.code === "new_script").map((c) => c.detail)} />
        </Card>
      </div>
      <FindingList title="Changements" items={result.changes} />
      <FindingList title="Constats" items={result.findings} />
      <details className="card">
        <summary>Enregistrements DNS</summary>
        {Object.keys(snapshot.dns).map((type) => {
          const values = snapshot.dns[type];
          return <p key={type}><code>{type} : {values?.join(", ") || "aucun"}</code></p>;
        })}
      </details>
      <EmailReport key={url} subject={{ url }} />
      <AssistantPanel subject={{ url }} />
    </>
  );
}
