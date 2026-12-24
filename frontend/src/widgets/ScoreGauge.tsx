import type { Result } from "../interfaces/api";

export default function ScoreGauge({ score, history }: { score: number; history: Result["history"] }) {
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const diff = previous ? score - previous.score : 0;
  return (
    <div className="gauge">
      <div className="gauge-bar" aria-hidden="true"><span style={{ height: `${score}%` }} /></div>
      <div>
        <p className="big mono">{score} / 100</p>
        <p className="muted">
          {!previous && "Premier relevé."}
          {previous && (diff === 0 ? "Stable" : `${diff < 0 ? "En baisse" : "En hausse"} de ${Math.abs(diff)} points`)}
          {previous && ` par rapport au relevé précédent (${previous.score} / 100).`}
        </p>
      </div>
    </div>
  );
}
