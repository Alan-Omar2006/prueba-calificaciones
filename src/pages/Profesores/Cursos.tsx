import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PASSWORD_SEGURA_MENSAJE,
  PASSWORD_SEGURA_REGEX,
} from "../../components/PasswordChecklist";
import PasswordField from "../../components/PasswordField";
import { api, cerrarSesion, getProfesorSesion } from "../../services/api";

function fecha(c: any) {
  return c.fechaRegistro || c.fecha_registro || c.created_at || "-";
}

function nombreCurso(curso: any) {
  return curso.nombreMateria || curso.nombre_materia || "este curso";
}

export default function Cursos() {
  const navigate = useNavigate();
  const profesorSesion = getProfesorSesion();
  const [cursos, setCursos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const [cursoAEliminar, setCursoAEliminar] = useState<any | null>(null);
  const [mostrarCambioPassword, setMostrarCambioPassword] = useState(false);
  const [passwordActual, setPasswordActual] = useState("");
  const [passwordNueva, setPasswordNueva] = useState("");
  const [passwordConfirmacion, setPasswordConfirmacion] = useState("");
  const [passwordMensaje, setPasswordMensaje] = useState("");
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  useEffect(() => {
    api.cursos().then(setCursos).finally(() => setLoading(false));
  }, []);

  async function confirmarEliminacion() {
    if (!cursoAEliminar) return;

    setEliminando(cursoAEliminar.id);

    try {
      await api.eliminarCurso(cursoAEliminar.id);
      setCursos((actuales) =>
        actuales.filter((c) => c.id !== cursoAEliminar.id)
      );
      setCursoAEliminar(null);
    } catch (error) {
      console.error(error);
      alert("No se pudo eliminar el curso");
    } finally {
      setEliminando(null);
    }
  }

  function inicialesProfesor() {
    const nombre = profesorSesion?.nombre || "Profesor";
    const titulos = new Set(["DR", "DRA", "MTRO", "MTRA", "ING", "LIC", "PROF"]);
    const primeraPalabra = nombre
      .split(" ")
      .filter(Boolean)
      .find((parte: string) => !titulos.has(parte.replace(".", "").toUpperCase()));

    if (primeraPalabra) return primeraPalabra[0].toUpperCase();

    return nombre
      .split(" ")
      .filter(Boolean)
      .slice(0, 1)
      .map((parte: string) => parte[0])
      .join("")
      .toUpperCase();
  }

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

    if (!profesorSesion?.id) {
      setPasswordMensaje("No se encontro la sesion del profesor.");
      return;
    }

    if (passwordNueva !== passwordConfirmacion) {
      setPasswordMensaje("La nueva contrasena y la confirmacion no coinciden.");
      return;
    }

    if (!PASSWORD_SEGURA_REGEX.test(passwordNueva)) {
      setPasswordMensaje(PASSWORD_SEGURA_MENSAJE);
      return;
    }

    setCambiandoPassword(true);

    try {
      await api.cambiarPasswordProfesor(
        Number(profesorSesion.id),
        passwordActual,
        passwordNueva
      );
      alert("Contrasena actualizada correctamente.");
      cerrarModalPassword();
    } catch {
      setPasswordMensaje("No se pudo cambiar la contrasena. Revisa la contrasena actual.");
    } finally {
      setCambiandoPassword(false);
    }
  }

  return (
    <div className="shell courses-shell">
      <section className="panel">
        <div className="courses-header">
          <div>
            <h1>Cursos importados</h1>

            <div className="top-actions">
              <Link className="btn primary" to="/importar">
                Nuevo curso
              </Link>
            </div>
          </div>

          <div className="profile-menu">
            <button className="profile-trigger" type="button" aria-label="Perfil">
              {inicialesProfesor()}
            </button>

            <div className="profile-dropdown">
              <p className="profile-label">Perfil</p>
              <strong>{profesorSesion?.nombre || "Profesor"}</strong>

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
          <p className="muted">Cargando cursos...</p>
        ) : (
          <div className="table-wrap">
            <table className="courses-table">
              <thead>
                <tr>
                  <th>Periodo</th>
                  <th>Materia</th>
                  <th>Carrera</th>
                  <th>Profesor</th>
                  <th>Cuatrimestre</th>
                  <th>Alumnos</th>
                  <th>
                    Fecha
                    <br />
                    registro
                  </th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cursos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.periodoCodigo ||
                        c.periodo_codigo ||
                        `${c.anio || ""}-${c.periodoNumero || c.periodo_numero || ""}`}
                    </td>

                    <td>
                      <Link className="subject-link" to={`/cursos/${c.id}`}>
                        {c.nombreMateria || c.nombre_materia}
                      </Link>
                    </td>

                    <td>{c.carrera || "-"}</td>
                    <td>{c.profesor || "-"}</td>
                    <td>
                      {c.cuatrimestreNivel || c.cuatrimestre_nivel || "-"}
                    </td>
                    <td>{c.alumnos || 0}</td>
                    <td className="date-cell">{fecha(c)}</td>

                    <td>
                      <div className="actions">
                        <Link className="btn gray" to={`/cursos/${c.id}`}>
                          Ver
                        </Link>

                        <Link className="btn purple" to={`/cursos/${c.id}/qr`}>
                          Generar QRs
                        </Link>

                        <Link
                          className="btn orange"
                          to={`/cursos/${c.id}/actualizar`}
                        >
                          Actualizar
                        </Link>

                        <button
                          className="btn red"
                          disabled={eliminando === c.id}
                          onClick={() => setCursoAEliminar(c)}
                        >
                          {eliminando === c.id ? "Eliminando..." : "Eliminar"}
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {cursoAEliminar && (
        <div className="modal-bg" onClick={() => setCursoAEliminar(null)}>
          <div className="modal delete-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="close"
              onClick={() => setCursoAEliminar(null)}
              disabled={eliminando !== null}
            >
              x
            </button>

            <h2>Eliminar curso</h2>

            <div className="delete-course-name">
              {nombreCurso(cursoAEliminar)}
            </div>

            <p className="muted small">
              Se eliminaran sus inscripciones, calificaciones, firmas y
              rubricas. Esta accion no se puede deshacer.
            </p>

            <div className="delete-modal-actions">
              <button
                className="btn gray"
                onClick={() => setCursoAEliminar(null)}
                disabled={eliminando !== null}
              >
                Cancelar
              </button>

              <button
                className="btn red"
                onClick={confirmarEliminacion}
                disabled={eliminando !== null}
              >
                {eliminando !== null ? "Eliminando..." : "Eliminar curso"}
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarCambioPassword && (
        <div className="modal-bg">
          <div className="modal password-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="close"
              onClick={cerrarModalPassword}
              disabled={cambiandoPassword}
            >
              x
            </button>

            <h2>Cambiar contraseña</h2>
            <p className="muted small">
              Ingresa tu contraseña actual y la nueva contraseña.
            </p>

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
                <button
                  className="btn gray"
                  type="button"
                  onClick={cerrarModalPassword}
                  disabled={cambiandoPassword}
                >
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
