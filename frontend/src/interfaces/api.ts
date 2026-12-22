export type Severity = "low" | "medium" | "high" | "critical";
export type Finding = { severity: Severity; code: string; detail: string };
export type Snapshot = {
  host: string;
  final_url: string;
  status: number | null;
  response_ms: number | null;
  headers: Record<string, boolean> | null;
  scripts: string[] | null;
  tls: { valid: boolean; issuer: string | null; days_left: number | null } | null;
  dns: Record<string, string[] | null>;
  scanned_at: number;
};
export type Result = {
  score: number;
  findings: Finding[];
  changes: Finding[];
  has_reference: boolean;
  history: { t: number; score: number; response_ms: number | null }[];
  snapshot: Snapshot;
  before?: Snapshot;
};
export type Incident = "script" | "nameserver" | "header" | "certificate";
export type Subject = { url: string } | { incident: Incident };
export type Challenge = {
  challenge_id: string;
  type: "math" | "select";
  question: string;
  options: string[];
};
export type Explanation = { summary: string; risk: Severity; actions: string[] };
export type WatchSettings = {
  frequency: "1h" | "24h";
  threshold: "medium" | "high" | "critical";
  active: boolean;
};
export type Watch = WatchSettings & { host: string };
