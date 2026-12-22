import { Route, Routes } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Control from "../pages/Control";
import Home from "../pages/Home";
import Placeholder from "../pages/Placeholder";
import Result from "../pages/Result";
import ProtectedRoute from "./ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/controle" element={<Control />} />
      <Route element={<MainLayout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/resultat" element={<Result />} />
          <Route path="/demo" element={<Placeholder title="Démonstration" />} />
          <Route path="/alertes" element={<Placeholder title="Alertes" />} />
        </Route>
        <Route path="/a-propos" element={<Placeholder title="À propos" />} />
        <Route path="/securite" element={<Placeholder title="Sécurité" />} />
        <Route path="/confidentialite" element={<Placeholder title="Confidentialité" />} />
        <Route path="*" element={<Placeholder title="Cette page n'existe pas" />} />
      </Route>
    </Routes>
  );
}
