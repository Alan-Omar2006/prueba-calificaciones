import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  PASSWORD_SEGURA_MENSAJE,
  PASSWORD_SEGURA_REGEX,
} from "../../components/PasswordChecklist";
import PasswordField from "../../components/PasswordField";
import { api } from "../../services/api";

export default function ProfesorForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editando = Boolean(id);
  const [profesorId, setProfesorId] = useState("");
  const [nombre, setNombre] = useState("");
  const [activo, setActivo] = useState("1");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(editando);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!id) return;

    api.adminProfesor(id)
      .then((profesor) => {
        setProfesorId(String(profesor.id));
        setNombre(profesor.nombre || "");
        setActivo(String(profesor.activo ?? 1));
      })
      .catch(() => setMensaje("No se pudo cargar el profesor."))
      .finally(() => setLoading(false));
  }, [id]);

  async function guardar(event: FormEvent) {
    event.preventDefault();
    setMensaje("");

    if (!editando && !profesorId.trim()) {
      setMensaje("Escribe el ID del profesor.");
      return;
    }

    if (!nombre.trim()) {
      setMensaje("Escribe el nombre del profesor.");
      return;
    }

    if (!editando && !password) {
      setMensaje("Escribe una contraseña inicial para el profesor.");
      return;
    }

    if (password || confirmarPassword) {
      if (password !== confirmarPassword) {
        setMensaje("La contraseña y la confirmación no coinciden.");
        return;
      }

      if (!PASSWORD_SEGURA_REGEX.test(password)) {
        setMensaje(PASSWORD_SEGURA_MENSAJE);
        return;
      }
    }

    setGuardando(true);

    try {
      if (editando && id) {
        await api.adminActualizarProfesor(id, {
          nombre: nombre.trim(),
          activo: Number(activo),
          password,
        });
      } else {
        await api.adminCrearProfesor({
          id: Number(profesorId),
          nombre: nombre.trim(),
          activo: Number(activo),
          password,
        });
      }

      navigate("/admin/profesores", { replace: true });
    } catch (error: any) {
      const detalle = String(error?.message || error || "");
      if (detalle.includes("Ya existe")) {
        setMensaje(detalle);
      } else {
        setMensaje("No se pudo guardar el profesor. Revisa que el ID o nombre no esten repetidos.");
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="shell">
      <section className="panel form-panel">
        <div className="form-title-row">
          <div>
            <h1>{editando ? "Actualizar profesor" : "Nuevo profesor"}</h1>
            <p className="muted">
              {editando
                ? "Modifica los datos del profesor seleccionado."
                : "Registra un profesor y asignale el ID que usara en el Excel y en el login."}
            </p>
          </div>

          <Link className="btn gray" to="/admin/profesores">
            Volver
          </Link>
        </div>

        {loading ? (
          <p className="muted">Cargando profesor...</p>
        ) : (
          <form className="admin-form" onSubmit={guardar}>
            <label>
              ID del profesor
              <input
                type="number"
                min="1"
                value={profesorId}
                onChange={(event) => setProfesorId(event.target.value)}
                disabled={editando}
                required
              />
            </label>

            <label>
              Nombre
              <input
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                placeholder="Ej. Dr Efren Juarez Castillo"
                required
              />
            </label>

            <label>
              Estado
              <select value={activo} onChange={(event) => setActivo(event.target.value)}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </label>

            <PasswordField
              label={editando ? "Nueva contraseña (opcional)" : "Contraseña inicial"}
              minLength={8}
              value={password}
              onChange={setPassword}
              required={!editando}
              requirementsConfirmValue={confirmarPassword}
              requirementsValue={password}
              showRequirements
            />

            <PasswordField
              label="Confirmar contraseña"
              minLength={8}
              value={confirmarPassword}
              onChange={setConfirmarPassword}
              required={!editando || Boolean(password)}
              requirementsConfirmValue={confirmarPassword}
              requirementsValue={password}
              showRequirements
            />

            {mensaje && <p className="login-error">{mensaje}</p>}

            <div className="form-actions">
              <Link className="btn gray" to="/admin/profesores">
                Cancelar
              </Link>

              <button className="btn primary" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar profesor"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

