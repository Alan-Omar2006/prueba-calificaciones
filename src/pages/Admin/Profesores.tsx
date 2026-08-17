import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PASSWORD_SEGURA_MENSAJE,
  PASSWORD_SEGURA_REGEX,
} from "../../components/PasswordChecklist";
import PasswordField from "../../components/PasswordField";
import { api, cerrarSesion, getAdminSesion } from "../../services/api";

function inicialAdmin(nombre?: string) {
  const limpio = (nombre || "").trim();
  return limpio[0]?.toUpperCase() || "?";
}

export default function AdminProfesores() {
  const navigate = useNavigate();
  const adminSesion = getAdminSesion();
  const [profesores, setProfesores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [profesorAEliminar, setProfesorAEliminar] = useState<any | null>(null);
  const [mensajeEliminacion, setMensajeEliminacion] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const [mostrarCambioPassword, setMostrarCambioPassword] = useState(false);
  const [passwordActual, setPasswordActual] = useState("");
  const [passwordNueva, setPasswordNueva] = useState("");
  const [passwordConfirmacion, setPasswordConfirmacion] = useState("");
  const [passwordMensaje, setPasswordMensaje] = useState("");
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  useEffect(() => {
    api.adminProfesores().then(setProfesores).finally(() => setLoading(false));
  }, []);

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  function cerrarModalPassword() {
    setMostrarCambioPassword(false);
    setPasswordActual("");
    setPasswordNueva("");
    setPasswordConfirmacion("");
    setPasswordMensaje("");
    setCambiandoPassword(false);
  }

  async function cambiarPassword(event: FormEvent) {
    event.preventDefault();
    setPasswordMensaje("");

    if (!adminSesion?.id) {
      setPasswordMensaje("No se encontro la sesion del administrador.");
      return;
    }

    if (passwordNueva !== passwordConfirmacion) {
      setPasswordMensaje("La nueva contraseña y la confirmacion no coinciden.");
      return;
    }

    if (!PASSWORD_SEGURA_REGEX.test(passwordNueva)) {
      setPasswordMensaje(PASSWORD_SEGURA_MENSAJE);
      return;
    }

    setCambiandoPassword(true);

    try {
      await api.cambiarPasswordAdmin(Number(adminSesion.id), passwordActual, passwordNueva);
      alert("Contraseña actualizada correctamente.");
      cerrarModalPassword();
    } catch {
      setPasswordMensaje("No se pudo cambiar la contraseña. Revisa la contraseña actual.");
    } finally {
      setCambiandoPassword(false);
    }
  }

  async function confirmarEliminacion() {
    if (!profesorAEliminar) return;

    setEliminando(true);
    setMensajeEliminacion("");

    try {
      await api.adminEliminarProfesor(profesorAEliminar.id);
      setProfesores((actuales) =>
        actuales.filter((profesor) => profesor.id !== profesorAEliminar.id)
      );
      setProfesorAEliminar(null);
    } catch (error: any) {
      const detalle = String(error?.message || "");
      if (detalle.includes("cursos vinculados")) {
        setMensajeEliminacion("No se puede eliminar este profesor porque tiene cursos vinculados.");
      } else {
        setMensajeEliminacion("No se pudo eliminar el profesor.");
      }
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="shell courses-shell">
      <section className="panel">
        <div className="courses-header">
          <div>
            <h1>Administrar profesores</h1>

            <div className="top-actions">
              <Link className="btn primary" to="/admin/profesores/nuevo">
                Nuevo profesor
              </Link>
            </div>
          </div>

          <div className="profile-menu">
            <button className="profile-trigger" type="button" aria-label="Perfil">
              {inicialAdmin(adminSesion?.nombre)}
            </button>

            <div className="profile-dropdown">
              <p className="profile-label">Perfil</p>
              <strong>{adminSesion?.nombre || "Administrador"}</strong>

              <button
                className="profile-action"
                type="button"
                onClick={() => setMostrarCambioPassword(true)}
              >
                Cambiar contraseña
              </button>

              <button className="profile-action danger" type="button" onClick={salir}>
                Cerrar sesion
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="muted">Cargando profesores...</p>
        ) : (
          <div className="table-wrap admin-table-wrap">
            <table className="courses-table admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {profesores.map((profesor) => (
                  <tr key={profesor.id}>
                    <td>{profesor.id}</td>
                    <td>{profesor.nombre}</td>
                    <td>
                      <span className={profesor.activo ? "status-pill active" : "status-pill inactive"}>
                        {profesor.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <div className="actions admin-actions">
                        <Link className="btn orange" to={`/admin/profesores/${profesor.id}/editar`}>
                          Actualizar
                        </Link>
                        <button
                          className="btn red"
                          type="button"
                          onClick={() => {
                            setMensajeEliminacion("");
                            setProfesorAEliminar(profesor);
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {profesores.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty-cell">
                      No hay profesores registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {profesorAEliminar && (
        <div className="modal-bg" onClick={() => {
          setMensajeEliminacion("");
          setProfesorAEliminar(null);
        }}>
          <div className="modal delete-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="close"
              onClick={() => {
                setMensajeEliminacion("");
                setProfesorAEliminar(null);
              }}
              disabled={eliminando}
            >
              x
            </button>

            <h2>Eliminar profesor</h2>

            <div className="delete-course-name">{profesorAEliminar.nombre}</div>

            <p className="muted small">
              Solo se puede eliminar si no tiene cursos vinculados. Esta accion
              no se puede deshacer.
            </p>

            {mensajeEliminacion && <p className="login-error">{mensajeEliminacion}</p>}

            <div className="delete-modal-actions">
              <button
                className="btn gray"
                onClick={() => {
                  setMensajeEliminacion("");
                  setProfesorAEliminar(null);
                }}
                disabled={eliminando}
              >
                Cancelar
              </button>

              <button className="btn red" onClick={confirmarEliminacion} disabled={eliminando}>
                {eliminando ? "Eliminando..." : "Eliminar profesor"}
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarCambioPassword && (
        <div className="modal-bg">
          <div className="modal password-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={cerrarModalPassword} disabled={cambiandoPassword}>
              x
            </button>

            <h2>Cambiar contraseña</h2>
            <p className="muted small">Ingresa tu contraseña actual y la nueva contraseña.</p>

            <form onSubmit={cambiarPassword}>
              <PasswordField
                label="Contraseña actual"
                value={passwordActual}
                onChange={setPasswordActual}
                required
              />

              <PasswordField
                label="Nueva contraseña"
                minLength={8}
                value={passwordNueva}
                onChange={setPasswordNueva}
                required
                requirementsConfirmValue={passwordConfirmacion}
                requirementsValue={passwordNueva}
                showRequirements
              />

              <PasswordField
                label="Confirmar nueva contraseña"
                minLength={8}
                value={passwordConfirmacion}
                onChange={setPasswordConfirmacion}
                required
                requirementsConfirmValue={passwordConfirmacion}
                requirementsValue={passwordNueva}
                showRequirements
              />

              {passwordMensaje && <p className="login-error">{passwordMensaje}</p>}

              <div className="delete-modal-actions">
                <button className="btn gray" type="button" onClick={cerrarModalPassword} disabled={cambiandoPassword}>
                  Cancelar
                </button>

                <button className="btn primary" disabled={cambiandoPassword}>
                  {cambiandoPassword ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

