import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../services/api";

type ResultadoActualizacion = {
  ok?: boolean;
  mensaje?: string;
  error?: string;
  detalle?: string;
  cursoId?: number;
  materia?: string;
  periodoCodigo?: string;
  criteriosActualizados?: string[];
  mesesActualizados?: string[];
  mesesIgnorados?: string[];
  alumnosProcesados?: number;
  inscripcionesProcesadas?: number;
  calificacionesActualizadas?: number;
  mensualesActualizadas?: number;
  firmasExcelActualizadas?: boolean;
  nota?: string;
};

function nombreCurso(curso: any) {
  return curso?.nombreMateria || curso?.nombre_materia || "-";
}

function periodoCurso(curso: any) {
  return curso?.periodoCodigo || curso?.periodo_codigo || "-";
}

function cuatrimestreCurso(curso: any) {
  return curso?.cuatrimestreNivel || curso?.cuatrimestre_nivel || "-";
}

function validarArchivoExcel(archivo: File) {
  const nombre = archivo.name.toLowerCase();
  const extensionValida = nombre.endsWith(".xlsx") || nombre.endsWith(".xls");

  if (!extensionValida) {
    return "Solo se permiten archivos Excel con extension .xlsx o .xls.";
  }

  const maxMB = 10;
  if (archivo.size > maxMB * 1024 * 1024) {
    return `El archivo no debe superar ${maxMB} MB.`;
  }

  return null;
}

