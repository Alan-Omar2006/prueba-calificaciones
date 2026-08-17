import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Cursos from "./pages/Profesores/Cursos";
import CursoDetalle from "./pages/Profesores/CursoDetalle";
import GenerarQR from "./pages/Profesores/GenerarQR";
import ActualizarCurso from "./pages/Profesores/ActualizarCurso";
import Alumnos from "./pages/Profesores/Alumnos";
import Importar from "./pages/Profesores/Importar";
import Login from "./pages/Login";
import AdminProfesores from "./pages/Admin/Profesores";
import AdminProfesorForm from "./pages/Admin/ProfesorForm";
import { getAdminSesion, getAuthToken, getProfesorSesion } from "./services/api";
import "./style.css";

function RequireProfesor({ children }: { children: React.ReactNode }) {
  if (!getAuthToken() || !getProfesorSesion()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  if (!getAuthToken() || !getAdminSesion()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Layout() {
  const location = useLocation();
  const showHeader =
    location.pathname !== "/" &&
    location.pathname !== "/login" &&
    !location.pathname.startsWith("/admin") &&
    location.pathname !== "/cursos" &&
    !location.pathname.startsWith("/cursos/");

  return (
    <>
      {showHeader && (
        <header className="topbar">
          <Link className="back-link" to="/cursos">
            ← Volver a cursos
          </Link>
        </header>
      )}

      <main className="page">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Login />} />
          <Route path="/admin/profesores" element={<RequireAdmin><AdminProfesores /></RequireAdmin>} />
          <Route path="/admin/profesores/nuevo" element={<RequireAdmin><AdminProfesorForm /></RequireAdmin>} />
          <Route path="/admin/profesores/:id/editar" element={<RequireAdmin><AdminProfesorForm /></RequireAdmin>} />
          <Route path="/cursos" element={<RequireProfesor><Cursos /></RequireProfesor>} />
          <Route path="/cursos/:id" element={<RequireProfesor><CursoDetalle /></RequireProfesor>} />
          <Route path="/alumnos" element={<RequireProfesor><Alumnos /></RequireProfesor>} />
          <Route path="/importar" element={<RequireProfesor><Importar /></RequireProfesor>} />
          <Route path="/cursos/:id/actualizar" element={<RequireProfesor><ActualizarCurso /></RequireProfesor>} />
          <Route path="/cursos/:id/qr" element={<RequireProfesor><GenerarQR /></RequireProfesor>} />
        </Routes>
      </main>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  </React.StrictMode>
);
