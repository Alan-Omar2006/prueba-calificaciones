import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import { api } from "../../services/api";
import { inicialesMateria } from "./Reportes";
import "../../qr.css";

type AlumnoQR = {
  id: number;
  grupo?: string;
  token: string;
  matricula: string;
  nombre: string;
};

function limpiarNombreArchivo(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function nombreArchivoQR(periodo: string, materia: string, cuatrimestre: string | number, grupo: string) {
  const iniciales = inicialesMateria(materia);
  const cuatriTexto = String(cuatrimestre).padStart(2, "0");
  return limpiarNombreArchivo(`QR-${periodo}-${iniciales}-${cuatriTexto}-${grupo}`);
}

async function guardarBlobEnCarpeta(dirHandle: any, filename: string, blob: Blob) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

function textoCurso(curso: any) {
  return {
    materia: curso?.nombreMateria || curso?.nombre_materia || "-",
    claveCurso: curso?.claveCurso || curso?.clave_curso || "",
    claveMateria: curso?.claveMateria || curso?.clave_materia || "",
    carrera: curso?.carrera || "-",
    profesor: curso?.profesor || "-",
    idProfesor: curso?.idProfesor || curso?.id_profesor || "",
    periodo: curso?.periodoCodigo || curso?.periodo_codigo || "-",
    cuatrimestre:
      curso?.cuatrimestreNivel || curso?.cuatrimestre_nivel || "-",
  };
}

function agruparAlumnos(alumnos: AlumnoQR[]) {
  const mapa: Record<string, AlumnoQR[]> = {};

  alumnos.forEach((alumno) => {
    const grupo = alumno.grupo || "Sin grupo";
    (mapa[grupo] ||= []).push(alumno);
  });

  return Object.entries(mapa)
    .map(([nombre, lista]) => ({
      nombre,
      alumnos: lista.sort((a, b) => a.nombre.localeCompare(b.nombre)),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

async function qrAlumno(alumno: AlumnoQR, cursoId: string, curso: any) {
  const info = textoCurso(curso);
  const cursoStable = info.claveCurso;

  if (!cursoStable) {
    throw new Error("Este curso no tiene clave estable. Vuelve a importarlo con Clave_materia en la hoja Datos.");
  }

  const payload = {
    matricula: alumno.matricula,
    clave_curso: cursoStable,
    clave_materia: info.claveMateria || undefined,
    id_profesor: info.idProfesor || undefined,
    token: alumno.token,
  };

  return QRCode.toDataURL(JSON.stringify(payload), {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 512,
  });
}

async function generarPDFGrupo(params: {
  cursoId: string;
  curso: any;
  grupo: string;
  alumnos: AlumnoQR[];
}) {
  const { cursoId, curso, grupo, alumnos } = params;
  const { materia, periodo, profesor, cuatrimestre } = textoCurso(curso);
  const doc = new jsPDF("p", "mm", "letter");

  const pageW = doc.internal.pageSize.getWidth();
  const cardX = 24;
  const cardY = 22;
  const cardW = pageW - cardX * 2;
  const cardH = 96;
  const leftX = cardX + 6;
  const topY = cardY + 8;
  const blue = [37, 99, 235] as [number, number, number];
  const navy = [30, 58, 138] as [number, number, number];
  const gray = [107, 114, 128] as [number, number, number];
  const dark = [17, 24, 39] as [number, number, number];
  const qrBoxX = cardX + 95;
  const qrBoxY = cardY + 20;
  const qrBoxSize = 62;
  const qrSize = 47;
  const labelFont = 6.5;
  const valueFont = 8;

  for (let i = 0; i < alumnos.length; i++) {
    if (i > 0) {
      doc.addPage();
    }

    const alumno = alumnos[i];
    const qr = await qrAlumno(alumno, cursoId, curso);

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, doc.internal.pageSize.getHeight(), "F");

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.5);
    doc.setLineDashPattern([2, 2], 0);
    doc.roundedRect(cardX, cardY, cardW, cardH, 3, 3);
    doc.setLineDashPattern([], 0);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...navy);
    doc.text("CREDENCIAL QR DE FIRMAS DIGITALES", pageW / 2, topY, {
      align: "center",
    });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...gray);
    doc.text("Sistema Escolar de Calificaciones y Asistencia", pageW / 2, topY + 5, {
      align: "center",
    });

    doc.setDrawColor(...blue);
    doc.setLineWidth(0.45);
    doc.line(cardX + 6, topY + 7, cardX + cardW - 6, topY + 7);

    doc.setFontSize(labelFont);
    doc.setTextColor(...gray);
    doc.text("ALUMNO", leftX, cardY + 23);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...navy);
    doc.text(alumno.nombre.toUpperCase(), leftX, cardY + 29, {
      maxWidth: 72,
    });

    doc.setFontSize(labelFont);
    doc.setTextColor(...gray);
    doc.text("MATRICULA", leftX, cardY + 37);
    doc.text("PERIODO", leftX + 39, cardY + 37);

    doc.setFontSize(valueFont);
    doc.setTextColor(...dark);
    doc.text(alumno.matricula, leftX, cardY + 42);
    doc.text(periodo, leftX + 39, cardY + 42);

    doc.setFontSize(labelFont);
    doc.setTextColor(...gray);
    doc.text("MATERIA", leftX, cardY + 50);

    doc.setFontSize(valueFont);
    doc.setTextColor(...dark);
    doc.text(materia, leftX, cardY + 55, { maxWidth: 68 });

    doc.setFontSize(labelFont);
    doc.setTextColor(...gray);
    doc.text("GRUPO", leftX, cardY + 64);
    doc.text("CUATRIMESTRE", leftX + 39, cardY + 64);

    doc.setFontSize(valueFont);
    doc.setTextColor(...dark);
    doc.text(grupo, leftX, cardY + 69);
    doc.text(String(cuatrimestre), leftX + 39, cardY + 69);

    doc.setFontSize(labelFont);
    doc.setTextColor(...gray);
    doc.text("PROFESOR", leftX, cardY + 74);

    doc.setFontSize(valueFont);
    doc.setTextColor(...dark);
    doc.text(profesor, leftX, cardY + 79, { maxWidth: 76 });

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 2, 2, "FD");
    doc.addImage(qr, "PNG", qrBoxX + 7.5, qrBoxY + 7.5, qrSize, qrSize);

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(cardX + 6, cardY + 86, cardW - 12, 10, 1.5, 1.5, "F");
    doc.setDrawColor(...blue);
    doc.setLineWidth(0.8);
    doc.line(cardX + 6, cardY + 87, cardX + 6, cardY + 95);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(...gray);
    doc.text("INSTRUCCIONES DE USO:", cardX + 10, cardY + 91);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.text(
      "Recorta este recuadro por la linea punteada y pegalo al inicio de tu libreta de apuntes. Esta credencial QR sera escaneada por tu profesor para registrar digitalmente tus firmas, asistencias y participaciones en cada clase.",
      cardX + 40,
      cardY + 91,
      { maxWidth: cardW - 48 }
    );
  }

  const archivo = nombreArchivoQR(periodo, materia, cuatrimestre, grupo);
  return {
    filename: `${archivo}.pdf`,
    blob: doc.output("blob"),
  };
}

