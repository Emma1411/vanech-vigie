import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { useAppDispatch } from "./hooks/redux";
import AppRoutes from "./routes/AppRoutes";
import { resumeSession } from "./thunks/sessionThunks";

export default function App() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(resumeSession());
  }, [dispatch]);
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
