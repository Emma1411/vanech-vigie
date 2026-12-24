import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export default function UrlForm() {
  const navigate = useNavigate();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let url = String(new FormData(event.currentTarget).get("url")).trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    navigate(`/resultat?url=${encodeURIComponent(url)}`);
  }
  return (
    <form onSubmit={submit}>
      <label className="url-label" htmlFor="url">Adresse du site à observer</label>
      <div className="url-form">
        <input id="url" name="url" placeholder="https://votre-site.ca" required />
        <button>Lancer le relevé</button>
      </div>
    </form>
  );
}
