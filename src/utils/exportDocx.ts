import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import { EvidenceImage, IncidentReport } from '../types/incident';
import { calculateDuration, getShortSeverity } from './dateUtils';

const HEADER_BG = '1E3A5F';
const LABEL_BG = 'F1F5F9';
const BORDER_COLOR = '475569';

const tableBorders = {
  top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

function textParagraphs(text: string, monospace = false): Paragraph[] {
  const lines = (text || '—').split(/\r?\n/);
  return lines.map(
    (line) =>
      new Paragraph({
        spacing: { before: 20, after: 20 },
        children: [
          new TextRun({
            text: line || ' ',
            font: monospace ? 'Courier New' : 'Calibri',
            size: monospace ? 18 : 20, // 9pt / 10pt
          }),
        ],
      })
  );
}

function labelCell(text: string, widthPct?: number): TableCell {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: { type: ShadingType.CLEAR, fill: LABEL_BG },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text,
            bold: true,
            font: 'Calibri',
            size: 20,
            color: '0F172A',
          }),
        ],
      }),
    ],
  });
}

function valueCell(
  text: string,
  options?: { colSpan?: number; widthPct?: number; monospace?: boolean }
): TableCell {
  return new TableCell({
    columnSpan: options?.colSpan,
    width: options?.widthPct ? { size: options.widthPct, type: WidthType.PERCENTAGE } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: textParagraphs(text, options?.monospace),
  });
}

function sectionHeaderRow(title: string, colSpan: number): TableRow {
  return new TableRow({
    children: [
      new TableCell({
        columnSpan: colSpan,
        shading: { type: ShadingType.CLEAR, fill: HEADER_BG },
        margins: { top: 90, bottom: 90, left: 120, right: 120 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: title.toUpperCase(),
                bold: true,
                font: 'Calibri',
                size: 21,
                color: 'FFFFFF',
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

async function fetchImageData(
  img: EvidenceImage
): Promise<{ data: Uint8Array; width: number; height: number; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null> {
  try {
    const res = await fetch(img.url);
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    const mime = blob.type.toLowerCase();
    const type: 'png' | 'jpg' | 'gif' | 'bmp' = mime.includes('png')
      ? 'png'
      : mime.includes('gif')
      ? 'gif'
      : mime.includes('bmp')
      ? 'bmp'
      : 'jpg';

    // Get natural dimensions
    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const image = new Image();
      const objUrl = URL.createObjectURL(blob);
      image.onload = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ width: image.naturalWidth || 600, height: image.naturalHeight || 340 });
      };
      image.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ width: 600, height: 340 });
      };
      image.src = objUrl;
    });

    const maxWidth = 440;
    let width = dims.width;
    let height = dims.height;
    if (width > maxWidth) {
      height = Math.round((height * maxWidth) / width);
      width = maxWidth;
    }

    return { data, width, height, type };
  } catch (err) {
    console.warn('Failed to fetch image for DOCX:', img.url, err);
    return null;
  }
}

