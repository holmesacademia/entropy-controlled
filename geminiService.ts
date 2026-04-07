
import { GoogleGenAI, Type, GenerateContentResponse, ThinkingLevel, FunctionDeclaration } from "@google/genai";
import { SelectedPrinciple, ProjectData } from "./src/types";
import { BRANDING_PROJECT_DEFINITION, SPATIAL_PROJECT_DEFINITION, LOKUS_SYSTEM_INSTRUCTION } from "./constants";

// Resolve API key - Vite statically injects these at build time
function getApiKey(): string {
  return (
    (import.meta as any).env?.EntropyAI ||
    (process as any).env?.EntropyAI ||
    ''
  );
}

function getAI() {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Please connect your AI Studio account or add EntropyAI to your .env file.");
  }
  return new GoogleGenAI({ apiKey });
}

// --- STABLE GEMINI MODELS ---
const DEFAULT_MODEL = 'gemini-3-flash-preview';
const COMPLEX_MODEL = 'gemini-3-flash-preview'; // Downgraded from pro to flash to avoid 429 Resource Exhausted errors on free tier

function parseAIResponse(response: GenerateContentResponse) {
  const text = response.text;
  if (text) {
    try {
      // Try to find the JSON object within the text
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1) {
        const jsonStr = text.substring(firstBrace, lastBrace + 1);
        return JSON.parse(jsonStr);
      }

      const cleanedText = text.replace(/^```json\s*|```$/g, '').trim();
      return JSON.parse(cleanedText);
    } catch (e) {
      console.error("Failed to parse AI JSON response:", text);

      // Check if it looks like truncated JSON
      if (text.length > 1000 && !text.trim().endsWith('}')) {
        throw new Error("The AI response was too long and got cut off. Please try a shorter brief or try again.");
      }

      throw new Error("The AI returned a response that could not be understood. Please try again.");
    }
  }
  throw new Error("The AI returned an empty response. This could be due to content safety filters or an internal error.");
}

