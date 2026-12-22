import { combineReducers } from "@reduxjs/toolkit";
import alerts from "./slices/alertsSlice";
import assistant from "./slices/assistantSlice";
import demo from "./slices/demoSlice";
import scan from "./slices/scanSlice";
import session from "./slices/sessionSlice";

export default combineReducers({ session, scan, demo, assistant, alerts });
