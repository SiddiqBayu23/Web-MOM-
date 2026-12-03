export type SeverityLevel =
  | 'P1 (Critical)'
  | 'P2 (High)'
  | 'P3 (Medium)'
  | 'P4 (Low)';

export type ReportStatus = 'Draft' | 'In Review' | 'Final';

export type ActionStatus = 'Done' | 'In Progress' | 'Pending';
export type NextActionStatus = 'Done' | 'Open' | 'In Progress';

export interface EvidenceImage {
  id: string;
  url: string;
  name: string;
  storagePath?: string;
}

export interface SymptomFindingRow {
  id: string;
  datetime: string; // DD-MM-YYYY HH:mm
  pic: string;
  description: string;
  isMonospace?: boolean;
  screenshots: EvidenceImage[];
}

export interface ChronologyEventRow {
  id: string;
  datetime: string; // DD-MM-YYYY HH:mm
  pic: string;
  description: string;
  isMonospace?: boolean;
  screenshots: EvidenceImage[];
}

export interface ActionRow {
  id: string;
  datetime: string; // DD-MM-YYYY HH:mm
  pic: string;
  status: ActionStatus;
  description: string;
}

export interface NextActionRow {
  id: string;
  datetime: string; // DD-MM-YYYY HH:mm
  pic: string;
  status: NextActionStatus;
  description: string;
}

export interface IncidentReport {
  id?: string;
  // Executive Summary
  ticket_number: string;
  incident_description: string;
  key_actions: string;
  rca_owners: string;
  severity: SeverityLevel;
  email_subject: string;
  report_delivery_date: string; // YYYY-MM-DD
  room: string;
  dox_type: string;

  // Description
  start_datetime: string; // DD-MM-YYYY HH:mm
  resolve_datetime: string; // DD-MM-YYYY HH:mm

  // Impact Analysis
  business_impact: string;
  operational_impact: string;
  tickets_impacted: string[];

  // Dynamic Tables
  symptoms_findings: SymptomFindingRow[];
  chronology_events: ChronologyEventRow[];
  actions: ActionRow[];
  next_actions: NextActionRow[];

  // Root Cause & Related
  root_cause: string;
  related_incidents: string;

  // Metadata
  status: ReportStatus;
  created_by?: string;
  updated_by?: string;
  created_by_email?: string;
  updated_by_email?: string;
  created_at?: string;
  updated_at?: string;
}

export type FormSection =
  | 'executive'
  | 'description'
  | 'impact'
  | 'symptoms'
  | 'chronology'
  | 'actions'
  | 'next_actions'
  | 'root_cause';

export interface ParsedChatMessage {
  id: string;
  datetime: string;
  pic: string;
  message: string;
  selected: boolean;
  target: 'symptoms' | 'chronology' | 'actions';
}
