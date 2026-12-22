import { createAsyncThunk } from "@reduxjs/toolkit";
import type { Subject } from "../interfaces/api";
import { ask, explain } from "../services/ai";

export const explainSubject = createAsyncThunk("assistant/explain", (subject: Subject) => explain(subject));
export const askQuestion = createAsyncThunk(
  "assistant/ask",
  ({ subject, question }: { subject: Subject; question: string }) => ask(subject, question),
);
