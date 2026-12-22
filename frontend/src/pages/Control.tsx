import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import type { Challenge } from "../interfaces/api";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { getChallenge } from "../services/session";
import { openSession } from "../thunks/sessionThunks";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: object) => string;
      remove: (id: string) => void;
    };
  }
}

export default function Control() {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((state) => state.session);
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [token, setToken] = useState("");
  const [failure, setFailure] = useState("");
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getChallenge().then(setChallenge, (e: Error) => setFailure(e.message));
    let widget: string | undefined;
    let rendered = false;
    const timer = window.setInterval(() => {
      if (!window.turnstile || !box.current) return;
      window.clearInterval(timer);
      try {
        widget = window.turnstile.render(box.current, {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
          theme: "dark",
          appearance: "always",
          callback: (value: string) => {
            rendered = true;
            setToken(value);
            setFailure("");
          },
          "expired-callback": () => setToken(""),
          "error-callback": () => {
            setToken("");
            setFailure("La vérification Cloudflare a échoué. Rechargez la page et réessayez.");
          },
        });
        rendered = true;
        window.clearTimeout(loadTimeout);
      } catch {
        setFailure("Le contrôle de sécurité n’a pas pu se charger. Rechargez la page et réessayez.");
      }
    }, 100);
    const loadTimeout = window.setTimeout(() => {
      if (rendered) return;
      window.clearInterval(timer);
      setFailure("Le contrôle de sécurité ne s’est pas chargé. Vérifiez votre connexion ou désactivez temporairement le bloqueur de contenu.");
    }, 10000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(loadTimeout);
      if (widget) window.turnstile?.remove(widget);
    };
  }, [round]);

  if (status === "ready") return <Navigate to={from} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge) return;
    setFailure("");
    const answer = new FormData(event.currentTarget).getAll("answer").map(String);
    const action = await dispatch(
      openSession({ turnstile_token: token, challenge_id: challenge.challenge_id, answer }),
    );
    if (openSession.rejected.match(action)) {
      // Le défi et le jeton sont à usage unique.
      setToken("");
      setChallenge(null);
      setRound((r) => r + 1);
    }
  }

  return (
    <main className="gate">
      <h1>Un instant, êtes-vous humain ?</h1>
      <p className="muted">Votre session restera active 30 minutes.</p>
      <form className="card" onSubmit={submit} key={challenge?.challenge_id}>
        <fieldset>
          <legend>{challenge?.question ?? "Chargement…"}</legend>
          {challenge?.type === "math" && <input name="answer" inputMode="numeric" aria-label="Réponse" required />}
          {challenge?.options.map((option) => (
            <label key={option} className="choice">
              <input type="checkbox" name="answer" value={option} /> {option}
            </label>
          ))}
        </fieldset>
        <div ref={box} />
        {!token && !failure && !error && <p className="muted">Le contrôle Cloudflare doit apparaître ici. S’il reste invisible, vérifiez que le widget est en mode Managed et désactivez temporairement votre bloqueur de contenu.</p>}
        <button disabled={!challenge || !token}>Continuer</button>
        {(failure || error) && <p role="alert" className="hot-text">{failure || error}</p>}
      </form>
      <Link to="/securite">Sécurité</Link> · <Link to="/confidentialite">Confidentialité</Link>
    </main>
  );
}
