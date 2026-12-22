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
    <form className="url-form" onSubmit={submit}>
      <input name="url" aria-label="Adresse du site" placeholder="https://votre-site.ca" required />
      <button>Analyser</button>
    </form>
  );
}
