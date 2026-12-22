import type { Explanation, Subject } from "../interfaces/api";
import { api } from "./api";

export const explain = (subject: Subject) => api<Explanation>("/ai/explain", subject);
export const ask = (subject: Subject, question: string) =>
  api<{ answer: string }>("/ai/ask", { ...subject, question });