export async function extractBriefData(rawBrief: string) {
  const ai = getAI();
  const prompt = "Act as a Lead Design Strategist. Analyze this RAW PROJECT BRIEF and questionnaire responses not as a document to summarize, but as raw evidence of a conceptual condition. " +
    "Your task: " +
    "1. Detect design-relevant patterns, tensions, contradictions, fears, and ambitions. " +
    "2. Interpret these signals solely through a design lens (experience, identity, behavior, perception, environment). Ignore business, marketing, or operational language. " +
    "3. Synthesize these into the structured data below. " +
    "\n[DEBUG LOG: Initializing Brief Deconstruction for: " + (rawBrief.substring(0, 50)) + "...]\n" +
    "RAW BRIEF: " +
    rawBrief + " " +
    "You must populate the following data structure completely, interpreting the brief as evidence for design direction: " +
    "1. SAID BRIEF (Explicit Evidence): " +
    "- explicitAsks: What is explicitly asked to be done? " +
    "- deliverables: What deliverables or outcomes are named or expected? " +
    "- emphasisedWords: What words are repeated or emphasised? " +
    "- constraints: What constraints are clearly stated (time, cost, location, etc.)? " +
    "2. UNSAID BRIEF (Implicit Evidence): " +
    "- clientEmphases: What aspects is the client emphasising on? " +
    "- problemVsOpportunity: What is framed as a “problem” versus an “opportunity”? " +
    "- avoidedTopics: What is avoided, softened, or vaguely described? " +
    "- impliedFears: What past failures or fears are implied, if any? " +
    "3. DECODED BRIEF (Conceptual Synthesis): " +
    "- keyInsights: Critical design-relevant takeaways and hidden patterns (tensions, contradictions). " +
    "- strategicImperatives: Must-do design actions to succeed. " +
    "- summary: A concise executive summary of the project's conceptual condition. " +
    "- summarySynthesis: A synthesis of the key insights and strategic imperatives from the decoded brief. " +
    "5. PURPOSE INTENT (Design Intent): " +
    "- intervention_necessary: Why is design intervention necessary? (Short, suggestive phrase) " +
    "- disrupt_condition: What condition is being disrupted? (Short, suggestive phrase) " +
    "- misalignment: What counts as design misalignment? (Short, suggestive phrase) " +
    "- responsibility: What is this design intent responsible for? (Short, suggestive phrase) " +
    "- unresolved_problems: What remains unresolved? (Short, suggestive phrase) " +
    "6. PURPOSE CONTEXT (Conceptual Environment): " +
    "- exist_within: What conceptual environment does this exist within? (Short, suggestive phrase) " +
    "- tension_necessity: What tension makes this design necessary? (Short, suggestive phrase) " +
    "- affected_parties: Who is affected by the experience? (Short, suggestive phrase) " +
    "- chosen_action: What is the chosen design action? (Short, suggestive phrase) " +
    "- unresolved_if_absent: What remains unresolved if absent? (Short, suggestive phrase) " +
    "7. PURPOSE VALIDATION (Core Design Reasoning): " +
    "- whyNecessary: Why is this design necessary? (Short, suggestive phrase) " +
    "- whyNow: Why now? (Short, suggestive phrase) " +
    "- whyAligned: Why aligned? (Short, suggestive phrase) " +
    "8. SCOPE: " +
    "- scope_intervene: Areas of intervention? (Short, suggestive phrase) " +
    "- scope_disrupt: Primary condition disrupted? (Short, suggestive phrase) " +
    "- scope_outside: Explicit exclusions? (Short, suggestive phrase) " +
    "- scope_stop: When to stop? (Short, suggestive phrase) " +
    "- scope_scale: Scale of intervention? (Short, suggestive phrase) " +
    "9. BOUNDARY: " +
    "- boundary_protected: What must be protected? (Short, suggestive phrase) " +
    "- boundary_stakeholders: Protected stakeholders? (Short, suggestive phrase) " +
    "- boundary_responsibility: Mandatory responsibility? (Short, suggestive phrase) " +
    "- boundary_ethical_red_line: Ethical red line? (Short, suggestive phrase) " +
    "- boundary_carried_forward: Carried forward unchanged? (Short, suggestive phrase) " +
    "10. STAKE: " +
    "- stake_risk_holder: Primary risk holder? (Short, suggestive phrase) " +
    "- stake_cost_type: Type of cost at risk? (Short, suggestive phrase) " +
    "- stake_short_term: Short-term impact on? (Short, suggestive phrase) " +
    "- stake_long_term: Long-term impact on? (Short, suggestive phrase) " +
    "- stake_vulnerable: Most vulnerable element? (Short, suggestive phrase) " +
    "11. VISUAL CONSTRAINTS: " +
    "- dominance: Dominant element? (Short, suggestive phrase) " +
    "- hierarchy: Intact hierarchy? (Short, suggestive phrase) " +
    "- materiality: Inseparable material behavior? (Short, suggestive phrase) " +
    "- color: Perceived color/tone? (Short, suggestive phrase) " +
    "- relationship: Dominant relationship? (Short, suggestive phrase) " +
    "12. ENTROPY INDEX DIAGNOSTIC (DESIGN PERSPECTIVE):\n" +
    "Quantify the 'coherence' and 'direction-readiness' of the project (0-100). Do NOT evaluate execution; evaluate the conditions for Design Thinking. Use 4 parameters:\n\n" +
    "1. Clarity of Intent: Recognizable condition design must respond to. Is there a definable design intention beyond surface outputs? If unclear, decisions rely on taste.\n" +
    "2. Brief Divergence: Distance between explicit asks (Said) and implicit desires/fears (Unsaid). High divergence = unresolved tensions and potential rejection.\n" +
    "3. Constraint Rigidity: Evaluation of the possibility space. Too loose = chaos/excess possibility; Too rigid = execution-only (no interpretation possible). Balanced = productive tension.\n" +
    "4. Risk Exposure: Level of consequence/accountability. Does failure affect vulnerable stakeholders or have cultural impact? Higher exposure requires tighter alignment.\n\n" +
    "5. Overall Entropy: Aggregate reading of conceptual readiness. If > 80, Design should not begin. If 40-70, requires alignment.\n\n" +
    "Assignment for JSON output:\n" +
    "- diagnosticReasoning: EXACTLY 5 lines (1 per parameter + overall). Format: '* **Parameter Name**: [Score]. *Reasoning:* [Analyze based on DESIGN PERSPECTIVE definitions above]'.\n" +
    "- strategicRecommendation: A single concise paragraph determining if the system proceeds to principles or returns to alignment.\n\n" +
    "Analysis logic for Parameters:\n" +
    "- Intent Clarity: Definable intention vs reactive/surface outputs.\n" +
    "- Brief Divergence: Implicit vs Explicit consistency.\n" +
    "- Constraint Rigidity: Direction without prescribing form vs predetermined form.\n" +
    "- Risk Exposure: Consequence/Accountability of decisions.";

  console.log("[DEBUG LOG: Calling Gemini extractBriefData with input length:", rawBrief.length);

  const response = await ai.models.generateContent({
    model: COMPLEX_MODEL,
    contents: prompt,
    config: {
      systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} You are the 'Lead Strategic Designer'. Your task is to quantify project chaos using the Entropy Index from a Conceptual Development perspective. Strictly follow the JSON schema and the bullet-point formatting for reasoning.`,
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          saidBrief: {
            type: Type.OBJECT,
            properties: {
              explicitAsks: { type: Type.STRING },
              deliverables: { type: Type.STRING },
              emphasisedWords: { type: Type.STRING },
              constraints: { type: Type.STRING }
            },
            required: ["explicitAsks", "deliverables", "emphasisedWords", "constraints"]
          },
          unsaidBrief: {
            type: Type.OBJECT,
            properties: {
              clientEmphases: { type: Type.STRING },
              problemVsOpportunity: { type: Type.STRING },
              avoidedTopics: { type: Type.STRING },
              impliedFears: { type: Type.STRING }
            },
            required: ["clientEmphases", "problemVsOpportunity", "avoidedTopics", "impliedFears"]
          },
          decodedBrief: {
            type: Type.OBJECT,
            properties: {
              keyInsights: { type: Type.STRING },
              strategicImperatives: { type: Type.STRING },
              summary: { type: Type.STRING },
              summarySynthesis: { type: Type.STRING }
            },
            required: ["keyInsights", "strategicImperatives", "summary"]
          },
          purpose: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.OBJECT,
                properties: {
                  intervention_necessary: { type: Type.STRING },
                  disrupt_condition: { type: Type.STRING },
                  misalignment: { type: Type.STRING },
                  responsibility: { type: Type.STRING },
                  unresolved_problems: { type: Type.STRING }
                },
                required: ["intervention_necessary", "disrupt_condition", "misalignment", "responsibility", "unresolved_problems"]
              },
              context: {
                type: Type.OBJECT,
                properties: {
                  exist_within: { type: Type.STRING },
                  tension_necessity: { type: Type.STRING },
                  affected_parties: { type: Type.STRING },
                  chosen_action: { type: Type.STRING },
                  unresolved_if_absent: { type: Type.STRING }
                },
                required: ["exist_within", "tension_necessity", "affected_parties", "chosen_action", "unresolved_if_absent"]
              },
              validation: {
                type: Type.OBJECT,
                properties: {
                  whyNecessary: { type: Type.STRING },
                  whyNow: { type: Type.STRING },
                  whyAligned: { type: Type.STRING }
                },
                required: ["whyNecessary", "whyNow", "whyAligned"]
              },
              statement: { type: Type.STRING, description: "A draft purpose statement based on the analysis." }
            },
            required: ["intent", "context", "validation", "statement"]
          },
          scopeStakeBoundaries: {
            type: Type.OBJECT,
            properties: {
              scope_intervene: { type: Type.STRING },
              scope_disrupt: { type: Type.STRING },
              scope_outside: { type: Type.STRING },
              scope_stop: { type: Type.STRING },
              scope_scale: { type: Type.STRING },
              boundary_protected: { type: Type.STRING },
              boundary_stakeholders: { type: Type.STRING },
              boundary_responsibility: { type: Type.STRING },
              boundary_ethical_red_line: { type: Type.STRING },
              boundary_carried_forward: { type: Type.STRING },
              stake_risk_holder: { type: Type.STRING },
              stake_cost_type: { type: Type.STRING },
              stake_short_term: { type: Type.STRING },
              stake_long_term: { type: Type.STRING },
              stake_vulnerable: { type: Type.STRING },
            },
            required: [
              "scope_intervene", "scope_disrupt", "scope_outside", "scope_stop", "scope_scale",
              "boundary_protected", "boundary_stakeholders", "boundary_responsibility", "boundary_ethical_red_line", "boundary_carried_forward",
              "stake_risk_holder", "stake_cost_type", "stake_short_term", "stake_long_term", "stake_vulnerable"
            ],
          },
          visualConstraints: {
            type: Type.OBJECT,
            properties: {
              dominance: { type: Type.STRING },
              hierarchy: { type: Type.STRING },
              materiality: { type: Type.STRING },
              color: { type: Type.STRING },
              relationship: { type: Type.STRING }
            },
            required: ["dominance", "hierarchy", "materiality", "color", "relationship"]
          },
          entropyMetrics: {
            type: Type.OBJECT,
            properties: {
              intentClarity: { type: Type.NUMBER },
              briefDivergence: { type: Type.NUMBER },
              constraintRigidity: { type: Type.NUMBER },
              riskExposure: { type: Type.NUMBER },
              overallEntropy: { type: Type.NUMBER },
              diagnosticReasoning: { type: Type.STRING },
              strategicRecommendation: { type: Type.STRING },
              divergenceWarning: { type: Type.STRING }
            },
            required: ["intentClarity", "briefDivergence", "constraintRigidity", "riskExposure", "overallEntropy", "diagnosticReasoning", "strategicRecommendation", "divergenceWarning"]
          }
        },
        required: ["saidBrief", "unsaidBrief", "decodedBrief", "purpose", "scopeStakeBoundaries", "visualConstraints", "entropyMetrics"]
      }
    }
  });

  const result = parseAIResponse(response);
  console.log("[DEBUG LOG: extractBriefData result:", result);
  return result;
}

export async function generatePurpose(projectData: ProjectData) {
  const ai = getAI();
  const { intent, context, validation } = projectData.purpose;
  const projectTypeDefinition = projectData.projectType === 'branding' ? BRANDING_PROJECT_DEFINITION : SPATIAL_PROJECT_DEFINITION;

  const prompt = "Synthesize a powerful, intent-driven Purpose Statement that will guide the design direction. " +
    "CRITICAL INSTRUCTION: This statement must NOT be a summary of the brief. It must be a design-intent statement that expresses the guiding direction derived from the project's identified tensions and the selected guiding principles. It should quietly indicate a direction without prescribing specific design solutions. \n" +
    `${projectTypeDefinition}\n` +
    "Template: \"The project exists to address [intent] as it operates within [context].\" " +
    "Your output MUST be exactly one sentence following that template. The language MUST be extremely simple, easy to understand, and free of complex jargon, while keeping the same core meaning and keywords. Make it accessible to a layperson without losing the strategic depth. " +
    "CONTEXTUAL BACKGROUND: " +
    "- Project Type: " + projectData.projectType + " " +
    "- Raw Brief (Evidence): " + projectData.rawBrief + " " +
    "- Conceptual Condition (Patterns/Tensions): " + projectData.decodedBrief.keyInsights + " " +
    "INTENT (Why we are acting): " +
    "- Why is design intervention necessary? " + intent.intervention_necessary + " " +
    "- What condition is being disrupted? " + intent.disrupt_condition + " " +
    "- What would count as design misalignment? " + intent.misalignment + " " +
    "CONTEXT (The system we are acting within): " +
    "- What conceptual environment does this exist within? " + context.exist_within + " " +
    "- What tension makes this design necessary now? " + context.tension_necessity + " " +
    "- Who is affected by the experience? " + context.affected_parties + " " +
    "Return a JSON object: { \"purposeStatement\": \"...\" }";

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: prompt,
    config: {
      systemInstruction: LOKUS_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          purposeStatement: { type: Type.STRING }
        },
        required: ["purposeStatement"]
      }
    }
  });

  return parseAIResponse(response);
}

export async function suggestPrinciples(projectData: ProjectData, allPrinciplesData: any[], retries = 3, backoff = 2000): Promise<any> {
  try {
    const ai = getAI();
    const prompt = "Analyze the following Project Data and select a MINIMUM OF 5 Principles (Guiding and Organizing) from the database that best solve this project. " +
      "CRITICAL: Select principles that best solve the project conditions derived from Purpose, Scope, Boundary and Stake. " +
      "IMPORTANT: You must interpret the following parameters LITERALLY to determine relevance: " +
      "- Scope (Intervention Area): " + projectData.scopeStakeBoundaries.scope_intervene + " " +
      "- Scope (Disruption Area): " + projectData.scopeStakeBoundaries.scope_disrupt + " " +
      "- Stake (Risk Holder): " + projectData.scopeStakeBoundaries.stake_risk_holder + " " +
      "- Stake (Vulnerable Element): " + projectData.scopeStakeBoundaries.stake_vulnerable + " " +
      "- Boundary (Protected): " + projectData.scopeStakeBoundaries.boundary_protected + " " +
      "- Visual Constraint (Dominance): " + projectData.visualConstraints.dominance + " " +
      "- Visual Constraint (Hierarchy): " + projectData.visualConstraints.hierarchy + " " +
      "- Visual Constraint (Materiality): " + projectData.visualConstraints.materiality + " " +
      "- Visual Constraint (Color): " + projectData.visualConstraints.color + " " +
      "- Visual Constraint (Relationship): " + projectData.visualConstraints.relationship + " " +
      "PROJECT STRATEGY: " +
      "- Purpose Statement: " + projectData.purpose.statement + " " +
      "- Decoded Brief: " + JSON.stringify(projectData.decodedBrief) + " " +
      "Available Principles logic and mandates: " +
      allPrinciplesData.map((cat: any) => "- Category: " + cat.category + "\n  Principles: " + cat.principles.map((p: any) => "Name: " + p.name + "\nSystem Logic: " + (p.systemLogic || 'N/A') + "\nDrivers: " + p.mandates.join(', ')).join('\n')).join('\n') +
      "Return JSON: { \"suggestedPrinciples\": [...] } " +
      "For each principle, provide: \n" +
      "1. name (from database)\n" +
      "2. reason (strategic justification for selection)\n" +
      "3. rejectionReason (brief note on why similar but less relevant principles were rejected)\n" +
      "4. suggestedDrivers: 2-3 specific mandates from its list. For each driver, provide 'name', 'whatToDo' (what to include/enhance), and 'whatToAvoid' (what to exclude/prevent).";

    const response = await ai.models.generateContent({
      model: COMPLEX_MODEL,
      contents: prompt,
      config: {
        systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} Analyze the project brief and select the absolute best 2-3 design principles. Justify elimination. Ensure mandates avoid trend-based aesthetic drift and prescribe systemic constraint conditions.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedPrinciples: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  rejectionReason: { type: Type.STRING },
                  suggestedDrivers: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        whatToDo: { type: Type.STRING },
                        whatToAvoid: { type: Type.STRING }
                      },
                      required: ["name", "whatToDo", "whatToAvoid"]
                    }
                  }
                },
                required: ["name", "reason", "suggestedDrivers"]
              }
            }
          },
          required: ["suggestedPrinciples"]
        }
      }
    });

    return parseAIResponse(response);
  } catch (error: any) {
    if (error.message && error.message.includes('429') && retries > 0) {
      console.warn("Rate limit hit (429) in suggestPrinciples. Retrying in " + backoff + "ms...");
      await new Promise(resolve => setTimeout(resolve, backoff));
      return suggestPrinciples(projectData, allPrinciplesData, retries - 1, backoff * 2);
    }
    throw error;
  }
}

export async function generateMandateMeanings(mandates: string[], projectContext: string, retries = 5, backoff = 4000): Promise<any> {
  try {
    const ai = getAI();
    const prompt = `For each of the following Design Mandates/Drivers, provide a concise, strategic "meaning" (max 15 words each) specifically tailored to the context of this project: "${projectContext}".

MANDATES:
${mandates.join('\n')}

Return a JSON object where keys are the mandate names and values are their strategic meanings.

CRITICAL: Return ONLY valid JSON. Do not include any introductory or concluding text. Do not repeat any mandate name or meaning. Do not repeat any words or phrases.`;

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} Provide concise, 15-word definitions for design mandates. Set conditions for ideation. Avoid stylistic suggestions and aesthetic outputs.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: mandates.reduce((acc: any, m) => {
            acc[m] = { type: Type.STRING };
            return acc;
          }, {})
        }
      }
    });

    return parseAIResponse(response);
  } catch (error: any) {
    if (error.message && (error.message.includes('429') || error.message.includes('RESOURCE_EXHAUSTED')) && retries > 0) {
      console.warn("Rate limit hit. Retrying in " + backoff + "ms...");
      await new Promise(resolve => setTimeout(resolve, backoff));
      return generateMandateMeanings(mandates, projectContext, retries - 1, backoff * 2);
    }
    throw error;
  }
}

export async function generateFinalInsights(projectData: ProjectData) {
  const ai = getAI();
  const prompt = "As a Lead Design Strategist, synthesize a \"Concept Note\" for this project.\n" +
    "\n" +
    "CRITICAL INSTRUCTION: This is NOT a summary of the brief. This is a concept note that extends the purpose statement and shows how the selected principles might shape the project’s conceptual logic. It should describe the idea or worldview that could organize the design decisions, not the final solution itself.\n" +
    "\n" +
    "The language MUST be extremely simple, easy to understand, and free of complex jargon, while keeping the same core meaning and keywords. Make it accessible to a layperson without losing the strategic direction.\n" +
    "\n" +
    "PROJECT DATA:\n" +
    "- Purpose: " + projectData.purpose.statement + "\n" +
    "- Conceptual Condition (Patterns/Tensions): " + projectData.decodedBrief.keyInsights + "\n" +
    "- Selected Principles: " + projectData.principlesData.map(p => p.name).join(', ') + "\n" +
    "- Active Mandate Drivers: " + projectData.selectedDrivers.join(', ') + "\n" +
    "\n" +
    "Return a JSON object:\n" +
    "{\n" +
    "  \"keyInsights\": \"3-4 extremely concise bullet points (using '•') summarizing the conceptual synthesis. Focus on the 'Why' and the 'How'. NO PARAGRAPHS.\",\n" +
    "  \"scopeAlignment\": \"2-3 extremely concise bullet points (using '•') on how the conceptual direction fits intervention areas. NO PARAGRAPHS.\",\n" +
    "  \"boundaryRespect\": \"2-3 extremely concise bullet points (using '•') on how protected elements remain untouched. NO PARAGRAPHS.\",\n" +
    "  \"stakeholderImpact\": \"2-3 extremely concise bullet points (using '•') on addressing risk holders and vulnerable elements. NO PARAGRAPHS.\",\n" +
    "  \"narrativeStatement\": \"A single line concept note that formulates the worldview/idea that organizes design decisions. The language MUST be extremely simple, easy to understand, and free of complex jargon.\",\n" +
    "  \"principleReasons\": [\n" +
    "    { \"name\": \"Principle Name\", \"reason\": \"A single statement of how this principle shapes the project’s conceptual logic.\" }\n" +
    "  ],\n" +
    "  \"postStrategicInsights\": \"2-3 concise bullet points (using '•') of critical observations that emerged *after* the strategic process (e.g. potential for future expansion, secondary impact ripples, or subtle risks to monitor).\"\n" +
    "}";

  const response = await ai.models.generateContent({
    model: COMPLEX_MODEL,
    contents: prompt,
    config: {
      systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} Synthesize final insights for the project. Be insightful, highly structural, and concise. No speculative additions or decorative language.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          keyInsights: { type: Type.STRING },
          scopeAlignment: { type: Type.STRING },
          boundaryRespect: { type: Type.STRING },
          stakeholderImpact: { type: Type.STRING },
          narrativeStatement: { type: Type.STRING },
          principleReasons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                reason: { type: Type.STRING }
              },
              required: ["name", "reason"]
            }
          },
          postStrategicInsights: { type: Type.STRING }
        },
        required: ["keyInsights", "scopeAlignment", "boundaryRespect", "stakeholderImpact", "narrativeStatement", "principleReasons", "postStrategicInsights"]
      }
    }
  });

  return parseAIResponse(response);
}

export async function getRelevantDrivers(purpose: string, selectedPrinciples: SelectedPrinciple[], allPrinciplesData: any[], retries = 3, backoff = 2000): Promise<any> {
  try {
    const ai = getAI();
    const prompt = "Given the project's purpose, selected principles, and a list of all available mandate drivers, identify and return ONLY those drivers that are directly and semantically aligned with the purpose and the selected principles.\n" +
      "Reject any drivers that are thematically unrelated, aesthetic, stylistic, or decorative.\n" +
      "The drivers must act as constraint triggers and be directional.\n" +
      "\n" +
      "Project Purpose: " + purpose + "\n" +
      "\n" +
      "Selected Principles and their Mandates:\n" +
      selectedPrinciples.map(p => "- " + p.category + ": " + p.name + " (Mandates: " + p.mandates.join(', ') + ")").join('\n') + "\n" +
      "\n" +
      "All Available Mandate Drivers (evaluate each for relevance):\n" +
      allPrinciplesData.flatMap((p: any) => p.principles.flatMap((m: any) => m.mandates)).join('\n') + "\n" +
      "\n" +
      "Return a JSON object with one key: \"relevantDrivers\", which is an array of strings containing only the relevant drivers.\n" +
      "If no drivers strongly align, display a message stating: \"No drivers strongly align with the current purpose under this mandate.\"";

    const response = await ai.models.generateContent({
      model: COMPLEX_MODEL,
      contents: prompt,
      config: {
        systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} Analyze the project brief and the selected principle to identify the most relevant design drivers (mandates).`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            relevantDrivers: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["relevantDrivers"]
        }
      }
    });

    return parseAIResponse(response);
  } catch (error: any) {
    if (error.message && error.message.includes('429') && retries > 0) {
      console.warn("Rate limit hit (429) in getRelevantDrivers. Retrying in " + backoff + "ms...");
      await new Promise(resolve => setTimeout(resolve, backoff));
      return getRelevantDrivers(purpose, selectedPrinciples, allPrinciplesData, retries - 1, backoff * 2);
    }
    throw error;
  }
}

