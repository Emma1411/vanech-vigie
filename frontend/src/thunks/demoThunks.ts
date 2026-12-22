import { createAsyncThunk } from "@reduxjs/toolkit";
import type { Incident } from "../interfaces/api";
import { getDemo } from "../services/scan";

export const runDemo = createAsyncThunk("demo/run", (incident: Incident) => getDemo(incident));
