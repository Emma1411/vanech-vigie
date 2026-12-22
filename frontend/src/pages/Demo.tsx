import Card from "../components/Card";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import type { Incident, Snapshot } from "../interfaces/api";
import { runDemo } from "../thunks/demoThunks";
import AssistantPanel from "../widgets/AssistantPanel";
import FindingList from "../widgets/FindingList";

const INCIDENTS: [Incident, string][] = [
  ["script", "Script injecté"],
  ["nameserver", "DNS détourné"],
  ["header", "Protection retirée"],
  ["certificate", "Certificat invalide"],
];

function State({ title, data, score }: { title: string; data: Snapshot; score: number }) {
  return (
    <Card title={title}>
      <p className="big">{score} / 100</p>
      <p>Scripts : {data.scripts?.join(", ")}</p>
      <p>DNS : {data.dns.NS?.join(", ")}</p>
      <p>CSP : {data.headers?.["content-security-policy"] ? "présente" : "absente"}</p>
      <p>Certificat : {data.tls?.valid ? "valide" : "non valide"}</p>
    </Card>
  );
}

export default function Demo() {
  const dispatch = useAppDispatch();
  const { incident, result, error } = useAppSelector((state) => state.demo);
  return (
    <>
      <h1>Comparer l'état sain et l'incident</h1>
      <p className="muted">Site fictif. Choisissez un scénario.</p>
      <div className="choices">
        {INCIDENTS.map(([id, label]) => (
          <button key={id} aria-pressed={id === incident} onClick={() => dispatch(runDemo(id))}>
            {label}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="hot-text">{error}</p>}
      {incident && result?.before && (
        <>
          <div className="grid">
            <State title="Avant" data={result.before} score={100} />
            <State title="Après" data={result.snapshot} score={result.score} />
          </div>
          <FindingList title="Ce qui a changé" items={[...result.changes, ...result.findings]} />
          <AssistantPanel subject={{ incident }} />
        </>
      )}
    </>
  );
}