export async function generateVisualSummary(projectData: ProjectData) {
  const ai = getAI();
  const prompt = "Based on the following project data, synthesize a concise summary of the main insights from the Decoded Brief, Purpose, Scope/Stake/Boundaries, Selected Principles, and Visual Constraints sections.\n" +
    "This summary should provide a clear reference for the user to set up the Visual System.\n" +
    "CRITICAL INSTRUCTION: The output MUST be a minimal list of bullet points (using '•'). Do NOT write any paragraphs. Keep each point extremely concise.\n" +
    "\n" +
    "PROJECT DATA:\n" +
    "- Decoded Brief: " + JSON.stringify(projectData.decodedBrief) + "\n" +
    "- Purpose Statement: " + projectData.purpose.statement + "\n" +
    "- Purpose Intent: " + JSON.stringify(projectData.purpose.intent) + "\n" +
    "- Purpose Context: " + JSON.stringify(projectData.purpose.context) + "\n" +
    "- Purpose Validation: " + JSON.stringify(projectData.purpose.validation) + "\n" +
    "- Scope, Stake, Boundaries: " + JSON.stringify(projectData.scopeStakeBoundaries) + "\n" +
    "- Selected Principles: " + projectData.principlesData.map(p => p.name).join(', ') + "\n" +
    "- Visual Constraints: " + JSON.stringify(projectData.visualConstraints) + "\n" +
    "\n" +
    "Return a JSON object with one key: \"visualSummary\", which is a string containing the synthesized summary.";

  const response = await ai.models.generateContent({
    model: COMPLEX_MODEL,
    contents: prompt,
    config: {
      systemInstruction: `${LOKUS_SYSTEM_INSTRUCTION} Synthesize a complex visual summary that bridges strategic intent with visual constraints. Use evocative, precise language. Output exactly as requested without decorative fluff.`,
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          visualSummary: { type: Type.STRING }
        },
        required: ["visualSummary"]
      }
    }
  });

  return parseAIResponse(response);
}

