import { createSlice } from "@reduxjs/toolkit";
import type { Result } from "../interfaces/api";
import { runScan } from "../thunks/scanThunks";

type State = { url: string | null; result: Result | null; loading: boolean; error: string | null };
const initialState: State = { url: null, result: null, loading: false, error: null };

export default createSlice({
  name: "scan",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(runScan.pending, (_, { meta }) => ({ url: meta.arg, result: null, loading: true, error: null }))
      .addCase(runScan.fulfilled, (state, { meta, payload }) => {
        if (meta.arg !== state.url) return;
        state.result = payload;
        state.loading = false;
      })
      .addCase(runScan.rejected, (state, { meta, error }) => {
        if (meta.arg !== state.url) return;
        state.error = error.message ?? "Analyse impossible";
        state.loading = false;
      });
  },
}).reducer;