export default function ActualizarCurso() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState<any>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [importarFirmasExcel, setImportarFirmasExcel] = useState(false);
  const [resultado, setResultado] = useState<ResultadoActualizacion | null>(null);
  const [confirmarFirmas, setConfirmarFirmas] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!id) return;

    api
      .curso(id)
      .then((data: any) => setCurso(data.curso))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  async function procesarActualizacion() {
    if (!id) return;

    if (!archivo) {
      setResultado({
        ok: false,
        mensaje: "Selecciona un archivo Excel",
      });
      return;
    }

    const errorArchivo = validarArchivoExcel(archivo);
    if (errorArchivo) {
      setResultado({
        ok: false,
        mensaje: "Archivo invalido",
        error: errorArchivo,
      });
      return;
    }

    setConfirmarFirmas(true);
  }

  async function enviarActualizacion() {
    if (!id || !archivo) return;

    setConfirmarFirmas(false);
    setCargando(true);
    setResultado(null);

    try {
      const data = await api.actualizarCursoExcel(id, archivo, importarFirmasExcel);
      setResultado(data);
    } catch (error: any) {
      setResultado({
        ok: false,
        mensaje: error?.mensaje || "No se pudo actualizar el curso",
        error: error?.error || error?.detalle || "Revisa el archivo e intenta de nuevo.",
      });
    } finally {
      setCargando(false);
    }
  }

  if (loading) {
    return (
      <div className="shell">
        <section className="panel">Cargando curso...</section>
      </div>
    );
  }

  if (!curso) {
    return (
      <div className="shell">
        <section className="panel">Curso no encontrado.</section>
      </div>
    );
  }

  return (
    <div className="shell">
      <section className="panel">
        <h1>Actualizar calificaciones de curso</h1>
        <div className="course-info">
          <div>
            <strong>PROFESOR</strong>
            <p>{curso.profesor || "-"}</p>

            <strong>MATERIA</strong>
            <p>{nombreCurso(curso)}</p>

            <strong>PERIODO</strong>
            <p>{periodoCurso(curso)}</p>
          </div>

          <div>
            <strong>CARRERA</strong>
            <p>{curso.carrera || "-"}</p>

            <strong>CUATRIMESTRE</strong>
            <p>{cuatrimestreCurso(curso)}</p>
          </div>
        </div>

        <div style={{ marginTop: "20px" }}>
          <label>
            <strong>Archivo Excel actualizado</strong>
          </label>

          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setArchivo(e.target.files?.[0] || null)}
            disabled={cargando}
          />
        </div>

        {archivo && (
          <p className="muted small">
            Archivo seleccionado: <b>{archivo.name}</b>
          </p>
        )}

        <p className="muted">
          El archivo debe coincidir con la materia, periodo y cuatrimestre del
          curso seleccionado.
        </p>

        <label className="check-row">
          <input
            type="checkbox"
            checked={importarFirmasExcel}
            onChange={(e) => setImportarFirmasExcel(e.target.checked)}
            disabled={cargando}
          />
          <span>Reemplazar firmas</span>
        </label>

        <div className="form-row" style={{ marginTop: "20px" }}>
          <button
            className="btn orange"
            onClick={procesarActualizacion}
            disabled={cargando}
          >
            {cargando ? "Procesando..." : "Procesar actualizacion"}
          </button>

          <button
            className="btn gray"
            onClick={() => navigate("/cursos")}
            disabled={cargando}
          >
            Cancelar
          </button>
        </div>
      </section>

      {confirmarFirmas && (
        <div className="modal-bg" onClick={() => setConfirmarFirmas(false)}>
          <div className="modal import-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setConfirmarFirmas(false)} disabled={cargando}>
              x
            </button>

            <h2>Confirmar actualizacion</h2>

            {importarFirmasExcel ? (
              <p>
                Seleccionaste <b>Reemplazar firmas</b>. Las firmas del Excel van a
                reemplazar las firmas actuales guardadas para cada alumno.
              </p>
            ) : (
              <p>
                No seleccionaste <b>Reemplazar firmas</b>. El curso se actualizara
                sin cambiar las firmas que ya estan guardadas.
              </p>
            )}

            <p className="muted">
              Revisa esta opcion antes de continuar, porque afecta el conteo de
              firmas del curso.
            </p>

            <div className="delete-modal-actions">
              <button
                className="btn gray"
                type="button"
                onClick={() => setConfirmarFirmas(false)}
                disabled={cargando}
              >
                Regresar
              </button>

              <button
                className={importarFirmasExcel ? "btn orange" : "btn primary"}
                type="button"
                onClick={enviarActualizacion}
                disabled={cargando}
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {resultado && (
        <div className="modal-bg" onClick={() => setResultado(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setResultado(null)}>
              x
            </button>

            {resultado.ok ? (
              <>
                <h2>Actualizacion exitosa</h2>

                <p className="muted">
                  El curso se actualizo correctamente sin crear un duplicado.
                </p>

                <div className="course-info">
                  <div>
                    <strong>Meses actualizados</strong>
                    <p>
                      {resultado.mesesActualizados?.length
                        ? resultado.mesesActualizados.join(", ")
                        : "Ninguno"}
                    </p>

                    <strong>Calificaciones</strong>
                    <p>{resultado.calificacionesActualizadas ?? 0}</p>
                  </div>

                  <div>
                    <strong>Alumnos procesados</strong>
                    <p>{resultado.alumnosProcesados ?? 0}</p>

                    <strong>Totales mensuales</strong>
                    <p>{resultado.mensualesActualizadas ?? 0}</p>
                  </div>
                </div>

                {resultado.mesesIgnorados?.length ? (
                  <p className="muted small">
                    Meses ignorados por no tener calificaciones:{" "}
                    {resultado.mesesIgnorados.join(", ")}
                  </p>
                ) : null}

                <button
                  className="btn primary block"
                  onClick={() => navigate(`/cursos/${id}`)}
                >
                  Ver curso actualizado
                </button>
              </>
            ) : (
              <>
                <h2>Error en la actualizacion</h2>

                <p>{resultado.mensaje || "No se pudo actualizar el curso."}</p>

                {resultado.error && (
                  <p className="muted">
                    <b>Detalle:</b> {resultado.error}
                  </p>
                )}

                <button
                  className="btn red block"
                  onClick={() => setResultado(null)}
                >
                  Cerrar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
