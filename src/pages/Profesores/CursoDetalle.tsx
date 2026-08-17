import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../services/api";
import { valorMes, generarPDFRiesgo, generarPDFCalificacionesCurso } from "./Reportes";

function firmaConteo(alumno: any, tipo: "app" | "excel" | "total", mes: number) {
  return Number(alumno[`firmas_${tipo}_mes${mes}`] ?? 0);
}

const TODOS_LOS_GRUPOS = "__todos__";

async function guardarBlobEnCarpeta(dirHandle: any, filename: string, blob: Blob) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

export default function CursoDetalle() {
  const { id } = useParams();
  const [data, setData] = useState<any>();
  const [mes, setMes] = useState(1);
  const [showRiesgo, setShowRiesgo] = useState(false);
  const [fechaDocumento, setFechaDocumento] = useState(new Date().toISOString().slice(0, 10));
  const [diaAsesoria, setDiaAsesoria] = useState("Viernes");
  const [horaInicio, setHoraInicio] = useState("14:00");
  const [grupoSeleccionado, setGrupoSeleccionado] = useState(TODOS_LOS_GRUPOS);
  const [exportando, setExportando] = useState(false);
  const [imprimiendo, setImprimiendo] = useState(false);
  const [editandoMaximos, setEditandoMaximos] = useState(false);
  const [guardandoMaximos, setGuardandoMaximos] = useState(false);
  const [maximosEditados, setMaximosEditados] = useState<Record<string, number>>({});
  const [firmaMovilEditando, setFirmaMovilEditando] = useState<{ idInscripcion: number; valor: number } | null>(null);
  const [guardandoFirmaMovil, setGuardandoFirmaMovil] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;

    let cancelado = false;

    const cargarCurso = async () => {
      try {
        const cursoActualizado = await api.curso(id);
        if (!cancelado) setData(cursoActualizado);
      } catch (error) {
        if (!cancelado) console.error(error);
      }
    };

    cargarCurso();

    const intervalo = window.setInterval(() => {
      if (document.visibilityState === "visible") cargarCurso();
    }, 5000);

    return () => {
      cancelado = true;
      window.clearInterval(intervalo);
    };
  }, [id]);

  const grupos = useMemo(() => {
    const map: Record<string, any[]> = {};
    (data?.alumnos || []).forEach((a: any) => {
      const g = a.grupo || "Sin grupo";
      (map[g] ||= []).push(a);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [data]);

  const maxFirmasPorGrupo = useMemo(
    () => {
      const maximosGuardados = new Map<string, number>();
      (data?.maximosFirmas || [])
        .filter((item: any) => Number(item.mes) === mes)
        .forEach((item: any) => {
          maximosGuardados.set(String(item.grupo), Number(item.maximo ?? 0));
        });

      return grupos.map(([grupo, lista]) => {
        const minimo = Math.max(0, ...lista.map((a: any) => firmaConteo(a, "total", mes)));

        return {
          grupo,
          minimo,
          maximo: maximosGuardados.has(grupo)
          ? Number(maximosGuardados.get(grupo))
          : minimo,
        };
      });
    },
    [data?.maximosFirmas, grupos, mes]
  );

  useEffect(() => {
    if (editandoMaximos) return;

    setMaximosEditados(
      Object.fromEntries(maxFirmasPorGrupo.map((item) => [item.grupo, item.maximo]))
    );
  }, [editandoMaximos, maxFirmasPorGrupo]);

  useEffect(() => {
    setFirmaMovilEditando(null);
  }, [mes]);

  if (!data) {
    return (
      <div className="shell">
        <section className="panel"><p>Cargando...</p></section>
      </div>
    );
  }

  const curso = data.curso;
  const alumnos = data.alumnos ?? [];
  const materia = curso.nombreMateria ?? "-";
  const carrera = curso.carrera ?? "-";
  const profesor = curso.profesor ?? "-";
  const periodo = curso.periodoCodigo ?? "-";
  const cuatrimestre = curso.cuatrimestreNivel ?? "-";

  const riesgo = alumnos.filter(
    (a: any) =>
      (grupoSeleccionado === TODOS_LOS_GRUPOS ||
        String(a.grupo || "Sin grupo") === grupoSeleccionado) &&
      Math.round(valorMes(a, "acta", mes)) < 7
  );

  const handleGenerarPDF = async () => {
    try {
      const picker = (window as any).showDirectoryPicker;
      const dirHandle =
        typeof picker === "function"
          ? await picker({ mode: "readwrite" })
          : null;

      if (grupoSeleccionado === TODOS_LOS_GRUPOS) {
        for (const [grupo, lista] of grupos) {
          const riesgoGrupo = lista.filter((a: any) => Math.round(valorMes(a, "acta", mes)) < 7);
          await generarPDFRiesgo({
            riesgo: riesgoGrupo,
            materia,
            carrera,
            profesor,
            cuatrimestre,
            periodo,
            mes,
            grupoSeleccionado: grupo,
            fechaDocumento,
            diaAsesoria,
            horaInicio,
          }, dirHandle);
        }

        setShowRiesgo(false);
        window.setTimeout(() => {
          alert("Los PDFs de alumnos en riesgo se generaron correctamente.");
        }, 250);
        return;
      }

      await generarPDFRiesgo({
        riesgo,
        materia,
        carrera,
        profesor,
        cuatrimestre,
        periodo,
        mes,
        grupoSeleccionado,
        fechaDocumento,
        diaAsesoria,
        horaInicio,
      }, dirHandle);
      setShowRiesgo(false);
      window.setTimeout(() => {
        alert("El PDF de alumnos en riesgo se generó correctamente.");
      }, 250);
    } catch (error: any) {
      if (error?.name !== "AbortError") {
        console.error(error);
        alert("No se pudieron generar los PDFs de alumnos en riesgo.");
      }
    }
  };

  const handleExportarMes = async () => {
    if (!id) return;

    setExportando(true);
    try {
      const picker = (window as any).showDirectoryPicker;
      if (typeof picker !== "function") {
        alert("Tu navegador no permite seleccionar una carpeta para guardar el Excel.");
        return;
      }

      const dirHandle = await picker({ mode: "readwrite" });
      const { blob, filename } = await api.exportarCursoExcel(id, mes);
      await guardarBlobEnCarpeta(dirHandle, filename, blob);
      alert("El Excel se guardo correctamente.");
    } catch (error: any) {
      if (error?.name !== "AbortError") {
        console.error(error);
        alert("No se pudo exportar el mes seleccionado. Revisa la consola o intenta de nuevo.");
      }
    } finally {
      setExportando(false);
    }
  };

  const handleMaximosFirmas = async () => {
    if (!id) return;

    if (!editandoMaximos) {
      setMaximosEditados(
        Object.fromEntries(maxFirmasPorGrupo.map((item) => [item.grupo, item.maximo]))
      );
      setEditandoMaximos(true);
      return;
    }

    setGuardandoMaximos(true);
    try {
      const maximos = maxFirmasPorGrupo.map((item) => ({
        grupo: item.grupo,
        maximo: Math.max(item.minimo, Math.trunc(Number(maximosEditados[item.grupo] ?? 0))),
      }));

      await api.actualizarMaximosFirmas(id, mes, maximos);
      const cursoActualizado = await api.curso(id);
      setData(cursoActualizado);
      setEditandoMaximos(false);
    } catch (error) {
      console.error(error);
      alert("No se pudieron actualizar los maximos de firmas.");
    } finally {
      setGuardandoMaximos(false);
    }
  };

  const cancelarEdicionMaximos = () => {
    setMaximosEditados(
      Object.fromEntries(maxFirmasPorGrupo.map((item) => [item.grupo, item.maximo]))
    );
    setEditandoMaximos(false);
  };

  const handleFirmaMovilAlumno = async (alumno: any) => {
    if (!id) return;

    const idInscripcion = Number(alumno.id);
    const firmasActuales = firmaConteo(alumno, "app", mes);
    const editandoAlumno = firmaMovilEditando?.idInscripcion === idInscripcion;

    if (!editandoAlumno) {
      if (firmasActuales <= 0) return;

      setFirmaMovilEditando({
        idInscripcion,
        valor: firmasActuales,
      });
      return;
    }

    if (firmasActuales <= 0) return;
    if ((firmaMovilEditando?.valor ?? firmasActuales) !== firmasActuales - 1) return;

    setGuardandoFirmaMovil(idInscripcion);
    try {
      await api.eliminarUltimaFirmaMovil(id, idInscripcion, mes);
      const cursoActualizado = await api.curso(id);
      setData(cursoActualizado);
      setFirmaMovilEditando(null);
    } catch (error) {
      console.error(error);
      alert("No se pudo eliminar la firma movil del alumno.");
    } finally {
      setGuardandoFirmaMovil(null);
    }
  };

  const handleImprimirPDF = async () => {
    setImprimiendo(true);
    try {
      await generarPDFCalificacionesCurso({
        grupos,
        materia,
        carrera,
        profesor,
        cuatrimestre,
        periodo,
        mes,
      });
      alert("Se Guardaron con Exito");
    } catch (error: any) {
      if (error?.name !== "AbortError") {
        console.error(error);
        alert("No se pudieron generar");
      }
    } finally {
      setImprimiendo(false);
    }
  };

  return (
    <>
      <div className="detail-fixed-section">
        <div className="shell wide detail-shell">
          <section className="detail-header-panel">
            <div className="detail-header-actions">
              <Link className="back-link" to="/cursos">&larr; Volver a cursos</Link>

              <div className="detail-actions detail-actions-center">
                <button
                  className="btn green export-month-btn"
                  onClick={handleExportarMes}
                  disabled={exportando}
                >
                  {exportando ? "Exportando..." : "Exportar Calificaciones"}
                </button>
                <button
                  className="btn orange"
                  onClick={() => {
                    setGrupoSeleccionado(TODOS_LOS_GRUPOS);
                    setShowRiesgo(true);
                  }}
                >
                  Alumnos en Riesgo
                </button>
                <button className="btn red" onClick={handleImprimirPDF} disabled={imprimiendo}>
                  {imprimiendo ? "Generando..." : "Concentrado de Calificaciones"}
                </button>
              </div>

              <div className="tabs detail-tabs header-tabs">
                {[1, 2, 3].map((n) => (
                  <button key={n} onClick={() => setMes(n)} className={mes === n ? "active" : ""}>
                    Mes {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="course-info">
              <div className="course-info-main">
                <p>Materia: <b>{materia}</b></p>
                <p>Profesor: <b>{profesor}</b></p>
                <p>Carrera: <b>{carrera}</b></p>
              </div>

              <div className="course-info-main">
                <p>Periodo: <b>{periodo}</b></p>
                <p>Cuatrimestre: <b>{cuatrimestre}</b></p>
              </div>

              <div className="max-firmas-panel">
                <div className="max-firmas-header">
                  <span>Maximos de firmas</span>
                  <div className="max-firmas-header-actions">
                    {editandoMaximos && (
                      <button
                        type="button"
                        className="max-firmas-cancel-btn"
                        onClick={cancelarEdicionMaximos}
                        disabled={guardandoMaximos}
                        title="Cancelar edicion"
                      >
                        x
                      </button>
                    )}
                    <button
                      type="button"
                      className={`max-firmas-edit-btn${editandoMaximos ? " saving" : ""}`}
                      onClick={handleMaximosFirmas}
                      disabled={guardandoMaximos}
                    >
                      {guardandoMaximos ? "Guardando..." : editandoMaximos ? "Actualizar" : "Editar"}
                    </button>
                  </div>
                </div>
                <div className="max-firmas-list">
                  {maxFirmasPorGrupo.map((item) => (
                    <label key={item.grupo} className={editandoMaximos ? "max-firmas-field" : "max-firmas-chip"}>
                      <span>Grupo {item.grupo}:</span>
                      {editandoMaximos ? (
                        <input
                          type="number"
                          min={item.minimo}
                          step="1"
                          value={maximosEditados[item.grupo] ?? item.maximo}
                          onChange={(e) =>
                            setMaximosEditados((actuales) => ({
                              ...actuales,
                              [item.grupo]: Math.max(item.minimo, Number(e.target.value)),
                            }))
                          }
                        />
                      ) : (
                        <b>{item.maximo}</b>
                      )}
                    </label>
                  ))}
                </div>
              </div>

            </div>
          </section>
        </div>
      </div>

      <div className="shell wide detail-list-shell">
        <div className="table-wrap detail-table">
          <table>
            <thead>
              <tr>
                <th>GRUPO</th>
                <th>MATRICULA</th>
                <th>ALUMNO</th>
                <th>FIRMAS APP</th>
                <th>FIRMAS EXCEL</th>
                <th>TOTAL FIRMAS</th>
                <th>FIRMAS (4.50)</th>
                <th>PROYECTO (2.50)</th>
                <th>EXAMEN (3.00)</th>
                <th>TOTAL (CALC)</th>
                <th>TOT (ACTA)</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map(([grupo, lista]) => (
                <Fragment key={grupo}>
                  {lista.map((a: any) => {
                    const acta = Math.round(valorMes(a, "acta", mes));
                    const idInscripcion = Number(a.id);
                    const firmasApp = firmaConteo(a, "app", mes);
                    const editandoFirma = firmaMovilEditando?.idInscripcion === idInscripcion;
                    const guardandoFirma = guardandoFirmaMovil === idInscripcion;
                    const firmaBajada =
                      editandoFirma && (firmaMovilEditando?.valor ?? firmasApp) === firmasApp - 1;

                    return (
                      <tr key={a.id || a.matricula}>
                        <td>{grupo}</td>
                        <td>{a.matricula}</td>
                        <td>{a.nombre}</td>
                        <td>
                          <div className="firma-app-control">
                            {editandoFirma && (
                              <button
                                type="button"
                                className="firma-app-cancel-btn"
                                onClick={() => setFirmaMovilEditando(null)}
                                disabled={guardandoFirma}
                                title="Cancelar edicion"
                              >
                                x
                              </button>
                            )}
                            {editandoFirma ? (
                              <input
                                type="number"
                                min={Math.max(0, firmasApp - 1)}
                                max={firmasApp}
                                step="1"
                                value={firmaMovilEditando?.valor ?? firmasApp}
                                disabled={guardandoFirma}
                                onKeyDown={(e) => e.preventDefault()}
                                onChange={(e) => {
                                  const valor = Math.trunc(Number(e.target.value));
                                  setFirmaMovilEditando({
                                    idInscripcion,
                                    valor: Math.min(firmasApp, Math.max(Math.max(0, firmasApp - 1), valor)),
                                  });
                                }}
                                aria-label="Firmas moviles actuales"
                              />
                            ) : (
                              <span>{firmasApp}</span>
                            )}
                            <button
                              type="button"
                              className={`firma-app-btn${editandoFirma ? " saving" : ""}`}
                              onClick={() => handleFirmaMovilAlumno(a)}
                              disabled={
                                guardandoFirma ||
                                (!editandoFirma && firmasApp <= 0) ||
                                (editandoFirma && !firmaBajada)
                              }
                              title={
                                firmasApp <= 0
                                  ? "Sin firmas moviles para eliminar"
                                  : editandoFirma
                                  ? "Eliminar la ultima firma movil"
                                  : "Editar firmas de la app"
                              }
                            >
                              {guardandoFirma ? "..." : editandoFirma ? "Actualizar" : "Editar"}
                            </button>
                          </div>
                        </td>
                        <td>{firmaConteo(a, "excel", mes)}</td>
                        <td>{firmaConteo(a, "total", mes)}</td>
                        <td>{valorMes(a, "firmas", mes).toFixed(2)}</td>
                        <td>{valorMes(a, "proyecto", mes).toFixed(2)}</td>
                        <td>{valorMes(a, "examen", mes).toFixed(2)}</td>
                        <td className="total">{valorMes(a, "total", mes).toFixed(2)}</td>
                        <td className={`acta${acta < 7 ? " acta-reprobada" : ""}`}>{acta}</td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showRiesgo && (
        <div className="modal-bg" onClick={() => setShowRiesgo(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setShowRiesgo(false)}>x</button>

            <h2 style={{ marginBottom: "20px" }}>Alumnos en Riesgo Mes {mes}</h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label>Grupo</label>
                <select value={grupoSeleccionado} onChange={(e) => setGrupoSeleccionado(e.target.value)}>
                  <option value={TODOS_LOS_GRUPOS}>Todos los grupos</option>
                  {grupos.map(([grupo]) => (
                    <option key={grupo} value={grupo}>Grupo {grupo}</option>
                  ))}
                </select>
              </div>

              <div>
                <label>Fecha de primera asesoria</label>
                <input
                  type="date"
                  value={fechaDocumento}
                  onChange={(e) => setFechaDocumento(e.target.value)}
                />
              </div>

              <div>
                <label>Dia de asesoria</label>
                <select value={diaAsesoria} onChange={(e) => setDiaAsesoria(e.target.value)}>
                  <option>Viernes</option>
                  <option>Lunes</option>
                  <option>Martes</option>
                  <option>Miercoles</option>
                  <option>Jueves</option>
                </select>
              </div>

              <div>
                <label>Hora de inicio</label>
                <input
                  type="time"
                  value={horaInicio}
                  onChange={(e) => setHoraInicio(e.target.value)}
                />
                <small style={{ display: "block", marginTop: "4px", color: "#888" }}>
                  Se generaran 3 asesorias semanales de 1 hora.
                </small>
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <button className="btn primary block" onClick={handleGenerarPDF}>
                Generar PDF
              </button>
            </div>

            <p style={{ marginTop: "14px", color: "#e53e3e", fontWeight: "600", fontSize: "14px" }}>
              Alumnos en riesgo detectados: {riesgo.length}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
