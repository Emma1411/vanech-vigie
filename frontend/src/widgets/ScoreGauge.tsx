export default function ScoreGauge({ score }: { score: number }) {
  const y = 170 - score * 1.6;
  return (
    <svg viewBox="0 0 200 180" role="img" aria-label={`Score ${score} sur 100`}>
      <rect x="40" y="10" width="36" height="160" fill="var(--bg)" stroke="var(--line)" />
      <rect x="40" y={y} width="36" height={170 - y} fill="var(--blue-900)" />
      <path d={`M30 ${y}H90`} stroke="var(--blue-500)" strokeWidth="2" />
      {[0, 25, 50, 75, 100].map((v) => (
        <text key={v} x="30" y={173 - v * 1.6} textAnchor="end" fill="var(--muted)" fontSize="9">{v}</text>
      ))}
      <text x="100" y="100" fill="var(--text)" fontSize="40">{score}</text>
    </svg>
  );
}
