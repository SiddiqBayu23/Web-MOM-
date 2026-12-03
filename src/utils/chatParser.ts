import { IncidentReport, ParsedChatMessage } from '../types/incident';
import { getNowFormatted } from './dateUtils';

function normalizeDateToDDMMYYYYHHmm(rawDate?: string, rawTime?: string): string {
  const nowParts = getNowFormatted().split(' ');
  const defaultDate = nowParts[0];

  let datePart = defaultDate;
  if (rawDate) {
    const clean = rawDate.replace(/\//g, '-').trim();
    const ymd = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const dmy = clean.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
    if (ymd) {
      datePart = `${ymd[3].padStart(2, '0')}-${ymd[2].padStart(2, '0')}-${ymd[1]}`;
    } else if (dmy) {
      const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
      datePart = `${dmy[1].padStart(2, '0')}-${dmy[2].padStart(2, '0')}-${year}`;
    }
  }

  let timePart = nowParts[1];
  if (rawTime) {
    const t = rawTime.trim().match(/^(\d{1,2})[:.](\d{2})/);
    if (t) {
      timePart = `${t[1].padStart(2, '0')}:${t[2]}`;
    }
  }

  return `${datePart} ${timePart}`;
}

function classifyMessage(msg: string): 'symptoms' | 'chronology' | 'actions' {
  const lower = msg.toLowerCase();
  if (
    /\b(restart|restarted|scale|scaled|rollback|cleared|executed|applied|tuned|increased|enabled|disabled|done|mitigated)\b/.test(
      lower
    )
  ) {
    return 'actions';
  }
  if (
    /\b(error|exception|alert|grafana|kibana|cls|timeout|504|502|500|drop|dropped|spike|latency|high cpu|oom|saturated|failed)\b/.test(
      lower
    )
  ) {
    return 'symptoms';
  }
  return 'chronology';
}

/**
 * Parses raw WhatsApp or MS Teams chat logs into structured messages.
 */
export function parseBridgeChat(rawText: string): ParsedChatMessage[] {
  const lines = rawText.split(/\r?\n/);
  const results: ParsedChatMessage[] = [];

  // Pattern 1: WhatsApp [DD/MM/YYYY, HH:mm(:ss)] Sender: Message
  const waBracketRegex =
    /^\[(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}),?\s+(\d{1,2}[:.]\d{2})(?:[:.]\d{2})?(?:\s*[AP]M)?\]\s*([^:]+):\s*(.*)$/i;

  // Pattern 2: WhatsApp DD/MM/YYYY, HH:mm - Sender: Message
  const waDashRegex =
    /^(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}),?\s+(\d{1,2}[:.]\d{2})(?:\s*[AP]M)?\s*[-–]\s*([^:]+):\s*(.*)$/i;

  // Pattern 3: MS Teams [HH:mm] Sender: Message OR [YYYY-MM-DD HH:mm] Sender: Message
  const teamsBracketRegex =
    /^\[(?:(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\s+)?(\d{1,2}[:.]\d{2})(?:\s*[AP]M)?\]\s*([^:]+):\s*(.*)$/i;

  let current: ParsedChatMessage | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let matched = false;
    let datetime = '';
    let pic = '';
    let message = '';

    const m1 = line.match(waBracketRegex);
    const m2 = !m1 ? line.match(waDashRegex) : null;
    const m3 = !m1 && !m2 ? line.match(teamsBracketRegex) : null;

    if (m1) {
      matched = true;
      datetime = normalizeDateToDDMMYYYYHHmm(m1[1], m1[2]);
      pic = m1[3].trim();
      message = m1[4].trim();
    } else if (m2) {
      matched = true;
      datetime = normalizeDateToDDMMYYYYHHmm(m2[1], m2[2]);
      pic = m2[3].trim();
      message = m2[4].trim();
    } else if (m3) {
      matched = true;
      datetime = normalizeDateToDDMMYYYYHHmm(m3[1], m3[2]);
      pic = m3[3].trim();
      message = m3[4].trim();
    }

    if (matched) {
      if (current) {
        results.push(current);
      }
      current = {
        id: crypto.randomUUID(),
        datetime,
        pic,
        message,
        selected: true,
        target: classifyMessage(message),
      };
    } else if (current) {
      current.message = `${current.message}\n${line}`;
    } else {
      // Unformatted single line
      current = {
        id: crypto.randomUUID(),
        datetime: getNowFormatted(),
        pic: 'Bridge Team',
        message: line,
        selected: true,
        target: classifyMessage(line),
      };
    }
  }

  if (current) {
    results.push(current);
  }

  return results;
}

export interface AISummaryResult {
  root_cause: string;
  key_actions: string;
  business_impact: string;
  operational_impact: string;
}

/**
 * Calls Gemini API to summarize chronology & symptoms into Root Cause, Key Actions, and Impacts.
 */
export async function generateAISummaryWithGemini(
  report: IncidentReport,
  apiKey: string
): Promise<AISummaryResult> {
  const context = {
    ticket: report.ticket_number,
    description: report.incident_description,
    severity: report.severity,
    symptoms: report.symptoms_findings.map((s) => `[${s.datetime}] ${s.pic}: ${s.description}`),
    chronology: report.chronology_events.map((c) => `[${c.datetime}] ${c.pic}: ${c.description}`),
    actions: report.actions.map((a) => `[${a.datetime}] ${a.pic} (${a.status}): ${a.description}`),
  };

  const prompt = `You are an IT Operations Incident Commander. Based on the following incident data, generate a concise, professional JSON response with exact keys: "root_cause", "key_actions", "business_impact", "operational_impact".
Use numbered lists for key_actions and business_impact, and bullet points for operational_impact. Return ONLY valid JSON.

Incident Data:
${JSON.stringify(context, null, 2)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini API');
  }

  return JSON.parse(text) as AISummaryResult;
}
