const PRIMARY = [14, 107, 87];
const INK = [19, 33, 43];
const MUTED = [84, 99, 110];
const OUTLINE = [207, 217, 224];
const SURFACE_VARIANT = [233, 239, 243];
const STRIPE = [246, 249, 251];

export function timetablePdfFileName(schoolName, gradeName) {
  const slug = [schoolName, gradeName, "exam timetable"]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "exam-timetable"}.pdf`;
}

export async function downloadTimetablePdf(timetable) {
  const doc = await createTimetablePdf(timetable);
  doc.save(timetablePdfFileName(timetable.schoolName, timetable.gradeName));
}

// head is one row of column titles, body the timetable rows; the first column
// is the date and the last the time and duration.
export async function createTimetablePdf({
  schoolName,
  gradeName,
  periodLabel,
  head,
  body,
}) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const margin = 12;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = margin + 2;

  if (schoolName) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(schoolName.toUpperCase(), pageWidth / 2, y, { align: "center" });
    y += 7;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...INK);
  doc.text(`${gradeName} Examination Timetable`, pageWidth / 2, y, {
    align: "center",
  });
  y += 6;
  if (periodLabel) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(periodLabel, pageWidth / 2, y, { align: "center" });
    y += 3;
  }

  const columnCount = head.length;
  const fontSize = columnCount <= 8 ? 9 : columnCount <= 11 ? 8 : 7;

  autoTable(doc, {
    head: [head],
    body,
    startY: y + 4,
    margin: { left: margin, right: margin, bottom: margin + 6 },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize,
      cellPadding: 2,
      textColor: INK,
      lineColor: OUTLINE,
      lineWidth: 0.2,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
    },
    alternateRowStyles: { fillColor: STRIPE },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: SURFACE_VARIANT, cellWidth: 24 },
      [columnCount - 1]: { cellWidth: 34, fontSize: fontSize - 1 },
    },
    didParseCell: (data) => {
      const isPaperCell =
        data.section === "body" &&
        data.column.index > 0 &&
        data.column.index < columnCount - 1;
      if (isPaperCell) data.cell.styles.halign = "center";
      if (isPaperCell && data.cell.raw === "—") {
        data.cell.styles.textColor = MUTED;
      }
    },
  });

  const generated = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`Generated ${generated}`, margin, pageHeight - margin + 2);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - margin + 2, {
      align: "right",
    });
  }

  return doc;
}
