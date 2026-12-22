import { createSlice } from "@reduxjs/toolkit";
import { openSession, resumeSession } from "../thunks/sessionThunks";

type State = { status: "unknown" | "none" | "ready"; csrf: string | null; error: string | null };
const initialState: State = { status: "unknown", csrf: null, error: null };

const slice = createSlice({
  name: "session",
  initialState,
  reducers: {
    sessionExpired: () => ({ status: "none" as const, csrf: null, error: null }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(resumeSession.fulfilled, (state, { payload }) => {
        state.status = "ready";
        state.csrf = payload.csrf_token;
      })
      .addCase(resumeSession.rejected, (state) => {
        state.status = "none";
      })
      .addCase(openSession.fulfilled, (state, { payload }) => {
        state.status = "ready";
        state.csrf = payload.csrf_token;
        state.error = null;
      })
      .addCase(openSession.rejected, (state, { error }) => {
        state.error = error.message ?? "Vérification refusée";
      });
  },
});

export const { sessionExpired } = slice.actions;
export default slice.reducer;
