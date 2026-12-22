import type { ReactNode } from "react";

export default function Card({ title, meaning, children }: { title: string; meaning?: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      {children}
      {meaning && <p className="muted">Ce que ça veut dire : {meaning}</p>}
    </section>
  );
}
