import SeverityTag from "../components/SeverityTag";
import { HEADER_HELP, LABELS } from "../data/labels";
import type { Finding } from "../interfaces/api";

export default function FindingList({ title, items }: { title: string; items: Finding[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {!items.length && <p className="muted">Rien à signaler.</p>}
      {items.map((item) => {
        const [name, meaning, action] = LABELS[item.code] ?? [item.code, "", ""];
        const hot = item.severity === "high" || item.severity === "critical";
        return (
          <article className={hot ? "card finding hot" : "card finding"} key={item.code + item.detail}>
            <h3><SeverityTag level={item.severity} /> {name} : {item.detail}</h3>
            <div className="finding-body">
              <div><strong>Ce que ça veut dire</strong><p className="muted">{HEADER_HELP[item.detail] ?? meaning}</p></div>
              <div><strong>Quoi faire</strong><p>{action}</p></div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
