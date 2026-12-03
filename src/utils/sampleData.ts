import { IncidentReport } from '../types/incident';
import { getNowFormatted, getTodayISO } from './dateUtils';

export function createEmptyReport(): IncidentReport {
  return {
    ticket_number: '',
    incident_description: '',
    key_actions: '',
    rca_owners: '',
    severity: 'P2 (High)',
    email_subject: '',
    report_delivery_date: getTodayISO(),
    room: '',
    dox_type: 'MSIT',
    start_datetime: getNowFormatted(),
    resolve_datetime: '',
    business_impact: '',
    operational_impact: '',
    tickets_impacted: [],
    symptoms_findings: [],
    chronology_events: [],
    actions: [],
    next_actions: [],
    root_cause: '',
    related_incidents: '—',
    status: 'Draft',
  };
}

export const SAMPLE_INCIDENT_REPORT: IncidentReport = {
  ticket_number: 'INCM-20261105-00021288',
  incident_description: 'Decreasing SR Axisnet',
  key_actions:
    '1. Restarted stuck pod on axisnet-payment-service in EKS cluster.\n2. Cleared Redis connection pool saturation and increased max connections from 500 to 1500.\n3. Verified SR Axisnet traffic & success rate returned to normal baseline (>99.2%).',
  rca_owners: 'Amdocs Cloud team',
  severity: 'P1 (Critical)',
  email_subject: '[P1] INCM-20261105-00021288 Decreasing SR Axisnet',
  report_delivery_date: '2026-11-05',
  room: 'HC2',
  dox_type: 'MSIT',
  start_datetime: '05-11-2026 14:15',
  resolve_datetime: '05-11-2026 15:40',
  business_impact:
    '1. Axisnet mobile app users experienced failed package purchases and top-up transactions.\n2. Estimated ~12,400 failed transactions during the 85-minute degradation window.',
  operational_impact:
    '- Success Rate (SR) Axisnet dropped from 99.4% to 61.8%.\n- API Gateway 504 Gateway Timeout spike on /v2/axisnet/purchase.',
  tickets_impacted: ['INCM-20261105-00021288', 'INCM-20261105-00021291'],
  symptoms_findings: [
    {
      id: 'sym-1',
      datetime: '05-11-2026 14:18',
      pic: 'Pak Daus (BSS team)',
      description:
        'Grafana alert triggered: Axisnet Purchase SR dropped below 70%. Observed high latency (>15s) on downstream BSS charging API.',
      isMonospace: false,
      screenshots: [],
    },
    {
      id: 'sym-2',
      datetime: '05-11-2026 14:25',
      pic: 'Rizky (Cloud Ops)',
      description:
        'ERROR [axisnet-payment-svc] RedisConnectionException: Unable to acquire connection from pool (max=500, active=500, waiting=342)',
      isMonospace: true,
      screenshots: [],
    },
  ],
  chronology_events: [
    {
      id: 'chr-1',
      datetime: '05-11-2026 14:15',
      pic: 'NOC Monitoring',
      description:
        'Incident started. Automated alert detected sharp drop in Axisnet Success Rate from 99.4% to 61.8%.',
      isMonospace: false,
      screenshots: [],
    },
    {
      id: 'chr-2',
      datetime: '05-11-2026 14:22',
      pic: 'Incident Commander',
      description:
        'War room bridge opened in Room HC2. Paged Amdocs Cloud team and BSS team.',
      isMonospace: false,
      screenshots: [],
    },
    {
      id: 'chr-3',
      datetime: '05-11-2026 14:45',
      pic: 'Rizky (Cloud Ops)',
      description:
        'Identified Redis connection pool exhaustion on axisnet-payment-service. Initiated rolling restart and pool size tuning.',
      isMonospace: false,
      screenshots: [],
    },
    {
      id: 'chr-4',
      datetime: '05-11-2026 15:40',
      pic: 'Pak Daus (BSS team)',
      description:
        'SR Axisnet stabilized at 99.3% for 15 consecutive minutes. Incident declared resolved.',
      isMonospace: false,
      screenshots: [],
    },
  ],
  actions: [
    {
      id: 'act-1',
      datetime: '05-11-2026 14:50',
      pic: 'Rizky (Cloud Ops)',
      status: 'Done',
      description:
        'Executed rolling restart of axisnet-payment-service pods and scaled replicas from 6 to 12.',
    },
    {
      id: 'act-2',
      datetime: '05-11-2026 15:05',
      pic: 'Amdocs Cloud team',
      status: 'Done',
      description:
        'Increased Redis connection pool maxActive from 500 to 1500 and enabled idle connection eviction.',
    },
  ],
  next_actions: [
    {
      id: 'nact-1',
      datetime: '06-11-2026 10:00',
      pic: 'Amdocs Cloud team',
      status: 'Open',
      description:
        'PBI-2026-8841: Implement circuit breaker & auto-scaling trigger based on Redis pool utilization > 75%.',
    },
  ],
  root_cause:
    'Sudden promo traffic spike caused Redis connection pool exhaustion (max=500) in axisnet-payment-service, leading to thread blocking and 504 timeouts on Axisnet purchase endpoints.',
  related_incidents: '—',
  status: 'In Review',
};
