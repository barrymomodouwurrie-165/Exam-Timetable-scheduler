const PRIMARY = [14, 107, 87];
const INK = [19, 33, 43];
// const MUTED = [84, 99, 110]; 
const OUTLINE = [207, 217, 224];
const SURFACE_VARIANT = [233, 239, 243];
const STRIPE = [246, 249, 251];

export function timetablePdfFileName(schoolName, title) {
  const slug = [schoolName, title]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "exam-timetable"}.pdf`;
}

export async function downloadTimetablePdf(timetable) {
  const doc = await createTimetablePdf(timetable);
  doc.save(timetablePdfFileName(timetable.schoolName, timetable.title));
}


export function formatPdfDay(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const part = (options) =>
    date.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
  return `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })}`;
}

const MARGIN = 10;
const FOOTER_SPACE = 8;
const LARGEST_FONT = 16;
const SMALLEST_FONT = 8;


function drawHeading(doc, { schoolName, title, periodLabel }) {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = MARGIN + 4;

  if (schoolName) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...INK);
    doc.text(schoolName.toUpperCase(), pageWidth / 2, y, { align: "center" });
    y += 9;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...INK);
  doc.text(title, pageWidth / 2, y, { align: "center", maxWidth: pageWidth - 2 * MARGIN });
  y += 7;
  if (periodLabel) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(...INK);
    doc.text(periodLabel, pageWidth / 2, y, { align: "center" });
    y += 4;
  }
  return y + 4;
}


function widestLine(doc, lines, fontSize, fontStyle) {
  doc.setFont("helvetica", fontStyle);
  doc.setFontSize(fontSize);
  return Math.max(
    ...lines.flatMap((text) =>
      String(text)
        .split("\n")
        .map((line) => doc.getTextWidth(line)),
    ),
  );
}

function wordsFit(doc, table, fontSize) {
  const padding = fontSize * 0.25;
  const columns = table.columns;
  return columns.slice(1, -1).every((column, offset) => {
    const index = offset + 1;
    const cells = [table.head[0], ...table.body].map((row) => row.cells[index]);
    return cells.every((cell) => {
      if (!cell) return true;
      const words = String(cell.raw ?? "").split(/\s+/).filter(Boolean);
      if (words.length === 0) return true;
      const width = widestLine(
        doc,
        words,
        cell.styles.fontSize,
        cell.styles.fontStyle,
      );
      return width + 2 * padding <= column.width + 0.01;
    });
  });
}

// With more than one paper a day, each day's date is written once in a cell
// spanning that day's rows. The rows after the first leave the date out.
function spanDates(body, rowsPerDay) {
  if (rowsPerDay <= 1) return body;
  return body.map((row, index) =>
    index % rowsPerDay === 0
      ? [{ content: row[0], rowSpan: rowsPerDay }, ...row.slice(1)]
      : row.slice(1),
  );
}

function drawTable(
  doc,
  autoTable,
  { head, body, rowsPerDay, startY, fontSize, rowHeight },
) {
  const columnCount = head.length;
  const padding = fontSize * 0.25;
  const dateWidth =
    widestLine(doc, [head[0], ...body.map((row) => row[0])], fontSize, "bold") +
    2 * padding + 1;
  const timeFontSize = fontSize - 1;
  const timeWidth =
    widestLine(doc, body.map((row) => row.at(-1)), timeFontSize, "normal") +
    2 * padding + 1;

  autoTable(doc, {
    head: [head],
    body: spanDates(body, rowsPerDay),
    startY,
    margin: { left: MARGIN, right: MARGIN, bottom: MARGIN + FOOTER_SPACE },
    tableWidth: "auto",
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize,
      cellPadding: padding,
      textColor: INK,
      lineColor: OUTLINE,
      lineWidth: 0.25,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
    },
    bodyStyles: { minCellHeight: rowHeight },
    // Stripe whole days, so a day's papers share one background.
    columnStyles: {
      0: { fontStyle: "bold", fillColor: SURFACE_VARIANT, cellWidth: dateWidth },
      [columnCount - 1]: {
        cellWidth: timeWidth,
        fontSize: timeFontSize,
        halign: "center",
      },
    },
    didParseCell: (data) => {
      if (
        data.section === "body" &&
        data.column.index > 0 &&
        Math.floor(data.row.index / rowsPerDay) % 2 === 1
      ) {
        data.cell.styles.fillColor = STRIPE;
      }
      const isPaperCell =
        data.section === "body" &&
        data.column.index > 0 &&
        data.column.index < columnCount - 1;
      if (isPaperCell) data.cell.styles.halign = "center";
      if (isPaperCell && data.cell.raw === "—") {
        data.cell.styles.textColor = INK;
      }
    },
  });
  
  const drawn = doc.lastAutoTable;
  return drawn.table ?? drawn;
}

export async function createTimetablePdf({
  schoolName,
  title,
  periodLabel,
  head,
  body,
  rowsPerDay = 1,
}) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const newDoc = () =>
    new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageHeight = newDoc().internal.pageSize.getHeight();
  const tableBottom = pageHeight - MARGIN - FOOTER_SPACE;

  const render = (fontSize, rowHeight = 0) => {
    const doc = newDoc();
    const startY = drawHeading(doc, { schoolName, title, periodLabel });
    const table = drawTable(doc, autoTable, {
      head,
      body,
      rowsPerDay,
      startY,
      fontSize,
      rowHeight,
    });
    return {
      doc,
      table,
      startY,
      fits: doc.getNumberOfPages() === 1 && wordsFit(doc, table, fontSize),
    };
  };

  let fontSize = LARGEST_FONT;
  let result = render(fontSize);
  while (!result.fits && fontSize > SMALLEST_FONT) {
    fontSize -= 0.5;
    result = render(fontSize);
  }

  if (result.fits && body.length > 0) {
    const headHeight = result.table.head[0].height;
    let rowHeight = (tableBottom - result.startY - headHeight) / body.length;
    
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const stretched = render(fontSize, rowHeight);
      if (stretched.fits) {
        result = stretched;
        break;
      }
      rowHeight -= 0.5;
    }
  }

  const { doc } = result;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...INK);
    const footerY = pageHeight - MARGIN;
    doc.text("Designed by BarryDevHub", MARGIN, footerY);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - MARGIN, footerY, {
      align: "right",
    });
  }

  return doc;
}
