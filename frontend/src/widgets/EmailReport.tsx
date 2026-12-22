import { useState, type FormEvent } from "react";
import type { Subject } from "../interfaces/api";
import { requestReportCode, sendReport } from "../services/email";

export default function EmailReport({ subject }: { subject: Subject }) {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = String(new FormData(form).get("value"));
    try {
      if (sent) await sendReport(value);
      else await requestReportCode(subject, value);
      setMessage(sent ? "Rapport envoyé." : "Code envoyé. Vérifiez aussi les indésirables.");
      setSent(!sent);
      form.reset();
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  return (
    <section className="card no-print">
      <h2>Recevoir le rapport</h2>
      <form className="url-form" onSubmit={submit}>
        <input key={String(sent)} name="value" type={sent ? "text" : "email"} required
          aria-label={sent ? "Code à 6 chiffres" : "Courriel"}
          placeholder={sent ? "Code à 6 chiffres" : "Votre courriel"} />
        <button>{sent ? "Envoyer le rapport" : "Recevoir un code"}</button>
      </form>
      <p role="status">{message}</p>
    </section>
  );
}
