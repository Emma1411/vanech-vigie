import { useEffect, useState, type FormEvent } from "react";
import SeverityTag from "../components/SeverityTag";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import type { Subject } from "../interfaces/api";
import { changeSubject } from "../slices/assistantSlice.ts";
import { askQuestion, explainSubject } from "../thunks/assistantThunks";

const IDEAS = ["Quel est le risque pour mes visiteurs ?", "Que dois-je corriger en premier ?"];

export default function AssistantPanel({ subject }: { subject: Subject }) {
  const [open, setOpen] = useState(false);
  const dispatch = useAppDispatch();
  const { explanation, messages, loading, error } = useAppSelector((state) => state.assistant);
  const key = JSON.stringify(subject);

  useEffect(() => {
    dispatch(changeSubject(key));
  }, [key, dispatch]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    dispatch(askQuestion({ subject, question: String(new FormData(form).get("question")) }));
    form.reset();
  }

  if (!open) return <button className="fab no-print" onClick={() => setOpen(true)}>Assistant IA</button>;
  return (
    <aside className="drawer no-print" aria-label="Assistant d'analyse">
      <button onClick={() => setOpen(false)}>Fermer</button>
      <h2>Assistant d'analyse</h2>
      <button disabled={loading} onClick={() => dispatch(explainSubject(subject))}>Expliquer ce relevé</button>
      {explanation && (
        <div className="card">
          <SeverityTag level={explanation.risk} />
          <p>{explanation.summary}</p>
          <ul>{explanation.actions.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}
      {messages.map((m, i) => (
        <div className="card" key={i}><p className="muted">{m.question}</p><p>{m.answer}</p></div>
      ))}
      {IDEAS.map((q) => (
        <button key={q} disabled={loading} onClick={() => dispatch(askQuestion({ subject, question: q }))}>{q}</button>
      ))}
      <form className="url-form" onSubmit={submit}>
        <input name="question" aria-label="Votre question" minLength={3} maxLength={300} required />
        <button disabled={loading}>Demander</button>
      </form>
      {loading && <p role="status">Réflexion en cours…</p>}
      {error && <p role="alert" className="hot-text">{error}</p>}
      <p className="muted">Chaque question est indépendante. L'IA peut se tromper.</p>
    </aside>
  );
}
