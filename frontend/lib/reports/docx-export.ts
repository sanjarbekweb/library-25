import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { cellText, type ExportDocument, type ExportTable } from "./export-table";

const HAIRLINE = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" } as const;
const CELL_BORDERS = { top: HAIRLINE, bottom: HAIRLINE, left: HAIRLINE, right: HAIRLINE };

function textCell(text: string, header = false): TableCell {
  return new TableCell({
    borders: CELL_BORDERS,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: "F2F2F2" } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ children: [new TextRun({ text, bold: header, size: header ? 18 : 17 })] })],
  });
}

function tableBlock(table: ExportTable): (Paragraph | Table)[] {
  const header = new TableRow({ tableHeader: true, children: table.columns.map((column) => textCell(column.label, true)) });
  const rows = table.rows.map(
    (row) => new TableRow({ cantSplit: true, children: table.columns.map((column) => textCell(cellText(row[column.key]))) }),
  );
  return [
    new Paragraph({ text: table.name, heading: HeadingLevel.HEADING_2, spacing: { before: 320, after: 120 } }),
    table.rows.length
      ? new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [header, ...rows] })
      : new Paragraph({ children: [new TextRun({ text: "No entries in this period.", italics: true })] }),
  ];
}

/** Printable Word report: title, key figures, then each table. Landscape so wide registers fit. */
export async function documentToDocx(doc: ExportDocument): Promise<Blob> {
  const summary = new Table({
    width: { size: 60, type: WidthType.PERCENTAGE },
    rows: doc.summary.map(
      (item) => new TableRow({ children: [textCell(item.label, true), textCell(cellText(item.value))] }),
    ),
  });

  const document = new Document({
    creator: "libra25",
    title: doc.title,
    description: doc.subtitle,
    sections: [
      {
        properties: { page: { size: { orientation: PageOrientation.LANDSCAPE }, margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
        children: [
          new Paragraph({ text: doc.title, heading: HeadingLevel.TITLE }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 240 }, children: [new TextRun({ text: doc.subtitle, color: "595959" })] }),
          summary,
          ...doc.tables.flatMap(tableBlock),
        ],
      },
    ],
  });

  return Packer.toBlob(document);
}
