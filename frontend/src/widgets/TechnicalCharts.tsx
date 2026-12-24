import { SEVERITY } from "../data/labels";
import type { Finding, Severity, Snapshot } from "../interfaces/api";

export function SeverityList({ items }: { items: Finding[] }) {
  return (
    <ul className="rows">
      {(Object.keys(SEVERITY) as Severity[]).reverse().map((level) => {
        const count = items.filter((i) => i.severity === level).length;
        const hot = count > 0 && (level === "high" || level === "critical");
        return (
          <li key={level} className={hot ? "hot-text" : ""}>
            <span>{SEVERITY[level]}</span><span>{count}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Certificate({ tls }: { tls: Snapshot["tls"] }) {
  if (!tls) return <p>Information indisponible.</p>;
  if (!tls.valid || tls.days_left === null) return <p className="hot-text">▲ Certificat non valide</p>;
  return (
    <>
      <p className="big mono">{tls.days_left} jours restants</p>
      <meter min={0} max={Math.max(90, tls.days_left)} value={tls.days_left} />
      <p className="muted">Émetteur : {tls.issuer ?? "inconnu"}</p>
    </>
  );
}

export function Protections({ headers }: { headers: Snapshot["headers"] }) {
  if (!headers) return <p>Information indisponible.</p>;
  return (
    <ul className="rows mono small">
      {Object.entries(headers).map(([name, present]) => (
        <li key={name}>
          <span>{name}</span>
          <span className={present ? "ok-text" : "hot-text"}>{present ? "Présent" : "▲ Absent"}</span>
        </li>
      ))}
    </ul>
  );
}

export function ScriptDomains({ scripts, fresh, compared }: { scripts: string[] | null; fresh: string[]; compared: boolean }) {
  if (!scripts) return <p>Information indisponible.</p>;
  if (!scripts.length) return <p className="muted">Aucun domaine tiers détecté.</p>;
  return (
    <div className="domains">
      {scripts.map((domain) => {
        const isNew = fresh.includes(domain);
        return (
          <div key={domain} className={isNew ? "domain hot" : "domain"}>
            <code>{domain}</code>
            <small>{isNew ? "▲ NOUVEAU" : compared ? "Connu" : ""}</small>
          </div>
        );
      })}
    </div>
  );
}
