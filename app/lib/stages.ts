export const SALES_STAGES = [
  'Prospecting',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Closed Won',
  'Closed Lost'
] as const;

export type SalesStage = (typeof SALES_STAGES)[number];

export const PRIORITIES = ['High', 'Medium', 'Low'] as const;

export type Priority = (typeof PRIORITIES)[number];

export interface SalesTask {
  id: string;
  title: string;
  client: string;
  stage: SalesStage;
  owner: string;
  value: number;
  priority: Priority;
  dueDate: string;
  notes?: string;
  createdAt: string;
  lastContact: string;
}

export interface SalesPlaybook {
  stage: SalesStage;
  objective: string;
  checklist: string[];
  resources: string[];
}

export const DEFAULT_PLAYBOOKS: SalesPlaybook[] = [
  {
    stage: 'Prospecting',
    objective: 'Identify pain points and confirm fit.',
    checklist: [
      'Research account and recent news',
      'Send personalized outreach',
      'Secure intro discovery call'
    ],
    resources: ['Discovery Call Script', 'Ideal Customer Profile']
  },
  {
    stage: 'Qualified',
    objective: 'Confirm buying committee and budget.',
    checklist: ['Map stakeholders', 'Validate budget and timing', 'Record key blockers'],
    resources: ['Qualification Checklist', 'Stakeholder Mapping Template']
  },
  {
    stage: 'Proposal',
    objective: 'Deliver tailored value with quantified ROI.',
    checklist: ['Draft proposal and pricing', 'Share case studies', 'Align on implementation timeline'],
    resources: ['Proposal Template', 'ROI Calculator']
  },
  {
    stage: 'Negotiation',
    objective: 'Remove procurement risk and finalize agreement.',
    checklist: ['Identify non-negotiables', 'Secure internal approvals', 'Plan onboarding runbook'],
    resources: ['Negotiation Battlecards', 'Legal FAQ']
  },
  {
    stage: 'Closed Won',
    objective: 'Celebrate and kickoff implementation.',
    checklist: ['Warm handoff to CS', 'Schedule kickoff', 'Document expansion opportunities'],
    resources: ['Onboarding Checklist', 'Customer Story Template']
  },
  {
    stage: 'Closed Lost',
    objective: 'Capture lessons and re-engage later.',
    checklist: ['Log closed-lost reason', 'Share learnings with marketing', 'Schedule re-engagement reminder'],
    resources: ['Closed Lost Survey', 'Re-engagement Copy Bank']
  }
];
