import { SEVERITY } from "../data/labels";
import type { Severity } from "../interfaces/api";

export default function SeverityTag({ level }: { level: Severity }) {
  const hot = level === "high" || level === "critical";
  return (
    <span className={hot ? "tag hot" : "tag"}>
      {hot ? "▲" : "△"} {SEVERITY[level]}
    </span>
  );
}
