import { Route, Routes } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import About from "../pages/About";
import Alerts from "../pages/Alerts";
import Control from "../pages/Control";
import Demo from "../pages/Demo";
import Home from "../pages/Home";
import Privacy from "../pages/Privacy";
import Result from "../pages/Result";
import Security from "../pages/Security";
import ProtectedRoute from "./ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/controle" element={<Control />} />
      <Route element={<MainLayout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/resultat" element={<Result />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/alertes" element={<Alerts />} />
        </Route>
        <Route path="/a-propos" element={<About />} />
        <Route path="/securite" element={<Security />} />
        <Route path="/confidentialite" element={<Privacy />} />
        <Route path="*" element={<h1>Cette page n'existe pas</h1>} />
      </Route>
    </Routes>
  );
}
