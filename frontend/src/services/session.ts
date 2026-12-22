import type { Challenge } from "../interfaces/api";
import { api } from "./api";

type Csrf = { csrf_token: string };

export const getChallenge = () => api<Challenge>("/challenge");
export const getSession = () => api<Csrf>("/session");
export const createSession = (body: {
  turnstile_token: string;
  challenge_id: string;
  answer: string[];
}) => api<Csrf>("/session", body);
