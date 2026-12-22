import SeverityTag from "../components/SeverityTag";
import { HEADER_HELP, LABELS } from "../data/labels";
import type { Finding } from "../interfaces/api";

export default function FindingList({ title, items }: { title: string; items: Finding[] }) {
  return (
    <>
      <h2>{title}</h2>
      {!items.length && <p className="muted">Rien à signaler.</p>}
      {items.map((item) => {
        const [name, meaning, action] = LABELS[item.code] ?? [item.code, "", ""];
        return (
          <article className="card" key={item.code + item.detail}>
            <h3>{name} <SeverityTag level={item.severity} /></h3>
            <code>{item.detail}</code>
            <p>Ce que ça veut dire : {HEADER_HELP[item.detail] ?? meaning}</p>
            <p>Quoi faire : {action}</p>
          </article>
        );
      })}
    </>
  );
}
