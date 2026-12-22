let readToken: () => string | null = () => null;
let onExpired: () => void = () => {};

export function bindSession(token: () => string | null, expired: () => void) {
  readToken = token;
  onExpired = expired;
}

export async function api<T>(path: string, body?: object): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = readToken();
  if (token) headers["X-CSRF-Token"] = token;
  const response = await fetch(`/api${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) onExpired();
    const detail = data?.detail;
    if (typeof detail === "string") throw new Error(detail);
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => (typeof item?.msg === "string" ? item.msg : null))
        .filter((message): message is string => message !== null);
      if (messages.length) throw new Error(messages.join(" · "));
    }
    throw new Error("Une erreur est survenue. Vérifiez votre saisie.");
  }
  return data as T;
}
