import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import PasswordField from "../components/PasswordField";
import { api, guardarSesionAdmin, guardarSesionProfesor } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function iniciarSesion(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const respuestaAdmin = await api.loginAdmin(Number(id), password);
      guardarSesionAdmin(respuestaAdmin.token, respuestaAdmin.administrador);
      navigate("/admin/profesores", { replace: true });
      return;
    } catch {
      try {
        const respuestaProfesor = await api.loginProfesor(Number(id), password);
        guardarSesionProfesor(respuestaProfesor.token, respuestaProfesor.profesor);
        navigate("/cursos", { replace: true });
      } catch {
        setError("ID o contraseña incorrectos.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-card">
        <p className="login-eyebrow">Sistema de calificaciones</p>
        <h1>Iniciar sesion</h1>
        <p className="muted">Ingresa con tu ID y tu contraseña.</p>

        <form className="login-form" onSubmit={iniciarSesion}>
          <label>
            ID
            <input
              type="number"
              min="1"
              value={id}
              onChange={(event) => setId(event.target.value)}
              required
            />
          </label>

          <PasswordField
            label="Contraseña"
            value={password}
            onChange={setPassword}
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button className="btn primary block login-submit" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </section>
    </div>
  );
}
