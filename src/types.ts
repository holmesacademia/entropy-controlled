export enum AppStep {
  BRIEF,            // Stage 1
  DECODE,           // Stage 2
  PURPOSE,          // Stage 3
  PARAMETERS,       // Stage 4
  PRINCIPLES,       // Stage 5
  VISUAL_SYSTEM,    // Stage 6
  SUMMARY,          // Stage 7
}

export interface SaidBrief {
  explicitAsks: string;
  deliverables: string;
  emphasisedWords: string;
  constraints: string;
}

export interface UnsaidBrief {
  clientEmphases: string;
  problemVsOpportunity: string;
  avoidedTopics: string;
  impliedFears: string;
}

export interface DecodedBrief {
  keyInsights: string;
  strategicImperatives: string;
  summary: string;
  summarySynthesis: string;
}

export interface PurposeIntent {
  intervention_necessary: string;
  disrupt_condition: string;
  misalignment: string;
  responsibility: string;
  unresolved_problems: string;
}

export interface PurposeContext {
  exist_within: string;
  tension_necessity: string;
  affected_parties: string;
  chosen_action: string;
  unresolved_if_absent: string;
}

export interface PurposeValidation {
  whyNecessary: string;
  whyNow: string;
  whyAligned: string;
}

export interface Purpose {
  intent: PurposeIntent;
  context: PurposeContext;
  statement: string;
  validation: PurposeValidation;
}

export interface ScopeStakeBoundaries {
  // Scope
  scope_intervene: string;
  scope_disrupt: string;
  scope_outside: string;
  scope_stop: string;
  scope_scale: string;
  // Boundary
  boundary_protected: string;
  boundary_stakeholders: string;
  boundary_responsibility: string;
  boundary_ethical_red_line: string;
  boundary_carried_forward: string;
  // Stake
  stake_risk_holder: string;
  stake_cost_type: string;
  stake_short_term: string;
  stake_long_term: string;
  stake_vulnerable: string;
}

export interface VisualConstraints {
  dominance: string;
  hierarchy: string;
  materiality: string;
  color: string;
  relationship: string;
}

export interface Principle {
  name: string;
  definition?: string;
  systemLogic?: string;
  mandates: string[];
}

export interface PrincipleData {
  category: string;
  principles: Principle[];
}

export interface SelectedPrinciple {
  id: string;
  category: string;
  name: string;
  mandates: string[]; // Possible mandates from DB
  selectedDriver: string; // The specific driver selected
  whatToDo: string;
  whatToAvoid: string;
  reason?: string;
}

export interface SuggestedDriver {
  name: string;
  whatToDo: string;
  whatToAvoid: string;
}

export interface SuggestedPrinciple {
  name: string;
  reason: string;
  rejectionReason?: string;
  suggestedDrivers?: SuggestedDriver[];
}

export interface SavedProject {
  id: string;
  name: string;
  type: string;
  date: string;
  updatedAt: string;
  data: ProjectData;
  aiData?: ProjectData;
  aiSuggestedPrinciples?: SuggestedPrinciple[];
}

export interface FinalInsights {
  keyInsights: string;
  scopeAlignment: string;
  boundaryRespect: string;
  stakeholderImpact: string;
  narrativeStatement: string;
  principleReasons: { name: string; reason: string }[];
  postStrategicInsights?: string;
}

export interface ProjectData {
  projectName: string;
  projectType: 'branding' | 'spatial';
  rawBrief: string;
  saidBrief: SaidBrief;
  unsaidBrief: UnsaidBrief;
  decodedBrief: DecodedBrief;
  purpose: Purpose;
  scopeStakeBoundaries: ScopeStakeBoundaries;
  visualConstraints: VisualConstraints;
  visualSummary: string;
  extraNotes: string;
  principlesData: SelectedPrinciple[];
  selectedDrivers: string[];
  mandateMeanings?: { [key: string]: string };
  finalInsights?: FinalInsights;
  entropyMetrics?: {
    intentClarity?: number;
    briefDivergence?: number;
    constraintRigidity?: number;
    riskExposure?: number;
    stakeholderAlignment?: number;
    systemComplexity?: number;
    overallEntropy?: number;
    diagnosticReasoning?: string;
    strategicRecommendation?: string;
    divergenceWarning?: string;
    parameterReasonings?: {
      intentClarity?: string;
      stakeholderAlignment?: string;
      constraintRigidity?: string;
      systemComplexity?: string;
      riskExposure?: string;
    };
  };
}
