import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { Watch, WatchSettings } from "../interfaces/api";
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
    <form className="card form" onSubmit={submit}>
      {sent ? (
        <label>Code à 6 chiffres <input name="code" pattern="\d{6}" required /></label>
      ) : (
        <>
          <label>Courriel <input name="email" type="email" required /></label>
          <label>Site <input name="url" type="url" defaultValue={url} placeholder="https://votre-site.ca" required /></label>
        </>
      )}
      <button>{sent ? "Activer la surveillance" : "Recevoir un code"}</button>
      <p role="status">{message}</p>
    </form>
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

export default function Alerts() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get("token");
  return (
    <>
      <h1>Alertes par courriel</h1>
      <p className="muted">Sans mot de passe ni réglage DNS.</p>
      {token ? <Manage token={token} /> : <Create />}
    </>
  );
}
