import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Explanation } from "../interfaces/api";
import { askQuestion, explainSubject } from "../thunks/assistantThunks";

type State = {
  key: string;
  explanation: Explanation | null;
  messages: { question: string; answer: string }[];
  loading: boolean;
  error: string | null;
};
const initialState: State = { key: "", explanation: null, messages: [], loading: false, error: null };

const slice = createSlice({
  name: "assistant",
  initialState,
  reducers: {
    changeSubject: (state, { payload }: PayloadAction<string>) =>
      state.key === payload ? state : { ...initialState, key: payload },
  },
  extraReducers: (builder) => {
    builder
      .addCase(explainSubject.fulfilled, (state, { meta, payload }) => {
        if (JSON.stringify(meta.arg) !== state.key) return;
        state.explanation = payload;
        state.loading = false;
      })
      .addCase(askQuestion.fulfilled, (state, { meta, payload }) => {
        if (JSON.stringify(meta.arg.subject) !== state.key) return;
        state.messages.push({ question: meta.arg.question, answer: payload.answer });
        state.loading = false;
      })
      .addMatcher((action) => /^assistant\/.*\/pending$/.test(action.type), (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher((action) => /^assistant\/.*\/rejected$/.test(action.type), (state, action) => {
        state.loading = false;
        state.error = (action as unknown as { error: { message?: string } }).error.message ?? "IA indisponible";
      });
  },
});

export const { changeSubject } = slice.actions;
export default slice.reducer;
