import type { Incident, Result } from "../interfaces/api";
import { api } from "./api";

export const scanSite = (url: string) => api<Result>("/scans", { url });
export const getDemo = (incident: Incident) => api<Result>(`/demo/${incident}`);
