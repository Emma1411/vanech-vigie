import { combineReducers } from "@reduxjs/toolkit";
import demo from "./slices/demoSlice";
import scan from "./slices/scanSlice";
import session from "./slices/sessionSlice";

export default combineReducers({ session, scan, demo });
