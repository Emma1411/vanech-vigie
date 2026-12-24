import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { Watch, WatchSettings } from "../interfaces/api";
import PageHeader from "../components/PageHeader";
import { confirmAlert, deleteWatch, getWatch, requestAlertCode, saveWatch } from "../services/alerts";

function Create() {
  const navigate = useNavigate();
  const url = useSearchParams()[0].get("url") ?? "";
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      if (sent) {
        const { manage_token } = await confirmAlert(String(data.get("code")));
        navigate(`/alertes#token=${manage_token}`, { replace: true });
        return;
      }
      await requestAlertCode(String(data.get("email")), String(data.get("url")));
      setSent(true);
      setMessage("Code envoyé par courriel.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  return (
    <>
      <Steps current={sent ? 2 : 1} />
      <form className="card alert-card" onSubmit={submit}>
        <h2>Activer une nouvelle alerte</h2>
        {sent ? (
          <label className="field">Code à 6 chiffres <input name="code" pattern="\d{6}" required /></label>
        ) : (
          <div className="grid">
            <label className="field">Adresse courriel <input name="email" type="email" placeholder="vous@domaine.ca" required /></label>
            <label className="field">Site à surveiller <input name="url" type="url" defaultValue={url} placeholder="https://votre-site.ca" required /></label>
          </div>
        )}
        <div className="form-end"><button>{sent ? "Activer la surveillance" : "Recevoir le code par courriel"}</button></div>
        <p role="status">{message}</p>
      </form>
    </>
  );
}

function Manage({ token }: { token: string }) {
  const [watch, setWatch] = useState<Watch | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getWatch(token).then(setWatch, (e: Error) => setMessage(e.message));
  }, [token]);

  async function run(task: () => Promise<unknown>, done: string) {
    try {
      await task();
      setMessage(done);
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const settings = {
      frequency: data.get("frequency"),
      threshold: data.get("threshold"),
      active: data.has("active"),
    } as WatchSettings;
    run(() => saveWatch(token, settings), "Réglages enregistrés.");
  }

  if (!watch) return <p role="status">{message || "Chargement…"}</p>;
  return (
    <form className="card form" onSubmit={save}>
      <h2>{watch.host}</h2>
      <label>Fréquence
        <select name="frequency" defaultValue={watch.frequency}>
          <option value="1h">Chaque heure</option>
          <option value="24h">Chaque jour</option>
        </select>
      </label>
      <label>M'alerter à partir de
        <select name="threshold" defaultValue={watch.threshold}>
          <option value="medium">Moyen</option>
          <option value="high">Élevé</option>
          <option value="critical">Critique</option>
        </select>
      </label>
      <label><input type="checkbox" name="active" defaultChecked={watch.active} /> Surveillance active</label>
      <button>Enregistrer</button>
      <button type="button" onClick={() => {
        if (window.confirm("Supprimer cette alerte ?"))
          run(async () => { await deleteWatch(token); setWatch(null); }, "Alerte supprimée.");
      }}>Supprimer</button>
      <p role="status">{message}</p>
    </form>
  );
}

function Steps({ current }: { current: number }) {
  return (
    <ol className="steps">
      {["Courriel et site", "Code de confirmation", "Gestion par lien privé"].map((label, i) => (
        <li key={label} aria-current={current === i + 1 ? "step" : undefined}>{i + 1}. {label}</li>
      ))}
    </ol>
  );
}

export default function Alerts() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get("token");
  return (
    <div className="home">
      <PageHeader eyebrow="VEILLE AUTOMATIQUE" title="Alertes par courriel">
        Recevez un avertissement lorsqu'un changement dépasse votre seuil. Aucun compte requis :
        un lien privé permet de gérer chaque alerte.
      </PageHeader>
      {token ? <><Steps current={3} /><Manage token={token} /></> : <Create />}
    </div>
  );
}
