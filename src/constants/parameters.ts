export interface MCQOption {
  id: string;
  label: string;
  subLabel: string;
  tooltip?: string;
  options: string[];
  maxSelect: number;
}

export const SCOPE_QUESTIONS: MCQOption[] = [
  {
    id: 'scope_intervene',
    label: '1. Areas of Active Intervention',
    subLabel: 'Select up to three.',
    tooltip: 'Define where the design will physically or conceptually manifest. Where are you actually changing things?',
    options: [
      'Visual / Identity system',
      'Physical / Spatial environment',
      'Behaviour / User interaction',
      'Communication / Narrative',
      'Operational / Structural system'
    ],
    maxSelect: 3
  },
  {
    id: 'scope_disrupt',
    label: '2. Primary Condition Being Disrupted',
    subLabel: 'Select one primary.',
    tooltip: 'What is the "chaos" or negative state you are aiming to transform? This is the problem you are solving.',
    options: [
      'Confusion / Lack of clarity',
      'Irrelevance / Weak positioning',
      'Inefficiency / Dysfunction',
      'Fragmentation / Inconsistency',
      'Low engagement / Disconnection'
    ],
    maxSelect: 1
  },
  {
    id: 'scope_outside',
    label: '3. Explicit Exclusions (Outside Scope)',
    subLabel: 'Select all that apply.',
    tooltip: 'What is NOT your responsibility? Defining boundaries prevents scope creep and keeps focus sharp.',
    options: [
      'Financial restructuring',
      'Policy / Governance change',
      'Technology overhaul',
      'Cultural / Social reform',
      'Long-term operational management'
    ],
    maxSelect: 5
  },
  {
    id: 'scope_stop',
    label: '4. Intervention Becomes Unjustified When:',
    subLabel: 'Select up to two.',
    tooltip: 'Define the "Red Lines" where the design process should stop because it is doing more harm than good.',
    options: [
      'User wellbeing is compromised',
      'Core identity is distorted',
      'Environmental harm increases',
      'Legal / regulatory conflict occurs',
      'It becomes aesthetic without purpose'
    ],
    maxSelect: 2
  },
  {
    id: 'scope_scale',
    label: '5. Scale of Intervention',
    subLabel: 'Select one.',
    tooltip: 'How deep does the change go? From minor polish to fundamental structural changes.',
    options: [
      'Surface-level refinement',
      'System restructuring',
      'Behavioural shift',
      'Experiential redesign',
      'Foundational repositioning'
    ],
    maxSelect: 1
  }
];

export const BOUNDARY_QUESTIONS: MCQOption[] = [
  {
    id: 'boundary_protected',
    label: '1. Must Be Respected Regardless of Outcome',
    subLabel: 'Select up to three.',
    tooltip: 'Identify absolute non-negotiables that must be preserved, even if the creative direction suggests otherwise.',
    options: [
      'Human safety',
      'Cultural integrity',
      'Accessibility',
      'Environmental responsibility',
      'Legal compliance'
    ],
    maxSelect: 3
  },
  {
    id: 'boundary_stakeholders',
    label: '2. Protected Stakeholders',
    subLabel: 'Select all that apply.',
    tooltip: 'Who are the people or entities that must be shielded from negative consequences of this project?',
    options: [
      'Users / Visitors',
      'Employees / Workers',
      'Local community',
      'Environment',
      'Future stakeholders'
    ],
    maxSelect: 5
  },
  {
    id: 'boundary_responsibility',
    label: '3. Mandatory Responsibility (Even If Inconvenient)',
    subLabel: 'Select up to two.',
    tooltip: 'What moral or professional duties must the design uphold and be held accountable for?',
    options: [
      'Transparency',
      'Ethical sourcing / practice',
      'Long-term maintainability',
      'Clear communication',
      'Inclusive access'
    ],
    maxSelect: 2
  },
  {
    id: 'boundary_ethical_red_line',
    label: '4. Ethical Red Line',
    subLabel: 'Select one primary.',
    tooltip: 'What specific ethical failure would represent a total failure of the project mission?',
    options: [
      'Manipulation / deception',
      'Exploitation',
      'Exclusion',
      'Cultural misrepresentation',
      'Unsafe conditions'
    ],
    maxSelect: 1
  },
  {
    id: 'boundary_carried_forward',
    label: '5. Must Be Carried Forward Unchanged',
    subLabel: 'Select up to two.',
    tooltip: 'What existing assets, values, or systems must remain constant and integrated into the new design?',
    options: [
      'Core philosophy',
      'Historic structure / legacy',
      'Cultural symbolism',
      'Functional system',
      'Community relationship'
    ],
    maxSelect: 2
  }
];

export const STAKE_QUESTIONS: MCQOption[] = [
  {
    id: 'stake_risk_holder',
    label: '1. Primary Risk Holder',
    subLabel: 'Select one.',
    tooltip: 'Who is most on the hook if this project fails? Who loses the most?',
    options: [
      'Client / Institution',
      'Users',
      'Community',
      'Employees',
      'Environment'
    ],
    maxSelect: 1
  },
  {
    id: 'stake_cost_type',
    label: '2. Type of Cost at Risk',
    subLabel: 'Select up to two.',
    tooltip: 'What kind of value is being wagered on this project? (e.g. money, trust, time, nature).',
    options: [
      'Financial',
      'Reputational',
      'Social / Cultural',
      'Environmental',
      'Operational'
    ],
    maxSelect: 2
  },
  {
    id: 'stake_short_term',
    label: '3. Short-Term Impact Falls On:',
    subLabel: 'Select one.',
    tooltip: 'Who feels the immediate effects of the change (positive or negative)?',
    options: [
      'Client',
      'Users',
      'Employees',
      'Community',
      'Environment'
    ],
    maxSelect: 1
  },
  {
    id: 'stake_long_term',
    label: '4. Long-Term Impact Falls On:',
    subLabel: 'Select one.',
    tooltip: 'Who will live with the legacy of this design for years to come?',
    options: [
      'Client',
      'Users',
      'Community',
      'Future stakeholders',
      'Environment'
    ],
    maxSelect: 1
  },
  {
    id: 'stake_vulnerable',
    label: '5. Most Vulnerable Element',
    subLabel: 'Select one.',
    tooltip: 'Which part of the project is most sensitive to change or failure? What needs most protection?',
    options: [
      'Human safety',
      'Brand credibility',
      'Physical infrastructure',
      'Ecological system',
      'Cultural memory'
    ],
    maxSelect: 1
  }
];

