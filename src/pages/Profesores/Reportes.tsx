import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// â”€â”€â”€ Tipos â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type ParamsPDFRiesgo = {
  riesgo: any[];
  materia: string;
  carrera: string;
  profesor: string;
  cuatrimestre: string | number;
  periodo: string;
  mes: number;
  grupoSeleccionado: string;
  fechaDocumento: string;
  diaAsesoria: string;
  horaInicio: string;
};

export type ParamsPDFCalificaciones = {
  grupos: [string, any[]][];
  materia: string;
  carrera: string;
  profesor: string;
  cuatrimestre: string | number;
  periodo: string;
  mes: number;
};

// â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function valorMes(a: any, campo: string, mes: number) {
  return Number(a[`${campo}_mes${mes}`] || 0);
}

export function inicialesMateria(materia: string) {
  const excluir = new Set([
    "de", "del", "en", "el", "la", "los", "las",
    "a", "al", "y", "e", "o", "u", "con", "sin",
    "por", "para", "que", "un", "una", "unos", "unas",
  ]);
  return materia
    .split(" ")
    .filter((p) => p.trim().length > 0)
    .filter((p) => !excluir.has(p.toLowerCase()))
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function formatoFecha(fecha: string) {
  const [anio, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${anio}`;
}

export function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T00:00:00`);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function sumarUnaHora(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return `${String(h + 1).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function causaRiesgo(a: any, mes: number) {
  const criterios = [
    { nombre: "FALTAN FIRMAS",             valor: valorMes(a, "firmas",   mes), maximo: 4.5 },
    { nombre: "BAJO DESEMPEÑO EN PROYECTO", valor: valorMes(a, "proyecto", mes), maximo: 2.5 },
    { nombre: "REPROBÓ EL EXAMEN",          valor: valorMes(a, "examen",   mes), maximo: 3   },
  ];
  return criterios
    .map((c) => ({ ...c, porcentaje: c.maximo > 0 ? c.valor / c.maximo : 0 }))
    .sort((a, b) => a.porcentaje - b.porcentaje)[0]?.nombre || "BAJO DESEMPEÑO";
}

// â”€â”€â”€ Generador de PDF â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function nombreArchivoCalificaciones(
  periodo: string,
  materia: string,
  cuatrimestre: string | number,
  grupo: string,
  mes: number
) {
  const iniciales = inicialesMateria(materia);
  const cuatriTexto = String(cuatrimestre).padStart(2, "0");
  const grupoLimpio = String(grupo).replace(/[\\/:*?"<>|]/g, "_");
  return `${periodo}-CONCAL-TI-${iniciales}-${cuatriTexto}-${grupoLimpio}-P${mes}-EJC.pdf`;
}

function generarPDFCalificacionesGrupo(p: ParamsPDFCalificaciones, grupo: string, alumnos: any[]) {
  const { materia, carrera, profesor, cuatrimestre, periodo, mes } = p;
  const doc = new jsPDF("p", "mm", "a4");
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const left = 14;
  const tableW = 182;
  const right = pageW - left - tableW;

  const totalAlumnos = alumnos.length;
  const totalAprobados = alumnos.filter((a: any) => Math.round(valorMes(a, "acta", mes)) >= 7).length;
  const totalReprobados = totalAlumnos - totalAprobados;
  const porcentajeAprobados = totalAlumnos > 0 ? (totalAprobados / totalAlumnos) * 100 : 0;
  const porcentajeReprobados = totalAlumnos > 0 ? (totalReprobados / totalAlumnos) * 100 : 0;

  doc.setTextColor(23, 49, 98);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.text("Universidad Tecnológica de la Huasteca Hidalguense", pageW / 2, 20, { align: "center" });

  doc.setTextColor(30, 43, 74);
  doc.setFontSize(10);
  doc.text(`Carrera ${carrera}, Periodo ${periodo}`, pageW / 2, 28, { align: "center" });
  doc.text(`Materia ${materia}, Cuatrimestre ${cuatrimestre}, Grupo ${grupo}`, pageW / 2, 36, { align: "center" });
  doc.text(`Profesor ${profesor}, Mes ${mes}`, pageW / 2, 44, { align: "center" });

  autoTable(doc, {
    startY: 53,
    head: [[
      "NO.",
      "MATRÍCULA",
      "ALUMNO",
      "FIRMAS\n(4.50)",
      "PROYECTO\n(2.50)",
      "EXAMEN\n(3.00)",
      "TOTAL\n(CALC)",
      "TOT\n(ACTA)",
    ]],
    body: alumnos.map((a: any, idx: number) => [
      idx + 1,
      a.matricula,
      String(a.nombre || "").toUpperCase(),
      valorMes(a, "firmas", mes).toFixed(2),
      valorMes(a, "proyecto", mes).toFixed(2),
      valorMes(a, "examen", mes).toFixed(2),
      valorMes(a, "total", mes).toFixed(2),
      Math.round(valorMes(a, "acta", mes)),
    ]),
    theme: "grid",
    margin: { left, right },
    tableWidth: tableW,
    styles: {
      font: "helvetica",
      fontSize: 8.7,
      minCellHeight: 7.8,
      cellPadding: { top: 2, right: 1.4, bottom: 2, left: 1.4 },
      textColor: [30, 43, 74],
      lineColor: [216, 222, 234],
      lineWidth: 0.12,
      overflow: "linebreak",
      valign: "middle",
      halign: "center",
    },
    headStyles: {
      fontStyle: "bold",
      halign: "center",
      valign: "middle",
      textColor: [26, 43, 82],
      fillColor: [243, 246, 251],
      lineColor: [216, 222, 234],
      lineWidth: 0.12,
    },
    bodyStyles: {
      fontStyle: "normal",
      fillColor: [255, 255, 255],
    },
    alternateRowStyles: {
      fillColor: [247, 249, 252],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: "center" },
      1: { cellWidth: 24, halign: "center" },
      2: { cellWidth: 49, halign: "left" },
      3: { cellWidth: 24, halign: "center" },
      4: { cellWidth: 24, halign: "center" },
      5: { cellWidth: 22, halign: "center" },
      6: { cellWidth: 16, halign: "center" },
      7: { cellWidth: 14, halign: "center" },
    },
    didParseCell: (data) => {
      if (data.section !== "body" || data.column.index !== 7) return;

      const alumno = alumnos[data.row.index];
      const acta = Math.round(valorMes(alumno, "acta", mes));
      if (acta < 7) {
        data.cell.styles.textColor = [190, 0, 0];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 53;
  const resumenEnPrimeraPagina = doc.getNumberOfPages() === 1;
  if (resumenEnPrimeraPagina) {
    doc.addPage();
  }

  const yResumen = resumenEnPrimeraPagina ? 22 : Math.min(finalY + 14, pageH - 38);
  doc.setTextColor(30, 43, 74);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Total de alumnos: ${totalAlumnos}`, left, yResumen);
  doc.text(
    `Total de alumnos aprobados: ${totalAprobados} (${porcentajeAprobados.toFixed(2)}%)`,
    left,
    yResumen + 8
  );
  doc.text(
    `Total de alumnos reprobados: ${totalReprobados} (${porcentajeReprobados.toFixed(2)}%)`,
    left,
    yResumen + 16
  );

  return {
    filename: nombreArchivoCalificaciones(periodo, materia, cuatrimestre, grupo, mes),
    blob: doc.output("blob"),
  };
}

async function guardarBlobEnCarpeta(dirHandle: any, filename: string, blob: Blob) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

function descargarBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function generarPDFCalificacionesCurso(p: ParamsPDFCalificaciones) {
  const archivos = p.grupos.map(([grupo, alumnos]) =>
    generarPDFCalificacionesGrupo(p, grupo, alumnos)
  );

  const picker = (window as any).showDirectoryPicker;
  if (typeof picker !== "function") {
    archivos.forEach(({ filename, blob }) => descargarBlob(filename, blob));
    return archivos.length;
  }

  const dirHandle = await picker({ mode: "readwrite" });
  for (const archivo of archivos) {
    await guardarBlobEnCarpeta(dirHandle, archivo.filename, archivo.blob);
  }

  return archivos.length;
}

function crearArchivoPDFRiesgo(p: ParamsPDFRiesgo) {
  const {
    riesgo, materia, carrera, profesor, cuatrimestre,
    periodo, mes, grupoSeleccionado, fechaDocumento, diaAsesoria, horaInicio,
  } = p;

  const doc = new jsPDF("p", "mm", "a4");
  const pageW = doc.internal.pageSize.getWidth();
  const iniciales = inicialesMateria(materia);
  const cuatriTexto = String(cuatrimestre).padStart(2, "0");
  const nombreArchivo = `${periodo}-ALURIE-TI-${iniciales}-${cuatriTexto}-${grupoSeleccionado}-P${mes}-EJC.pdf`;

  const left   = 18;
  const tableW = 174;
  const right  = left + tableW;
  const lineW  = 0.18;

  doc.setLineWidth(lineW);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");

  // Títulos
  doc.setFontSize(11);
  doc.text("FORMATO DE SEGUIMIENTO DE ALUMNOS EN RIESGO", pageW / 2, 19, { align: "center" });
  doc.text("PARA PROFESORES DE ASIGNATURA",               pageW / 2, 25, { align: "center" });

  // Encabezado
  const labelX         = left;
  const valueX         = 36;
  const valueEndX      = 128;
  const rightLabelX    = 149;
  const rightLineStart = 176;
  const rightLineEnd   = 190;
  const rightValueCenter = (rightLineStart + rightLineEnd) / 2;
  const y1    = 36.5;
  const rowGap = 7;

  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");

  const rowsInfo = [
    ["Carrera:", carrera.toUpperCase(), "Cuatrimestre:", cuatriTexto],
    ["Materia:", materia.toUpperCase(),  "Grupo:",        grupoSeleccionado],
    ["Docente:", profesor.toUpperCase(), "Fecha:",        formatoFecha(fechaDocumento)],
  ];

  rowsInfo.forEach((r, idx) => {
    const y = y1 + idx * rowGap;
    doc.text(r[0], labelX, y);
    doc.text(r[1], valueX, y);
    doc.line(valueX, y + 2.5, valueEndX, y + 2.5);
    doc.setFont("helvetica", "bold");
    doc.text(r[2], rightLabelX, y);
    doc.text(r[3], rightValueCenter, y, { align: "center" });
    doc.line(rightLineStart, y + 2.5, rightLineEnd, y + 2.5);
  });

  // Tabla de alumnos en riesgo
  autoTable(doc, {
    startY: 60,
    head: [["Matrícula", "Nombre del Alumno", "Cal", "Comportamiento (Breve\nDescripción o causa de Reprobación)", "Asesoría\nSi/No"]],
    body: riesgo.map((a: any) => [
      a.matricula,
      String(a.nombre || "").toUpperCase(),
      Math.round(valorMes(a, "acta", mes)),
      "REPROBO EL EXAMEN",
      "Si",
    ]),
    theme: "grid",
    margin: { left, right: pageW - right },
    tableWidth: tableW,
    styles: {
      font: "helvetica", fontSize: 8.2,
      cellPadding: { top: 2.1, right: 1.7, bottom: 2.1, left: 1.7 },
      halign: "center", valign: "middle",
      lineColor: [0, 0, 0], lineWidth: 0.15,
      textColor: [0, 0, 0], overflow: "linebreak",
    },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold", halign: "center" },
    bodyStyles: { fontStyle: "normal" },
    columnStyles: {
      0: { cellWidth: 20, halign: "center" },
      1: { cellWidth: 68, halign: "left"   },
      2: { cellWidth:  9, halign: "center" },
      3: { cellWidth: 59, halign: "center" },
      4: { cellWidth: 18, halign: "center" },
    },
  });

  // Tabla disponibilidad horaria
  const finHora = sumarUnaHora(horaInicio);
  const yDisponibilidad = (doc as any).lastAutoTable.finalY + 5.3;

  autoTable(doc, {
    startY: yDisponibilidad,
    head: [["DISPONIBILIDAD HORARIA PARA ASESORÍAS"]],
    body: [],
    theme: "grid",
    margin: { left, right: pageW - right },
    tableWidth: tableW,
    styles: {
      font: "helvetica", fontSize: 8,
      cellPadding: { top: 2.1, bottom: 2.1 },
      halign: "center", valign: "middle",
      lineColor: [0, 0, 0], lineWidth: 0.15, textColor: [0, 0, 0],
    },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold" },
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY,
    head: [["DÍA", "HORA"]],
    body: [0, 7, 14].map((dias) => [
      `${diaAsesoria.toUpperCase()} ${formatoFecha(sumarDias(fechaDocumento, dias))}`,
      `${horaInicio}-${finHora}`,
    ]),
    theme: "grid",
    margin: { left, right: pageW - right },
    tableWidth: tableW,
    styles: {
      font: "helvetica", fontSize: 8,
      cellPadding: { top: 2.1, bottom: 2.1 },
      halign: "center", valign: "middle",
      lineColor: [0, 0, 0], lineWidth: 0.15, textColor: [0, 0, 0],
    },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: tableW / 2 },
      1: { cellWidth: tableW / 2 },
    },
  });

  // Segunda página: cuadro de firmas
  const sigX = left;
  const sigW = tableW;
  const sigH = 32;
  const pageH = doc.internal.pageSize.getHeight();
  const finalTablesY = (doc as any).lastAutoTable.finalY || 30;
  let sigY = finalTablesY + 12;

  if (sigY + sigH > pageH - 18) {
    doc.addPage();
    sigY = 30;
  }

  const midX = sigX + sigW / 2;
  const bottomRowH = 9;
  const bottomY = sigY + sigH - bottomRowH;

  doc.setLineWidth(lineW);
  doc.rect(sigX, sigY, sigW, sigH);
  doc.line(midX, sigY, midX, sigY + sigH);
  doc.line(sigX, bottomY, sigX + sigW, bottomY);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);

  doc.text("ENTREGA",               sigX + sigW * 0.25, sigY + 7,  { align: "center" });
  doc.text("RECIBE",                sigX + sigW * 0.75, sigY + 7,  { align: "center" });
  doc.text("DIRECTOR DE LA CARRERA",sigX + sigW * 0.75, sigY + 12, { align: "center" });
  doc.text("ORTEGA CRESPO CESAR ADRIAN", sigX + sigW * 0.75, sigY + 22, { align: "center" });
  doc.text(profesor.toUpperCase(),  sigX + sigW * 0.25, bottomY + 6, { align: "center" });
  doc.text("SELLO",                 sigX + sigW * 0.75, bottomY + 6, { align: "center" });

  return {
    filename: nombreArchivo,
    blob: doc.output("blob"),
  };
}

export async function generarPDFRiesgo(p: ParamsPDFRiesgo, dirHandle?: any) {
  const archivo = crearArchivoPDFRiesgo(p);

  if (dirHandle) {
    await guardarBlobEnCarpeta(dirHandle, archivo.filename, archivo.blob);
  } else {
    descargarBlob(archivo.filename, archivo.blob);
  }

  return archivo.filename;
}



