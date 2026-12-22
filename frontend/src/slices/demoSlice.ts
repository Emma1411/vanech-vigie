import { createSlice } from "@reduxjs/toolkit";
import type { Incident, Result } from "../interfaces/api";
import { runDemo } from "../thunks/demoThunks";

type State = { incident: Incident | null; result: Result | null; error: string | null };
const initialState: State = { incident: null, result: null, error: null };

export default createSlice({
  name: "demo",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(runDemo.pending, (_, { meta }) => ({ incident: meta.arg, result: null, error: null }))
      .addCase(runDemo.fulfilled, (state, { meta, payload }) => {
        if (meta.arg === state.incident) state.result = payload;
      })
      .addCase(runDemo.rejected, (state, { error }) => {
        state.error = error.message ?? "Démo indisponible";
      });
  },
}).reducer;