export async function exportReportToDocx(report: IncidentReport): Promise<void> {
  const duration = calculateDuration(report.start_datetime, report.resolve_datetime);

  // 1. Executive Summary Table (4 cols)
  const execTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    rows: [
      sectionHeaderRow('Executive Summary', 4),
      new TableRow({
        children: [
          labelCell('Ticket #', 20),
          valueCell(report.ticket_number || '—', { colSpan: 3, widthPct: 80 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Incident Description', 20),
          valueCell(report.incident_description || '—', { colSpan: 3, widthPct: 80 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Key actions', 20),
          valueCell(report.key_actions || '—', { colSpan: 3, widthPct: 80 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('RCA Owner(s)', 20),
          valueCell(report.rca_owners || '—', { widthPct: 30 }),
          labelCell('Severity', 20),
          valueCell(report.severity || '—', { widthPct: 30 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Email', 20),
          valueCell(report.email_subject || '—', { widthPct: 30 }),
          labelCell('Report Delivery Date', 20),
          valueCell(report.report_delivery_date || '—', { widthPct: 30 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Room', 20),
          valueCell(report.room || '—', { widthPct: 30 }),
          labelCell('DOX / NON DOX', 20),
          valueCell(report.dox_type || '—', { widthPct: 30 }),
        ],
      }),
    ],
  });

  // 2. Description Table (4 cols)
  const descTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    rows: [
      sectionHeaderRow('Description', 4),
      new TableRow({
        children: [
          labelCell('Start Date/Time', 20),
          valueCell(report.start_datetime || '—', { widthPct: 30 }),
          labelCell('Resolve Date/Time', 20),
          valueCell(report.resolve_datetime || '—', { widthPct: 30 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Incident Duration', 20),
          valueCell(duration, { colSpan: 3, widthPct: 80 }),
        ],
      }),
    ],
  });

  // 3. Impact Analysis Table (2 cols)
  const impactTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    rows: [
      sectionHeaderRow('Impact Analysis', 2),
      new TableRow({
        children: [
          labelCell('Business Impact', 25),
          valueCell(report.business_impact || '—', { widthPct: 75 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Operational Impact', 25),
          valueCell(report.operational_impact || '—', { widthPct: 75 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Ticket Impacted', 25),
          valueCell(
            report.tickets_impacted.length > 0 ? report.tickets_impacted.join(', ') : '—',
            { widthPct: 75 }
          ),
        ],
      }),
    ],
  });

  // Helper for 2-column dynamic tables with optional screenshots
  async function buildTimelineTable(
    title: string,
    rows: Array<{
      datetime: string;
      pic?: string;
      status?: string;
      description: string;
      isMonospace?: boolean;
      screenshots?: EvidenceImage[];
    }>
  ): Promise<Table> {
    const tableRows: TableRow[] = [sectionHeaderRow(title, 2)];

    if (rows.length === 0) {
      tableRows.push(
        new TableRow({
          children: [
            labelCell('—', 25),
            valueCell('No entries recorded.', { widthPct: 75 }),
          ],
        })
      );
    } else {
      for (const row of rows) {
        const leftChildren: Paragraph[] = [
          new Paragraph({
            children: [
              new TextRun({
                text: row.datetime || '—',
                bold: true,
                font: 'Calibri',
                size: 19,
              }),
            ],
          }),
        ];
        if (row.pic) {
          leftChildren.push(
            new Paragraph({
              spacing: { before: 40 },
              children: [
                new TextRun({
                  text: `PIC: ${row.pic}`,
                  font: 'Calibri',
                  size: 18,
                  color: '334155',
                }),
              ],
            })
          );
        }
        if (row.status) {
          leftChildren.push(
            new Paragraph({
              spacing: { before: 40 },
              children: [
                new TextRun({
                  text: `Status: ${row.status}`,
                  bold: true,
                  font: 'Calibri',
                  size: 18,
                  color:
                    row.status === 'Done'
                      ? '15803D'
                      : row.status === 'In Progress'
                      ? 'B45309'
                      : 'B91C1C',
                }),
              ],
            })
          );
        }

        const rightChildren: Paragraph[] = [...textParagraphs(row.description, row.isMonospace)];

        if (row.screenshots && row.screenshots.length > 0) {
          for (const img of row.screenshots) {
            const loaded = await fetchImageData(img);
            if (loaded) {
              rightChildren.push(
                new Paragraph({
                  spacing: { before: 80, after: 40 },
                  children: [
                    new ImageRun({
                      data: loaded.data,
                      transformation: {
                        width: loaded.width,
                        height: loaded.height,
                      },
                      type: loaded.type,
                    }),
                  ],
                })
              );
            }
          }
        }

        tableRows.push(
          new TableRow({
            children: [
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: LABEL_BG },
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                children: leftChildren,
              }),
              new TableCell({
                width: { size: 75, type: WidthType.PERCENTAGE },
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                children: rightChildren,
              }),
            ],
          })
        );
      }
    }

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: tableRows,
    });
  }

  const symptomsTable = await buildTimelineTable('Symptoms/Finding', report.symptoms_findings);
  const chronologyTable = await buildTimelineTable('Chronology OF Events', report.chronology_events);
  const actionsTable = await buildTimelineTable('Action', report.actions);
  const nextActionsTable = await buildTimelineTable('Next Actions', report.next_actions);

  // Root Cause & Related Incidents
  const rootCauseTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    rows: [
      sectionHeaderRow('Root Cause & Related Incidents', 2),
      new TableRow({
        children: [
          labelCell('Root Cause', 25),
          valueCell(report.root_cause || '—', { widthPct: 75 }),
        ],
      }),
      new TableRow({
        children: [
          labelCell('Related Incidents', 25),
          valueCell(report.related_incidents || '—', { widthPct: 75 }),
        ],
      }),
    ],
  });

  const spacer = () =>
    new Paragraph({
      spacing: { before: 120, after: 60 },
      children: [],
    });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: 'INCIDENT REPORT',
                bold: true,
                font: 'Calibri',
                size: 32, // 16pt
                color: HEADER_BG,
              }),
            ],
          }),
          execTable,
          spacer(),
          descTable,
          spacer(),
          impactTable,
          spacer(),
          symptomsTable,
          spacer(),
          chronologyTable,
          spacer(),
          actionsTable,
          spacer(),
          nextActionsTable,
          spacer(),
          rootCauseTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const sev = getShortSeverity(report.severity || 'P2');
  const ticket = (report.ticket_number || 'NO-TICKET').replace(/[\\/:*?"<>|]/g, '-');
  const desc = (report.incident_description || 'Incident').replace(/[\\/:*?"<>|]/g, '-');
  const filename = `MOM [${sev}] [${ticket}] [${desc}].docx`;
  saveAs(blob, filename);
}
