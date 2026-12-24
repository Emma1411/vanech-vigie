import type { Result } from "../interfaces/api";

export default function HistoryChart({ history }: { history: Result["history"] }) {
  if (history.length < 2) return <p>Premier relevé : la courbe apparaîtra au prochain.</p>;
  const x = (i: number) => 10 + (i * 380) / (history.length - 1);
  const max = Math.max(1, ...history.map((p) => p.response_ms ?? 0));
  const score = history.map((p, i) => `${x(i)},${130 - p.score * 1.2}`).join(" ");
  const time = history
    .map((p, i) => (p.response_ms === null ? "" : `${x(i)},${130 - (p.response_ms / max) * 120}`))
    .join(" ");
  return (
    <>
      <svg viewBox="0 0 400 140" role="img" aria-label="Évolution du score et du temps de réponse">
        <path d="M10 10H390M10 70H390M10 130H390" stroke="var(--line)" />
        <polyline points={score} fill="none" stroke="var(--blue-500)" strokeWidth="2" />
        <polyline points={time} fill="none" stroke="var(--blue-200)" strokeDasharray="4 4" />
        {history.map((p, i) => (
          <circle key={i} cx={x(i)} cy={130 - p.score * 1.2} r="4" fill="var(--blue-500)">
            <title>{`Score ${p.score}, ${p.response_ms ?? "?"} ms`}</title>
          </circle>
        ))}
      </svg>
      <p className="muted">Ligne pleine : score. Pointillés : temps de réponse (maximum {max} ms).</p>
      <div className="between muted">
        <span>{new Date(history[0].t * 1000).toLocaleDateString("fr-CA")}</span>
        <span>{new Date(history[history.length - 1].t * 1000).toLocaleDateString("fr-CA")}</span>
      </div>
    </>
  );
}
