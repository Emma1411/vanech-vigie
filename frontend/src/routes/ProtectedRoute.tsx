import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../hooks/redux";

export default function ProtectedRoute() {
  const status = useAppSelector((state) => state.session.status);
  const { pathname, search, hash } = useLocation();
  if (status === "unknown") return <p>Chargement…</p>;
  if (status === "ready") return <Outlet />;
  return <Navigate to="/controle" replace state={{ from: pathname + search + hash }} />;
}
