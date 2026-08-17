import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuthToken } from "../../services/api";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://calificaciones-api.alanomar2006.workers.dev";

type ResultadoImportacion = {
  ok?: boolean;
  mensaje?: string;
  error?: string;
  cursoId?: number;
  materia?: string;
  profesor?: string;
  carrera?: string;
  periodoCodigo?: string;
  criteriosImportados?: string[];
  mesesImportados?: string[];
  mesesIgnorados?: string[];
  alumnosProcesados?: number;
  inscripcionesProcesadas?: number;
  calificacionesInsertadas?: number;
  firmasInicializadas?: number;
  mensualesInsertadas?: number;
  firmasExcelImportadas?: boolean;
  nota?: string;
};

function fechaLocalRegistro() {
  const fecha = new Date();
  const pad = (valor: number) => String(valor).padStart(2, "0");

  return [
    fecha.getFullYear(),
    "-",
    pad(fecha.getMonth() + 1),
    "-",
    pad(fecha.getDate()),
    " ",
    pad(fecha.getHours()),
    ":",
    pad(fecha.getMinutes()),
    ":",
    pad(fecha.getSeconds()),
  ].join("");
}

export default function Importar() {
  const navigate = useNavigate();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [importarFirmasExcel, setImportarFirmasExcel] = useState(false);
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [confirmarImportacion, setConfirmarImportacion] = useState(false);

  const procesarArchivo = async () => {
    if (!archivo) {
      alert("Selecciona un archivo Excel");
      return;
    }

    setConfirmarImportacion(true);
  };

  const enviarArchivo = async () => {
    if (!archivo) return;

    setConfirmarImportacion(false);
    setCargando(true);
    setResultado(null);

    const formData = new FormData();
    formData.append("archivo", archivo);
    formData.append("importarFirmasExcel", String(importarFirmasExcel));
    formData.append("fechaRegistro", fechaLocalRegistro());

    try {
      const token = getAuthToken();
      const respuesta = await fetch(`${API_URL}/api/importar`, {
        method: "POST",
        body: formData,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const datos = await respuesta.json();
      setResultado(datos);
    } catch (error) {
      console.error(error);
      setResultado({
        ok: false,
        mensaje: "Error al enviar archivo",
        error: "No se pudo conectar con el servidor.",
      });
    } finally {
      setCargando(false);
    }
  };

  const cerrarModal = () => {
    setResultado(null);
  };

  const aceptarImportacionExitosa = () => {
    setResultado(null);
    navigate("/cursos");
  };

  return (
    <div className="shell">
      <section className="panel">
        <h1>Importar Nuevo Curso</h1>

        <p className="muted">
          Selecciona el archivo Excel para realizar la importacion.
        </p>

        <label>Archivo Excel</label>

        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={(e) =>
            setArchivo(e.target.files ? e.target.files[0] : null)
          }
        />

        <label className="check-row">
          <input
            type="checkbox"
            checked={importarFirmasExcel}
            onChange={(e) => setImportarFirmasExcel(e.target.checked)}
            disabled={cargando}
          />
          <span>Importar firmas</span>
        </label>

        <br />
        <br />

        <button
          className="btn primary"
          onClick={procesarArchivo}
          disabled={cargando}
        >
          {cargando ? "Procesando..." : "Procesar archivo"}
        </button>
      </section>

      {confirmarImportacion && (
        <div
          className="modal-bg"
          onClick={() => setConfirmarImportacion(false)}
        >
          <div
            className="modal import-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              onClick={() => setConfirmarImportacion(false)}
            >
              x
            </button>

            <h2>Confirmar importacion</h2>

            {importarFirmasExcel ? (
              <p>
                Seleccionaste <b>Importar firmas</b>. Las firmas del Excel se
                guardaran en el apartado de firmas de cada alumno.
              </p>
            ) : (
              <p>
                No seleccionaste <b>Importar firmas</b>. El curso se importara
                sin cargar las firmas que vengan en el Excel.
              </p>
            )}

            <div className="delete-modal-actions">
              <button
                className="btn gray"
                onClick={() => setConfirmarImportacion(false)}
                disabled={cargando}
              >
                Regresar
              </button>

              <button
                className={importarFirmasExcel ? "btn orange" : "btn primary"}
                onClick={enviarArchivo}
                disabled={cargando}
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {resultado && (
        <div className="modal-bg" onClick={cerrarModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={cerrarModal}>
              x
            </button>

            {resultado.ok ? (
              <>
                <h2>Importacion exitosa</h2>

                <p className="muted">
                  Las calificaciones se importaron correctamente.
                </p>

                <div className="import-success-summary">
                  <div className="import-summary-item">
                    <strong>Materia</strong>
                    <span>{resultado.materia || "-"}</span>
                  </div>

                  <div className="import-summary-item">
                    <strong>Carrera</strong>
                    <span>{resultado.carrera || "-"}</span>
                  </div>

                  <div className="import-summary-item">
                    <strong>Docente</strong>
                    <span>{resultado.profesor || "-"}</span>
                  </div>

                  <div className="import-summary-item">
                    <strong>Meses importados</strong>
                    <span>
                      {resultado.mesesImportados?.length
                        ? resultado.mesesImportados.join(", ")
                        : "Ninguno"}
                    </span>
                  </div>
                </div>

                <button
                  className="btn primary block"
                  onClick={aceptarImportacionExitosa}
                >
                  Aceptar
                </button>
              </>
            ) : (
              <>
                <h2>Error en la importacion</h2>

                <p>
                  {resultado.mensaje ||
                    "No se pudo realizar la importacion."}
                </p>

                {resultado.error && (
                  <p className="muted">
                    <b>Detalle:</b> {resultado.error}
                  </p>
                )}

                <button className="btn red block" onClick={cerrarModal}>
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
