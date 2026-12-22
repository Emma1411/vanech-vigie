import { configureStore } from "@reduxjs/toolkit";
import rootReducer from "./rootReducers";
import { bindSession } from "./services/api";
import { sessionExpired } from "./slices/sessionSlice";

export const store = configureStore({ reducer: rootReducer });

bindSession(
  () => store.getState().session.csrf,
  () => store.dispatch(sessionExpired()),
);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