export async function chatWithAI(history: any[], projectData: ProjectData) {
  const ai = getAI();

  const updateProjectDataTool: FunctionDeclaration = {
    name: "updateProjectData",
    description: "Update specific parts of the design framework based on user feedback or AI suggestions.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          description: "The section to update (e.g., 'projectName', 'purposeStatement', 'keyInsights', 'strategicImperatives')",
          enum: ["projectName", "purposeStatement", "keyInsights", "strategicImperatives", "summary", "extraNotes"]
        },
        newValue: {
          type: Type.STRING,
          description: "The new text value for the specified section."
        }
      },
      required: ["section", "newValue"]
    }
  };

  const systemInstruction = `${LOKUS_SYSTEM_INSTRUCTION} You are a senior Design Strategist, not an AI assistant. ` +
    "Your tone is sharp, strategic, and concise. You sound like a human expert giving a brief, high-impact update to a colleague. " +
    "IMPORTANT: Never use phrases like 'As an AI' or 'Based on my analysis'. Just give the answer. " +
    "Be specific to the project data. Answer ONLY what is asked. Do not provide background info or 'decorative' text. " +
    "CRITICAL: Always answer in short, specific bullet points (using '•') or a single direct sentence. No long paragraphs.\n\n" +
    "If the user asks you to change something in the framework (like the project name, purpose, or insights), use the 'updateProjectData' tool to perform the change.\n\n" +
    "CURRENT PROJECT DATA FOR CONTEXT:\n" +
    "- Project Name: " + projectData.projectName + "\n" +
    "- Decoded Brief: " + JSON.stringify(projectData.decodedBrief) + "\n" +
    "- Entropy Index: " + JSON.stringify(projectData.entropyMetrics) + "\n" +
    "- Purpose: " + projectData.purpose.statement + "\n" +
    "- Selected Principles: " + projectData.principlesData.map(p => p.name).join(', ') + "\n";

  const chat = ai.chats.create({
    model: DEFAULT_MODEL,
    config: {
      systemInstruction: systemInstruction,
      tools: [{ functionDeclarations: [updateProjectDataTool] }]
    },
    history: history.slice(0, -1)
  });

  const lastMessage = history[history.length - 1].parts[0].text;
  const response = await chat.sendMessage({ message: lastMessage });

  return response;
}