export default function GenerarQR() {
  const { id } = useParams();
  const [cursoLista, setCursoLista] = useState<any>(null);
  const [cursoDetalle, setCursoDetalle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generando, setGenerando] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<{
    titulo: string;
    detalle: string;
  } | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    Promise.all([api.cursos(), api.curso(id)])
      .then(([cursos, detalle]) => {
        setCursoLista(cursos.find((c: any) => String(c.id) === id) || null);
        setCursoDetalle(detalle);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const curso = cursoLista || cursoDetalle?.curso;
  const alumnos: AlumnoQR[] = cursoDetalle?.alumnos || [];
  const grupos = useMemo(() => agruparAlumnos(alumnos), [alumnos]);
  const info = textoCurso(curso);

  async function descargarGrupo(grupo: string, lista: AlumnoQR[]) {
    if (!id || !curso) return;

    setGenerando(grupo);
    try {
      const archivo = await generarPDFGrupo({
        cursoId: id,
        curso,
        grupo,
        alumnos: lista,
      });

      const picker = (window as any).showDirectoryPicker;
      if (typeof picker !== "function") {
        alert("Tu navegador no permite seleccionar una carpeta para guardar los PDFs.");
        return;
      }

      const dirHandle = await picker({ mode: "readwrite" });
      await guardarBlobEnCarpeta(dirHandle, archivo.filename, archivo.blob);
      setMensajeExito({
        titulo: "QR guardado correctamente",
        detalle: `Se guardo el PDF de codigos QR del Grupo ${grupo}.`,
      });
    } finally {
      setGenerando(null);
    }
  }

  async function descargarTodos() {
    if (!id || !curso) return;

    setGenerando("todos");
    try {
      const picker = (window as any).showDirectoryPicker;
      if (typeof picker !== "function") {
        alert("Tu navegador no permite seleccionar una carpeta para guardar los PDFs.");
        return;
      }

      const dirHandle = await picker({ mode: "readwrite" });

      for (const grupo of grupos) {
        const archivo = await generarPDFGrupo({
          cursoId: id,
          curso,
          grupo: grupo.nombre,
          alumnos: grupo.alumnos,
        });

        await guardarBlobEnCarpeta(dirHandle, archivo.filename, archivo.blob);
      }
      setMensajeExito({
        titulo: "QRs guardados correctamente",
        detalle: `Se guardaron los PDFs de codigos QR de ${grupos.length} grupos.`,
      });
    } finally {
      setGenerando(null);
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
    <div className="shell qr-shell">
      <section className="panel qr-page">
        <div className="qr-topbar">
          <Link className="btn gray qr-back" to="/cursos">
            Regresar a cursos
          </Link>

          <div className="success-box">
            Los codigos QR se generan con los tokens existentes en la base de datos.
          </div>
        </div>

        <div className="qr-header-card">
          <p className="label-purple">CURSO SELECCIONADO</p>
          <h1>{info.materia}</h1>
          <p className="muted">{info.carrera}</p>

          <div className="qr-header-grid">
            <div>
              <strong>PROFESOR</strong>
              <p>{info.profesor}</p>
            </div>
            <div>
              <strong>PERIODO</strong>
              <p>{info.periodo}</p>
            </div>
            <div>
              <strong>CUATRIMESTRE / NIVEL</strong>
              <p>{info.cuatrimestre} Cuatrimestre</p>
            </div>
            <div>
              <strong>ALUMNOS INSCRITOS</strong>
              <p>{alumnos.length} alumnos</p>
            </div>
          </div>
        </div>

        <h2>Archivos de codigos QR por grupo</h2>

        <div className="qr-grid">
          {grupos.map((g) => (
            <div className="qr-card" key={g.nombre}>
              <div>
                <b>GRUPO: {g.nombre}</b>
                <span>{g.alumnos.length} alumnos</span>
              </div>

              <button
                className="btn purple block"
                disabled={generando !== null}
                onClick={() => descargarGrupo(g.nombre, g.alumnos)}
              >
                {generando === g.nombre ? "Generando..." : "Descargar PDF"}
              </button>
            </div>
          ))}
        </div>

        <div className="zip-box">
          <div>
            <h2>Descargar todos los grupos</h2>
            <p>Genera un PDF independiente por cada grupo del curso.</p>
          </div>

          <button
            className="zip-btn"
            disabled={generando !== null || grupos.length === 0}
            onClick={descargarTodos}
          >
            {generando ? "Generando..." : "Descargar PDFs"}
          </button>
        </div>
      </section>

      {mensajeExito && (
        <div className="modal-bg" onClick={() => setMensajeExito(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setMensajeExito(null)}>
              x
            </button>

            <h2>{mensajeExito.titulo}</h2>
            <p className="muted">{mensajeExito.detalle}</p>

            <button
              className="btn primary block"
              onClick={() => setMensajeExito(null)}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
