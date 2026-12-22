import type { Subject } from "../interfaces/api";
import { api } from "./api";

export const requestReportCode = (subject: Subject, email: string) =>
  api("/email/code", { ...subject, email });
export const sendReport = (code: string) => api("/email/send", { code });
