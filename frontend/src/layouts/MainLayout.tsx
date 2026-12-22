import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

export default function MainLayout() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Outlet />
        <footer>Projet portfolio de MBENGALA EMMANUEL VANECH</footer>
      </main>
    </div>
  );
}
