import { createAsyncThunk } from "@reduxjs/toolkit";
import { createSession, getSession } from "../services/session";

export const resumeSession = createAsyncThunk("session/resume", getSession);
export const openSession = createAsyncThunk("session/open", createSession);
