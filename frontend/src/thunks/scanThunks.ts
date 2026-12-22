import { createAsyncThunk } from "@reduxjs/toolkit";
import { scanSite } from "../services/scan";

export const runScan = createAsyncThunk("scan/run", (url: string) => scanSite(url));
