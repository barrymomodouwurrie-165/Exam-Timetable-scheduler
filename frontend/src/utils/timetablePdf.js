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
  { head, body, rowsPerDay, startY, fontSize, rowHeight, columnWidths },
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
    // Never split a row, or a day's rows, across two pages.
    rowPageBreak: "avoid",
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
    // Pages after the first reuse the first page's column widths, so the
    // columns line up from page to page.
    columnStyles: {
      ...Object.fromEntries(
        (columnWidths || []).map((width, index) => [index, { cellWidth: width }]),
      ),
      0: {
        fontStyle: "bold",
        fillColor: SURFACE_VARIANT,
        cellWidth: columnWidths?.[0] ?? dateWidth,
      },
      [columnCount - 1]: {
        cellWidth: columnWidths?.[columnCount - 1] ?? timeWidth,
        fontSize: timeFontSize,
        halign: "center",
      },
    },
    // Stripe whole days, so a day's papers share one background.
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

  // Group the rows by day; a day's rows always stay together on one page.
  const days = [];
  for (let index = 0; index < body.length; index += rowsPerDay) {
    days.push(body.slice(index, index + rowsPerDay));
  }

  // Draw the days on pages, one list of days per page.
  const render = ({ fontSize, pages, perDay = rowsPerDay, rowHeight = 0, columnWidths }) => {
    const doc = newDoc();
    const startY = drawHeading(doc, { schoolName, title, periodLabel });
    const tables = pages.map((pageDays, index) => {
      if (index > 0) doc.addPage();
      return drawTable(doc, autoTable, {
        head,
        body: pageDays.flat(),
        rowsPerDay: perDay,
        startY: index === 0 ? startY : MARGIN,
        fontSize,
        rowHeight,
        columnWidths,
      });
    });
    return {
      doc,
      tables,
      startY,
      pageCount: doc.getNumberOfPages(),
      wordsFit: tables.every((table) => wordsFit(doc, table, fontSize)),
    };
  };

  // Use the text size the timetable would have with one paper a day: the
  // largest font at which one row per day fits on a single page. More
  // papers a day then take more pages instead of making the text smaller.
  const oneRowPerDay = [days.map((dayRows) => [dayRows[0]])];
  let fontSize = LARGEST_FONT;
  let result;
  for (; ; fontSize -= 0.5) {
    const single = render({ fontSize, pages: oneRowPerDay, perDay: 1 });
    result = render({ fontSize, pages: [days] });
    const fits = single.pageCount === 1 && single.wordsFit && result.wordsFit;
    if (fits || fontSize <= SMALLEST_FONT) break;
  }

  // Share the days evenly between the pages the timetable needs, so the
  // last page is not left with a single day.
  let pages = [days];
  let columnWidths;
  if (result.pageCount > 1 && days.length > 1) {
    columnWidths = result.tables[0].columns.map((column) => column.width);
    for (let pageCount = result.pageCount; pageCount <= days.length; pageCount += 1) {
      const split = Array.from({ length: pageCount }, (_, page) =>
        days.slice(
          Math.round((page * days.length) / pageCount),
          Math.round(((page + 1) * days.length) / pageCount),
        ),
      );
      const balanced = render({ fontSize, pages: split, columnWidths });
      if (balanced.pageCount === pageCount) {
        pages = split;
        result = balanced;
        break;
      }
    }
  }

  // Stretch the rows to fill the pages, at the same height on every page.
  if (body.length > 0) {
    const headHeight = result.tables[0].head[0].height;
    let rowHeight = Math.min(
      ...pages.map((pageDays, index) => {
        const top = index === 0 ? result.startY : MARGIN;
        return (tableBottom - top - headHeight) / pageDays.flat().length;
      }),
    );
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const stretched = render({ fontSize, pages, rowHeight, columnWidths });
      if (stretched.pageCount === pages.length && stretched.wordsFit) {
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
