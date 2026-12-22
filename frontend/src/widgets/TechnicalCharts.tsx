import { SEVERITY } from "../data/labels";
import type { Finding, Severity, Snapshot } from "../interfaces/api";

export function SeverityStrata({ items }: { items: Finding[] }) {
  const levels = (Object.keys(SEVERITY) as Severity[])
    .reverse()
    .map((level) => ({ level, count: items.filter((i) => i.severity === level).length }))
    .filter((l) => l.count);
  if (!levels.length) return <p>Aucun problème détecté.</p>;
  return (
    <>
      <div className="strata">
        {levels.map((l) => <span key={l.level} className={l.level} style={{ flex: l.count }} />)}
      </div>
      {levels.map((l) => <p key={l.level}>{l.count} · {SEVERITY[l.level]}</p>)}
    </>
  );
}

export function CertificateRuler({ tls }: { tls: Snapshot["tls"] }) {
  if (!tls) return <p>Information indisponible.</p>;
  if (!tls.valid || tls.days_left === null) return <p className="hot-text">▲ Certificat non valide</p>;
  return (
    <>
      <meter min={0} max={Math.max(90, tls.days_left)} value={tls.days_left} />
      <p>{tls.days_left} jours restants</p>
      <p className="muted">Émetteur : {tls.issuer ?? "inconnu"}</p>
    </>
  );
}

export function HeaderFlags({ headers }: { headers: Snapshot["headers"] }) {
  if (!headers) return <p>Information indisponible.</p>;
  return (
    <ul className="flags">
      {Object.entries(headers).map(([name, present]) => (
        <li key={name} className={present ? "" : "muted"}>
          {present ? "⚑ Présent" : "⚐ Absent"} <code>{name}</code>
        </li>
      ))}
    </ul>
  );
}

export function ScriptMap({ host, scripts, fresh }: { host: string; scripts: string[] | null; fresh: string[] }) {
  if (!scripts) return <p>Information indisponible.</p>;
  if (!scripts.length) return <p>Aucun domaine tiers détecté.</p>;
  const shown = scripts.slice(0, 10);
  const height = shown.length * 36;
  return (
    <>
      <svg viewBox={`0 0 600 ${height}`} role="img" aria-label="Carte des scripts tiers">
        <text x="0" y={height / 2} fill="var(--text)" fontSize="13">{host.slice(0, 28)}</text>
        {shown.map((domain, i) => {
          const y = i * 36 + 18;
          const color = fresh.includes(domain) ? "var(--alert)" : "var(--blue-700)";
          return (
            <g key={domain}>
              <path d={`M210 ${height / 2}C270 ${height / 2} 260 ${y} 320 ${y}`} fill="none" stroke={color} />
              <text x="328" y={y + 4} fill={color} fontSize="12">
                {domain.slice(0, 34)}{fresh.includes(domain) ? " ▲ nouveau" : ""}
              </text>
            </g>
          );
        })}
      </svg>
      {scripts.length > 10 && <p className="muted">+ {scripts.length - 10} autres</p>}
    </>
  );
}
