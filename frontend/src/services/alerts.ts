import type { Watch, WatchSettings } from "../interfaces/api";
import { api } from "./api";

export const requestAlertCode = (email: string, url: string) =>
  api("/alerts/code", { email, url });
export const confirmAlert = (code: string) =>
  api<{ manage_token: string }>("/alerts/confirm", { code });
export const getWatch = (manage_token: string) => api<Watch>("/alerts/status", { manage_token });
export const saveWatch = (manage_token: string, settings: WatchSettings) =>
  api("/alerts/settings", { manage_token, ...settings });
export const deleteWatch = (manage_token: string) => api("/alerts/delete", { manage_token });
