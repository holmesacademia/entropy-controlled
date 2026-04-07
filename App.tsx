import React, { useState, useRef, useEffect, useMemo } from 'react';
import { AppStep, ProjectData, SelectedPrinciple, Principle, SuggestedPrinciple, SavedProject } from './src/types';
import { motion, AnimatePresence } from 'motion/react';

import {
  extractBriefData,
  generatePurpose,
  suggestPrinciples,
  generateFinalInsights,
  getRelevantDrivers,
  generateVisualSummary,
  generateMandateMeanings,
  chatWithAI
} from './geminiService';
import { FRAMEWORK_DATABASE, PRINCIPLE_GROUPS } from './constants';
import { fetchExternalFrameworkData, filterFrameworkData } from './src/services/externalDataService';
import { SCOPE_QUESTIONS, BOUNDARY_QUESTIONS, STAKE_QUESTIONS } from './src/constants/parameters';
import Tooltip from './src/components/Tooltip';
import PrinciplesStack from './src/components/PrinciplesStack';
import {
  Moon,
  Sun,
  Maximize,
  Minimize,
  FileText,
  Search,
  Target,
  Layers,
  Settings,
  Zap,
  CheckCircle,
  ChevronRight,
  Info,
  Menu,
  X,
  Plus,
  Trash2,
  Download,
  Printer,
  RefreshCw,
  Layout,
  Key,
  AlertTriangle,
  FolderOpen,
  Users,
  Box,
  Palette,
  Grid,
  Check
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { extractTextFromPdf } from './src/utils/fileUtils';
import html2pdf from 'html2pdf.js';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

// --- UI Sub-components ---

const StrategicInput: React.FC<{
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  tooltip?: string;
  rows?: number;
  className?: string;
  icon?: React.ReactNode;
  hint?: string;
}> = ({ label, value, onChange, placeholder, tooltip, rows = 4, className = "", icon, hint }) => (
  <div className={`flex flex-col gap-3 group ${className}`}>
    <div className="flex items-center justify-between px-1">
      <div className="flex items-center gap-2">
        {icon && <div className="text-[#EE7623]">{icon}</div>}
        <span className="text-[11px] font-black text-[#2D2D2D] uppercase tracking-[0.15em]">{label}</span>
      </div>
      {tooltip && (
        <Tooltip text={tooltip}>
          <Info className="w-4 h-4 text-gray-400 hover:text-[#EE7623] cursor-help transition-colors" />
        </Tooltip>
      )}
    </div>
    {hint && <p className="text-[10px] italic text-[#999999] px-1 -mt-1">{hint}</p>}
    <div className="bg-[#F5F5F5] border border-[#999999] rounded-[24px] p-6 transition-all focus-within:border-[#EE7623] focus-within:bg-white focus-within:shadow-xl focus-within:-translate-y-1 duration-300">
      <textarea
        value={value || ''}
        onChange={onChange}
        rows={rows}
        className="w-full bg-transparent border-none focus:ring-0 text-sm text-[#2D2D2D] placeholder:text-gray-400 resize-none custom-scrollbar p-0 leading-relaxed font-medium"
        placeholder={placeholder}
      />
    </div>
  </div>
);

const FloatingPurposeTab: React.FC<{ statement: string }> = ({ statement }) => {
  const [isOpen, setIsOpen] = useState(false);
  if (!statement) return null;
  
  return (
    <motion.div 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed bottom-8 left-8 z-[60] no-print"
    >
      <div className={`bg-white border border-[#EE7623] rounded-2xl shadow-2xl transition-all duration-500 overflow-hidden ${isOpen ? 'w-96' : 'w-56'}`}>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-5 py-3 bg-orange-50 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#EE7623] border-b border-orange-100"
        >
          <div className="flex items-center gap-2">
            <Target className="w-3.5 h-3.5" />
            <span>Purpose Statement</span>
          </div>
          {isOpen ? <ChevronRight className="w-4 h-4 rotate-90 transition-transform" /> : <ChevronRight className="w-4 h-4 transition-transform" />}
        </button>
        <AnimatePresence>
          {isOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="p-6 bg-white"
            >
              <p className="text-[11px] font-medium italic leading-relaxed text-[#2D2D2D]">
                "{statement}"
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

// --- UI Sub-components ---

const EntropyAnimation: React.FC = () => {
  const particles = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      size: Math.random() * 15 + 5,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      duration: Math.random() * 10 + 5,
      delay: Math.random() * 5,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((p) => (
        <div
          key={p.id}
          className="entropy-particle"
          style={{
            width: p.size,
            height: p.size,
            left: p.left,
            top: p.top,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

const Header: React.FC<{
  currentStep: AppStep;
  onReset: () => void;
  projectName: string;
  onStepChange: (step: AppStep) => void;
  onOpenLibrary: () => void;
  onExportPDF: () => void;
  socketStatus?: 'connecting' | 'connected' | 'disconnected';
  darkMode: boolean;
  onToggleDarkMode: () => void;
}> = ({ currentStep, onReset, projectName, onStepChange, onOpenLibrary, onExportPDF, socketStatus = 'disconnected', darkMode, onToggleDarkMode }) => {
  const navSteps = [
    { label: 'BRIEF', steps: [AppStep.BRIEF] },
    { label: 'DECODE', steps: [AppStep.DECODE] },
    { label: 'PURPOSE', steps: [AppStep.PURPOSE] },
    { label: 'PARAMETERS', steps: [AppStep.PARAMETERS] },
    { label: 'PRINCIPLES', steps: [AppStep.PRINCIPLES] },
    { label: 'VISUALS', steps: [AppStep.VISUAL_SYSTEM] },
    { label: 'SUMMARY', steps: [AppStep.SUMMARY] },
  ];

  return (
    <header className="no-print relative font-sans">
      {/* Dark Logo/Utility Bar */}
      <div className="bg-[#2D2D2D] py-3 px-8 flex justify-between items-center h-14">
        <div className="flex items-center">
           <span className="text-white text-xl font-serif tracking-tight cursor-pointer" onClick={onReset}>
             Lokusdesign
           </span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div 
              className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors bg-[#F5F5F5] shadow-inner`}
              onClick={onToggleDarkMode}
            >
               <div className={`w-4 h-4 rounded-full transition-transform ${darkMode ? 'translate-x-6 bg-[#424242]' : 'translate-x-0 bg-[#f36b24]'}`} />
            </div>
          </div>
          <button onClick={onOpenLibrary} className="text-[#EE7623] hover:text-[#EE7623] transition-colors">
            <Menu className="w-7 h-7" />
          </button>
        </div>
      </div>

      {/* Decorative Accent Line */}
      <div className="h-[4px] bg-[#EE7623]" />

      {/* Primary Navigation */}
      <div className="bg-[#F5F5F5] py-3 px-4 flex justify-center border-b border-[#CCCCCC]">
        <div className="flex items-center justify-center max-w-7xl w-full">
          <div className="inline-flex border border-[#424242] rounded-2xl p-0.5 gap-0.5">
            {navSteps.map((item, index) => {
              const isActive = item.steps.includes(currentStep);
              return (
                <button
                  key={index}
                  onClick={() => onStepChange(item.steps[0])}
                  className={`
                    px-5 py-1.5 text-[10px] font-bold tracking-widest uppercase transition-all rounded-xl
                    ${isActive
                      ? 'text-[#EE7623] border border-[#EE7623]'
                      : 'text-[#2D2D2D] dark:text-hw-text hover:bg-black/5'}
                  `}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};

const FormField: React.FC<{
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  subLabel?: string;
  placeholder?: string;
  tooltip?: string;
}> = ({ label, value, onChange, rows = 2, subLabel, placeholder, tooltip }) => (
  <div className="group">
    <div className="flex flex-col mb-2">
      <div className="flex items-center gap-2">
        <label className="text-sm font-bold uppercase tracking-wider text-[#424242] group-focus-within:text-figma-blue transition-colors">{label}</label>
        {tooltip && (
          <Tooltip text={tooltip}>
            <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 cursor-help" />
          </Tooltip>
        )}
      </div>
      {subLabel && <p className="text-xs text-gray-600 mt-1 leading-relaxed">{subLabel}</p>}
    </div>
    <textarea
      rows={rows}
      value={value || ''}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full p-3 border border-figma-border rounded-lg focus:border-figma-blue focus:ring-1 focus:ring-figma-blue/20 bg-white text-sm transition-all custom-scrollbar resize-none placeholder:text-gray-400"
    />
  </div>
);

const SummarySection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-6 break-inside-avoid">
    <h3 className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#424242] mb-3 pb-1.5 border-b border-figma-border">{title}</h3>
    <div className="space-y-3 text-[12px] text-figma-text">{children}</div>
  </div>
);

const SummaryItem: React.FC<{ label: string; value?: string | null; className?: string }> = ({ label, value, className = "" }) => (
  value ? (
    <div className={`mb-2 ${className}`}>
      <p className="font-bold text-[11px] text-[#424242] uppercase tracking-tight mb-0.5">{label}</p>
      <p className="whitespace-pre-wrap leading-relaxed">{value}</p>
    </div>
  ) : null
);

const SummaryBox: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className = "" }) => (
  <div className={`p-6 border border-figma-border rounded-xl bg-white flex flex-col ${className}`}>
    <h3 className="text-[12px] font-bold uppercase tracking-widest text-[#424242] mb-4 border-b border-figma-border pb-2">{title}</h3>
    <div className="flex-1 text-[11px] leading-relaxed text-gray-600">
      {children}
    </div>
  </div>
);

const ReadOnlyField: React.FC<{
  label: string;
  value: string;
  tooltip?: string;
  className?: string;
}> = ({ label, value, tooltip, className = "" }) => (
  <div className="group">
    <div className="flex flex-col mb-2">
      <div className="flex items-center gap-2">
        <label className="text-sm font-bold uppercase tracking-wider text-[#424242]">{label}</label>
        {tooltip && (
          <Tooltip text={tooltip}>
            <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 cursor-help" />
          </Tooltip>
        )}
      </div>
    </div>
    <div className={`w-full p-3 border border-figma-border rounded-lg bg-gray-50 text-sm text-gray-700 whitespace-pre-wrap ${className}`}>
      {value}
    </div>
  </div>
);



const SidebarBox: React.FC<{ 
  title: string; 
  onClick?: () => void; 
  fullWidth?: boolean 
}> = ({ title, onClick, fullWidth }) => {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ backgroundColor: '#EE7623', borderColor: '#EE7623' }}
      whileTap={{ scale: 0.98 }}
      className={`
        ${fullWidth ? 'w-full h-44' : 'h-44'}
        border border-[#EE7623] rounded-[24px] p-8 cursor-pointer flex flex-col justify-start transition-all duration-200 group
      `}
    >
      <span className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#EE7623] group-hover:text-white transition-colors">
        {title}
      </span>
    </motion.div>
  );
};

const Sidebar: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSelectCategory: (category: string) => void;
}> = ({ isOpen, onClose, onSelectCategory }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300, mass: 0.8 }}
            className="fixed top-0 right-0 h-full w-[35%] min-w-[380px] bg-[#333333] z-[101] shadow-2xl flex flex-col p-12"
          >
            {/* Sidebar Header */}
            <div className="flex justify-between items-center mb-16 px-2">
               <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-white/30">Sidebar</h2>
               <button onClick={onClose} className="text-[#EE7623] hover:scale-110 transition-transform">
                 <Menu className="w-8 h-8" />
               </button>
            </div>

            {/* Sidebar Navigation Grid */}
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <SidebarBox title="PROJECT LIBRARY" onClick={() => onSelectCategory('PROJECT LIBRARY')} />
                <SidebarBox title="LIBRARY" onClick={() => onSelectCategory('LIBRARY')} />
              </div>
              
              <SidebarBox title="PRINCIPLES LIBRARY" fullWidth onClick={() => onSelectCategory('PRINCIPLES LIBRARY')} />

              <div className="grid grid-cols-2 gap-6">
                <SidebarBox title="ABOUT" onClick={() => onSelectCategory('ABOUT')} />
                <SidebarBox title="TOOL MANUAL" onClick={() => onSelectCategory('TOOL MANUAL')} />
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const MCQField: React.FC<{
  label: string;
  subLabel?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  maxSelect?: number;
}> = ({ label, subLabel, options, value, onChange, maxSelect = 1 }) => {
  const selectedOptions = value ? value.split(', ').filter(Boolean) : [];
  const isOtherSelected = selectedOptions.some(opt => !options.includes(opt) && opt !== '');
  const otherValue = isOtherSelected ? selectedOptions.find(opt => !options.includes(opt)) || '' : '';

  const handleToggle = (option: string) => {
    let newSelected: string[];
    if (selectedOptions.includes(option)) {
      newSelected = selectedOptions.filter(o => o !== option);
    } else {
      if (maxSelect === 1) {
        newSelected = [option];
      } else if (selectedOptions.length < maxSelect) {
        newSelected = [...selectedOptions, option];
      } else {
        // If max reached, replace last or just ignore? Let's replace last for better UX
        newSelected = [...selectedOptions.slice(1), option];
      }
    }
    onChange(newSelected.join(', '));
  };

  const handleOtherChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const baseSelected = selectedOptions.filter(o => options.includes(o));
    if (val.trim() === '') {
      onChange(baseSelected.join(', '));
    } else {
      onChange([...baseSelected, val].join(', '));
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h4 className="text-sm font-bold uppercase tracking-widest text-[#424242]">{label}</h4>
        {subLabel && <p className="text-xs text-gray-500 italic">{subLabel}</p>}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => handleToggle(option)}
            className={`
              h-28 p-4 rounded-xl border-2 text-xs font-bold uppercase tracking-widest transition-all text-center flex items-center justify-center
              ${selectedOptions.includes(option)
                ? 'border-[#EE7623] bg-[#EE7623] text-white shadow-lg shadow-[#EE7623]/20'
                : 'border-figma-border bg-white text-[#424242] hover:border-gray-300'}
            `}
          >
            {option}
          </button>
        ))}
        <button
          onClick={() => {
            if (isOtherSelected) {
              const baseSelected = selectedOptions.filter(o => options.includes(o));
              onChange(baseSelected.join(', '));
            } else {
              // Just mark that we want to show the other input
              // We'll use a special state or just check if any non-standard option is there
              if (maxSelect === 1) {
                onChange('Other: ');
              } else if (selectedOptions.length < maxSelect) {
                onChange([...selectedOptions, 'Other: '].join(', '));
              }
            }
          }}
          className={`
            h-28 p-4 rounded-xl border-2 text-xs font-bold uppercase tracking-widest transition-all text-center flex items-center justify-center
            ${isOtherSelected
              ? 'border-[#EE7623] bg-[#EE7623] text-white shadow-lg shadow-[#EE7623]/20'
              : 'border-figma-border bg-white text-[#424242] hover:border-gray-300'}
          `}
        >
          Other
        </button>
      </div>
      {isOtherSelected && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <label className="text-[10px] font-bold uppercase tracking-widest text-[#424242] mb-1.5 block">Other:</label>
          <input
            type="text"
            value={otherValue.replace('Other: ', '')}
            onChange={(e) => {
              const val = e.target.value;
              const baseSelected = selectedOptions.filter(o => options.includes(o));
              onChange([...baseSelected, val ? `Other: ${val}` : 'Other: '].join(', '));
            }}
            placeholder="Type your answer..."
            className="w-full p-3 rounded-xl border border-figma-border bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#EE7623]/20 focus:border-[#EE7623] transition-all text-sm"
            autoFocus
          />
        </div>
      )}
    </div>
  );
};

const parseDiagnosticReasoning = (text: string) => {
  if (!text) return [];

  // Split lines and focus on those containing potential parameter names (boxed in **)
  const rawLines = text.split('\n').map(l => l.trim()).filter(l => l.includes('**'));

  return rawLines.map(line => {
    // 1. Extract Parameter Name (anything between **)
    const paramMatch = line.match(/\*\*(.*?)\*\*/);
    const parameter = paramMatch ? paramMatch[1].replace(/[:*]/g, '').trim() : 'Unknown';

    // 2. Extract Score (first number found after the first set of **)
    let score = '0';
    const postParamText = line.split('**').slice(2).join('**');
    const scoreMatch = postParamText.match(/(\d+)/);
    if (scoreMatch) {
      score = scoreMatch[1];
    } else {
      // Fallback: search the whole line if not found after param
      const globalScoreMatch = line.match(/(\d+)/);
      if (globalScoreMatch) score = globalScoreMatch[1];
    }

    // 3. Extract Reasoning (everything after "Reasoning:" or after the score)
    let reasoning = '';
    const reasoningKeywords = ['Reasoning:', 'reasoning:', '*Reasoning:*'];
    let foundKeyword = false;

    for (const kw of reasoningKeywords) {
      if (line.includes(kw)) {
        reasoning = line.split(kw)[1].trim();
        foundKeyword = true;
        break;
      }
    }

    if (!foundKeyword) {
      // Fallback: remove the parameter name and score parts and take what's left
      reasoning = line
        .replace(/\*\*.*?\*\*/, '') // remove parameter
        .replace(/[: ]*\d+[: ]*/, '') // remove first digit group/score
        .replace(/^[* \-:]+/, '') // remove leading symbols
        .trim();
    }

    // Clean up any remaining trailing impact markers if they exist
    reasoning = reasoning.replace(/\*Impact on Objective:\*/g, '').trim();

    return { parameter, score, reasoning };
  })
  .filter(item => {
    return item.parameter !== 'Unknown';
  });
};

const getInitialData = (): ProjectData => ({
  projectName: '',
  projectType: 'branding',
  rawBrief: '',
  saidBrief: { explicitAsks: '', deliverables: '', emphasisedWords: '', constraints: '' },
  unsaidBrief: { clientEmphases: '', problemVsOpportunity: '', avoidedTopics: '', impliedFears: '' },
  decodedBrief: { keyInsights: '', strategicImperatives: '', summary: '', summarySynthesis: '' },
  purpose: {
    intent: { intervention_necessary: '', disrupt_condition: '', misalignment: '', responsibility: '', unresolved_problems: '' },
    context: { exist_within: '', tension_necessity: '', affected_parties: '', chosen_action: '', unresolved_if_absent: '' },
    statement: '',
    validation: { whyNecessary: '', whyNow: '', whyAligned: '' }
  },
  scopeStakeBoundaries: {
    scope_intervene: '',
    scope_disrupt: '',
    scope_outside: '',
    scope_stop: '',
    scope_scale: '',
    boundary_protected: '',
    boundary_stakeholders: '',
    boundary_responsibility: '',
    boundary_ethical_red_line: '',
    boundary_carried_forward: '',
    stake_risk_holder: '',
    stake_cost_type: '',
    stake_short_term: '',
    stake_long_term: '',
    stake_vulnerable: ''
  },
  visualConstraints: { dominance: '', hierarchy: '', materiality: '', color: '', relationship: '' },
  entropyMetrics: {
    intentClarity: 0,
    briefDivergence: 0,
    constraintRigidity: 0,
    riskExposure: 0,
    overallEntropy: 0,
    divergenceWarning: '',
    diagnosticReasoning: '',
    strategicRecommendation: ''
  },
  visualSummary: '',
  extraNotes: '',
  principlesData: [],
  selectedDrivers: [],
  finalInsights: {
    keyInsights: '',
    scopeAlignment: '',
    boundaryRespect: '',
    stakeholderImpact: '',
    narrativeStatement: '',
    principleReasons: []
  }
});

const LOADING_PHRASES = [
  "Too many possibilities detected. Narrowing them.",
  "Entropy rising. Applying structure.",
  "Chaos identified. Constraints loading.",
  "Order assembling… please wait.",
  "Design begins after disorder is reduced.",
  "Aligning intent with reality…",
  "Filtering noise. Keeping signal.",
  "Stabilising the design universe.",
  "From ambiguity to architecture…",
  "Entropy acknowledged. Control in progress."
];

// --- MAIN APP ---
const ChatBot: React.FC<{
  projectData: ProjectData;
  isOpen: boolean;
  onToggle: () => void;
  onUpdateData: (section: string, newValue: string) => void;
}> = ({ projectData, isOpen, onToggle, onUpdateData }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([
    { role: 'model', content: "Hello! I am the Entropy Strategist. I've analyzed your project—ask me anything about my reasoning or conclusions." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));
      history.push({ role: 'user', parts: [{ text: userMessage }] });

      const response = await chatWithAI(history, projectData);

      if (response.functionCalls) {
        for (const call of response.functionCalls) {
          if (call.name === 'updateProjectData') {
            const { section, newValue } = call.args as any;
            onUpdateData(section, newValue);
            setMessages(prev => [...prev, { role: 'model', content: `• I have updated the **${section}** to: "${newValue}"` }]);
          }
        }
      } else {
        setMessages(prev => [...prev, { role: 'model', content: response.text || "I'm sorry, I couldn't process that." }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', content: "I encountered an error while thinking. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end no-print">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="w-80 h-[450px] bg-white rounded-2xl border border-figma-border shadow-2xl flex flex-col overflow-hidden mb-4"
          >
            <div className="p-4 border-b border-figma-border bg-[#424242] text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EE7623] flex items-center justify-center relative">
                  <Target className="w-5 h-5 text-white" />
                  <span className="absolute -top-1 -right-1 text-[10px]">😊</span>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest">Entropy Strategist</p>
                  <p className="text-[10px] text-gray-300">AI Analysis Assistant</p>
                </div>
              </div>
              <button onClick={onToggle} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gray-50">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${msg.role === 'user'
                    ? 'bg-[#EE7623] text-white rounded-tr-none'
                    : 'bg-white border border-figma-border text-[#424242] rounded-tl-none shadow-sm'
                    }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-figma-border p-3 rounded-2xl rounded-tl-none shadow-sm">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 border-t border-figma-border bg-white">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask about the analysis..."
                  className="flex-1 p-2 text-xs border border-figma-border rounded-lg focus:border-[#EE7623] focus:ring-1 focus:ring-[#EE7623]/20 outline-none"
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className="p-2 bg-[#EE7623] text-white rounded-lg hover:bg-[#d95a1a] disabled:opacity-50 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={onToggle}
        className={`
          w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95 relative
          ${isOpen ? 'bg-[#424242] text-white' : 'bg-[#EE7623] text-white'}
        `}
      >
        <div className="relative">
          <Target className="w-7 h-7" />
          <span className="absolute -top-2 -right-2 text-lg">😊</span>
        </div>
      </button>
    </div>
  );
};

const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('lokus_darkMode');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    localStorage.setItem('lokus_darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [currentStep, setCurrentStep] = useState<AppStep>(() => {
    const saved = localStorage.getItem('lokus_currentStep');
    return saved ? JSON.parse(saved) : AppStep.BRIEF;
  });
  const [parameterSubStep, setParameterSubStep] = useState<'SCOPE' | 'BOUNDARY' | 'STAKE'>('SCOPE');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [apiError, setApiError] = useState<{ message: string; isRateLimit: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [purposeTab, setPurposeTab] = useState<'questions' | 'analysis'>('questions');
  const [purposeSubTab, setPurposeSubTab] = useState<'intent' | 'context'>('intent');
  const [activePrincipleCategory, setActivePrincipleCategory] = useState<string>('Form & Geometry');
  const handleUpdateDataFromChat = (section: string, newValue: string) => {
    setData(prev => {
      const newData = { ...prev };
      switch (section) {
        case 'projectName':
          newData.projectName = newValue;
          break;
        case 'purposeStatement':
          newData.purpose = { ...newData.purpose, statement: newValue };
          break;
        case 'keyInsights':
          newData.decodedBrief = { ...newData.decodedBrief, keyInsights: newValue };
          break;
        case 'strategicImperatives':
          newData.decodedBrief = { ...newData.decodedBrief, strategicImperatives: newValue };
          break;
        case 'summary':
          newData.decodedBrief = { ...newData.decodedBrief, summary: newValue };
          break;
        case 'extraNotes':
          newData.extraNotes = newValue;
          break;
      }
      return newData;
    });
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeSidebarView, setActiveSidebarView] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false); // Used for the internal project list display
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => {
    const saved = localStorage.getItem('lokus_savedProjects');
    return saved ? JSON.parse(saved) : [];
  });
  const [sharedProjects, setSharedProjects] = useState<SavedProject[]>([]);
  const [frameworkData, setFrameworkData] = useState<any[]>(FRAMEWORK_DATABASE);
  const [isLoadingFramework, setIsLoadingFramework] = useState(false);
  const [isGeneratingMeanings, setIsGeneratingMeanings] = useState(false);
  const [showStrategicReasoning, setShowStrategicReasoning] = useState(false);
  const [socketStatus, setSocketStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const socketRef = useRef<WebSocket | null>(null);
  const savedProjectsRef = useRef<SavedProject[]>(savedProjects);

  // Fetch external framework data on mount
  useEffect(() => {
    const loadFrameworkData = async () => {
      setIsLoadingFramework(true);
      try {
        const data = await fetchExternalFrameworkData();
        if (data && data.length > 0) {
          setFrameworkData(data);
        }
      } catch (error) {
        console.error('Failed to load external framework data:', error);
      } finally {
        setIsLoadingFramework(false);
      }
    };
    loadFrameworkData();
  }, []);

  // Update ref when savedProjects changes to avoid stale closures in socket callbacks
  useEffect(() => {
    savedProjectsRef.current = savedProjects;
  }, [savedProjects]);

  const fetchSharedProjects = async () => {
    try {
      console.log("Fetching shared projects...");
      const res = await fetch('/api/projects');
      if (res.ok) {
        const projects = await res.json();
        console.log("Fetched projects:", projects.length);
        const sortedProjects = [...projects].sort((a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        setSharedProjects(sortedProjects);
      } else {
        console.error("Failed to fetch projects:", res.status);
      }
    } catch (err) {
      console.error("Failed to fetch projects via API:", err);
    }
  };

  useEffect(() => {
    // Initial fetch as fallback
    fetchSharedProjects();

    const connectSocket = () => {
      setSocketStatus('connecting');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsHost = process.env.NODE_ENV === "production"
        ? window.location.host
        : `${window.location.hostname}:3000`;
      const socket = new WebSocket(`${protocol}//${wsHost}/api/ws`);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log("WebSocket connected");
        setSocketStatus('connected');
        // Sync local projects to server on connection
        if (savedProjectsRef.current.length > 0) {
          console.log("Syncing local projects to server...", savedProjectsRef.current.length);
          savedProjectsRef.current.forEach(project => {
            socket.send(JSON.stringify({
              type: 'SAVE_PROJECT',
              project: project
            }));
          });
        }
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("Received socket message type:", message.type);
          if ((message.type === 'INIT' || message.type === 'UPDATE_PROJECTS') && message.projects) {
            console.log("Updating sharedProjects with:", message.projects.length, "projects");
            const sortedProjects = [...message.projects].sort((a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
            setSharedProjects(sortedProjects);
          }
        } catch (err) {
          console.error("Failed to parse socket message:", err);
        }
      };

      socket.onclose = () => {
        console.log("WebSocket disconnected. Retrying in 3s...");
        setSocketStatus('disconnected');
        socketRef.current = null;
        setTimeout(connectSocket, 3000);
      };

      socket.onerror = (err) => {
        console.error("WebSocket error:", err);
        socket.close();
      };
    };

    connectSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.onclose = null; // Prevent retry on unmount
        socketRef.current.onerror = null; // Prevent error log on unmount if still connecting
        socketRef.current.close();
      }
    };
  }, []);
  const lastFetchParamsRef = useRef<string>('');
  const [isMindMapFullscreen, setIsMindMapFullscreen] = useState(false);
  const [mindMapZoom, setMindMapZoom] = useState(1);
  const [projectToDelete, setProjectToDelete] = useState<SavedProject | null>(null);

  const [data, setData] = useState<ProjectData>(() => {
    const saved = localStorage.getItem('lokus_data');
    return saved ? JSON.parse(saved) : getInitialData();
  });
  const [aiData, setAiData] = useState<ProjectData>(() => {
    const saved = localStorage.getItem('lokus_aiData');
    return saved ? JSON.parse(saved) : getInitialData();
  });
  const [aiSuggestedPrinciples, setAiSuggestedPrinciples] = useState<SuggestedPrinciple[]>(() => {
    const saved = localStorage.getItem('lokus_aiSuggestedPrinciples');
    return saved ? JSON.parse(saved) : [];
  });
  const [hasFailedSuggestions, setHasFailedSuggestions] = useState(false);

  const filteredFrameworkData = React.useMemo(() => {
    const context = data.projectType?.toLowerCase();
    if (context === 'branding' || context === 'spatial') {
      return filterFrameworkData(frameworkData, context as 'branding' | 'spatial');
    }
    return frameworkData;
  }, [frameworkData, data.projectType]);

  // Generate mandate meanings when purpose is defined
  useEffect(() => {
    const generateMeanings = async () => {
      if (!data.purpose.statement || filteredFrameworkData.length === 0 || isGeneratingMeanings) return;

      // Only generate if we don't have meanings yet or if the purpose significantly changed
      // For simplicity, just check if we have any meanings
      if (data.mandateMeanings && Object.keys(data.mandateMeanings).length > 0) return;

      setIsGeneratingMeanings(true);
      try {
        // Collect all unique mandates and principle names from filtered framework data
        const allItems = new Set<string>();
        filteredFrameworkData.forEach(cat => {
          cat.principles.forEach((p: any) => {
            allItems.add(p.name);
            p.mandates.forEach((m: string) => allItems.add(m));
          });
        });

        const itemsList = Array.from(allItems);
        // Split into chunks of 10 to avoid prompt size limits
        const chunks = [];
        for (let i = 0; i < itemsList.length; i += 10) {
          chunks.push(itemsList.slice(i, i + 10));
        }

        let combinedMeanings = {};
        for (const chunk of chunks) {
          const meanings = await generateMandateMeanings(chunk, data.purpose.statement);
          combinedMeanings = { ...combinedMeanings, ...meanings };
          // Add a delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 5000));
        }

        updateData('mandateMeanings', combinedMeanings);
      } catch (error) {
        console.error('Failed to generate mandate meanings:', error);
      } finally {
        setIsGeneratingMeanings(false);
      }
    };

    generateMeanings();
  }, [data.purpose.statement, filteredFrameworkData]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingMessageIndex(0);
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % LOADING_PHRASES.length);
      }, 6000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        try {
          const selected = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(selected);
        } catch (err) {
          console.error("Error checking API key:", err);
          setHasApiKey(false);
        }
      } else {
        // If not in AI Studio environment (e.g. local dev), assume key is in .env
        setHasApiKey(true);
      }
    };
    checkKey();
  }, []);

  const handleConnectAI = async () => {
    if (window.aistudio?.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setHasApiKey(true); // Proceed to app after triggering
      } catch (err) {
        console.error("Error opening key selection:", err);
      }
    }
  };

  useEffect(() => {
    localStorage.setItem('lokus_currentStep', JSON.stringify(currentStep));
    localStorage.setItem('lokus_data', JSON.stringify(data));
    localStorage.setItem('lokus_aiData', JSON.stringify(aiData));
    localStorage.setItem('lokus_aiSuggestedPrinciples', JSON.stringify(aiSuggestedPrinciples));
  }, [currentStep, data, aiData, aiSuggestedPrinciples]);

  const handleExportPDF = async () => {
    if (currentStep !== AppStep.SUMMARY) {
      setCurrentStep(AppStep.SUMMARY);
      // Wait for navigation
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    const element = document.getElementById('summary-content');
    if (!element) {
      console.error("Summary content not found.");
      return;
    }

    // Add a temporary class to ensure it's styled correctly for PDF
    element.classList.add('pdf-exporting');

    try {
      // Wait for styles to apply
      await new Promise(resolve => setTimeout(resolve, 500));

      // Robust way to get html2pdf function
      let h2p: any = html2pdf;
      if (typeof h2p !== 'function' && (h2p as any).default) {
        h2p = (h2p as any).default;
      }

      if (typeof h2p !== 'function') {
        throw new Error('html2pdf library not loaded correctly');
      }

      const opt = {
        margin: 10,
        filename: `${data.projectName || 'Project'}_Summary.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          letterRendering: true,
          windowWidth: 1200 // Use a wider window for rendering then scale down
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] }
      };

      await h2p().set(opt).from(element).save();
    } catch (error) {
      console.error("PDF Export failed:", error);
      // Fallback to print if library fails
      window.print();
    } finally {
      element.classList.remove('pdf-exporting');
    }
  };

  const handleResetProject = () => {
    // 1. Clear Local Storage
    localStorage.removeItem('lokus_currentStep');
    localStorage.removeItem('lokus_data');
    localStorage.removeItem('lokus_aiData');
    localStorage.removeItem('lokus_aiSuggestedPrinciples');

    // 2. Reset Data States
    setCurrentStep(AppStep.BRIEF);
    setData(getInitialData());
    setAiData(getInitialData());
    setAiSuggestedPrinciples([]);

    // 3. Reset UI/Secondary States
    setApiError(null);
    setIsLoading(false);
    setPurposeTab('questions');
    setPurposeSubTab('intent');
    setIsMindMapFullscreen(false);
    setMindMapZoom(1);

    // 4. Clear File Input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSaveToLibrary = () => {
    if (!data.projectName) {
      alert('Please enter a project name before saving.');
      return;
    }

    // Find if it already exists to keep the same ID
    const existingLocal = savedProjects.find(p => p.name === data.projectName);
    const existingShared = sharedProjects.find(p => p.name === data.projectName);
    const projectId = existingLocal?.id || existingShared?.id || Date.now().toString();
    const newProject: SavedProject = {
      id: projectId || Date.now().toString(),
      name: data.projectName || 'Untitled Project',
      type: data.projectType || 'branding',
      date: new Date().toLocaleDateString(),
      updatedAt: new Date().toISOString(),
      data: { ...data },
      aiData: aiData ? { ...aiData } : undefined,
      aiSuggestedPrinciples: [...aiSuggestedPrinciples]
    };

    // Save locally for persistence across server restarts
    setSavedProjects(prev => {
      const existingIndex = prev.findIndex(p => p.name === data.projectName);
      let updated;
      if (existingIndex >= 0) {
        updated = [...prev];
        updated[existingIndex] = newProject;
      } else {
        updated = [...prev, newProject];
      }
      localStorage.setItem('lokus_savedProjects', JSON.stringify(updated));
      return updated;
    });

    // Save to shared library (visible to everyone)
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'SAVE_PROJECT',
        project: newProject
      }));
    }

    alert('Project saved and shared with all users!');
  };

  const handleLoadProject = (project: SavedProject) => {
    setData(project.data);
    setAiData(project.data);
    setCurrentStep(AppStep.SUMMARY);
    setIsLibraryOpen(false);
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const project = [...sharedProjects, ...savedProjects].find(p => p.id === id);
    if (project) {
      setProjectToDelete(project);
    }
  };

  const confirmDeleteProject = () => {
    if (!projectToDelete) return;

    const { id, name: projectName } = projectToDelete;
    console.log("Confirming deletion for project ID:", id, "Name:", projectName);

    // Delete from shared library
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      console.log("Sending DELETE_PROJECT message to server");
      socketRef.current.send(JSON.stringify({
        type: 'DELETE_PROJECT',
        id: id,
        name: projectName
      }));
    } else {
      console.warn("Socket not open, cannot send delete message. Socket state:", socketRef.current?.readyState);
    }

    // Also delete from local storage if it exists there
    setSavedProjects(prev => {
      const updated = prev.filter(p => p.id !== id && p.name !== projectName);
      localStorage.setItem('lokus_savedProjects', JSON.stringify(updated));
      return updated;
    });

    // Update local state immediately for better UX
    setSharedProjects(prev => prev.filter(p => p.id !== id && p.name !== projectName));

    setProjectToDelete(null);
  };

  // Effect to handle AI principle suggestions and auto-selection
  useEffect(() => {
    if (currentStep === AppStep.PRINCIPLES && data.purpose.statement && !isLoading) {
      const performAutoSelection = (suggestions: typeof aiSuggestedPrinciples) => {
        setData(prev => {
          const newPrinciplesData = [...prev.principlesData];
          const newSelectedDrivers = [...prev.selectedDrivers];
          let changed = false;

          suggestions.forEach(sug => {
            // Check if already selected (by name and category logic)
            const isAlreadySelected = newPrinciplesData.some(p => p.name === sug.name);

            if (!isAlreadySelected) {
              const categoryData = filteredFrameworkData.find(cat =>
                cat.principles.some(p => p.name === sug.name)
              );
              const category = categoryData ? categoryData.category : 'General';
              const principle = categoryData?.principles.find(p => p.name === sug.name);

              if (principle) {
                newPrinciplesData.push({
                  ...principle,
                  category,
                  id: `${category}-${principle.name}-${Date.now()}`,
                  selectedDriver: sug.suggestedDrivers?.[0]?.name || '',
                  whatToDo: sug.suggestedDrivers?.[0]?.whatToDo || '',
                  whatToAvoid: sug.suggestedDrivers?.[0]?.whatToAvoid || '',
                  reason: sug.reason
                });
                changed = true;

                if (sug.suggestedDrivers) {
                  sug.suggestedDrivers.forEach(d => {
                    if (!newSelectedDrivers.includes(d.name)) {
                      newSelectedDrivers.push(d.name);
                      changed = true;
                    }
                  });
                }
              }
            }
          });

          return changed ? {
            ...prev,
            principlesData: newPrinciplesData,
            selectedDrivers: newSelectedDrivers
          } : prev;
        });
      };

      if (aiSuggestedPrinciples.length === 0 && !hasFailedSuggestions) {
        const fetchSuggestions = async () => {
          try {
            const principlesResult = await suggestPrinciples(data, filteredFrameworkData);
            if (principlesResult && principlesResult.suggestedPrinciples) {
              const suggestions = principlesResult.suggestedPrinciples;
              setAiSuggestedPrinciples(suggestions);
              setHasFailedSuggestions(false);
              lastFetchParamsRef.current = JSON.stringify({
                purpose: data.purpose.statement,
                scope: data.scopeStakeBoundaries,
                visuals: data.visualConstraints
              });
              performAutoSelection(suggestions);
            }
          } catch (err) {
            console.error("Failed to suggest principles on step load:", err);
            setHasFailedSuggestions(true);
            handleError(err);
          }
        };
        fetchSuggestions();
      } else {
        // AI suggestions already exist (from Stage 3), but might not be selected yet
        performAutoSelection(aiSuggestedPrinciples);
      }
    }
  }, [currentStep, data.purpose.statement, aiSuggestedPrinciples, isLoading, hasFailedSuggestions]);

  // Clear AI suggestions if meaningful parameters change, ensuring fresh suggestions are fetched on step 6
  useEffect(() => {
    const currentParams = JSON.stringify({
      purpose: data.purpose.statement,
      scope: data.scopeStakeBoundaries,
      visuals: data.visualConstraints
    });

    // Only clear if we actually have suggestions and the parameters are different from what we used to fetch them
    if (currentParams !== lastFetchParamsRef.current) {
      if (aiSuggestedPrinciples.length > 0) {
        setAiSuggestedPrinciples([]);
      }
      setHasFailedSuggestions(false);
    }
  }, [data.purpose.statement, data.scopeStakeBoundaries, data.visualConstraints]);

  useEffect(() => {
    if (currentStep === AppStep.DECODE && (!data.decodedBrief.keyInsights || !data.decodedBrief.strategicImperatives)) {
      updateData('decodedBrief', aiData.decodedBrief);
    }
  }, [currentStep]);

  const handleError = (e: any) => {
    setIsLoading(false);
    const errorMessage = e.message || (typeof e === 'object' ? JSON.stringify(e) : String(e));
    const isRateLimit = errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED');
    const isKeyError = errorMessage.includes('Requested entity was not found');

    setApiError({
      message: errorMessage || 'An unknown error occurred.',
      isRateLimit
    });

    if (isKeyError) {
      setHasApiKey(false);
    }
  };

  const handleRemovePrinciple = (id: string) => {
    setData(prev => ({
      ...prev,
      principlesData: prev.principlesData.filter(p => p.id !== id)
    }));
  };

  const handleUpdateMandateField = (id: string, field: 'whatToDo' | 'whatToAvoid' | 'selectedDriver', value: string) => {
    setData(prev => ({
      ...prev,
      principlesData: prev.principlesData.map(p =>
        p.id === id ? { ...p, [field]: value } : p
      )
    }));
  };

  const updateData = (section: keyof Omit<ProjectData, 'projectType' | 'rawBrief'>, fields: any) => {
    setData(prev => ({
      ...prev,
      [section]: { ...(prev[section] as any), ...fields }
    }));
  };

  const updateScopeStakeBoundaries = (fields: Partial<ProjectData['scopeStakeBoundaries']>) => {
    setData(prev => ({
      ...prev,
      scopeStakeBoundaries: { ...prev.scopeStakeBoundaries, ...fields }
    }));
  };

  const updateVisualConstraints = (fields: Partial<ProjectData['visualConstraints']>) => {
    setData(prev => ({
      ...prev,
      visualConstraints: { ...prev.visualConstraints, ...fields }
    }));
  };

  const handleSelectPrinciple = (principle: Principle, category: string) => {
    setData(prev => {
      const isSelected = prev.principlesData.some(p => p.name === principle.name && p.category === category);
      const mandates = principle.mandates || [];

      if (isSelected) {
        // Deselecting the principle
        return {
          ...prev,
          principlesData: prev.principlesData.filter(p => !(p.name === principle.name && p.category === category)),
          selectedDrivers: prev.selectedDrivers.filter(d => !mandates.includes(d))
        };
      } else {
        // Selecting the principle
        const principleToAdd: SelectedPrinciple = {
          ...principle,
          category,
          id: `${category}-${principle.name}-${Date.now()}`,
          selectedDriver: '',
          whatToDo: '',
          whatToAvoid: ''
        };

        // Check if this principle is suggested by AI
        const suggestedPrinciple = aiSuggestedPrinciples.find(sp => sp.name === principle.name);
        let newSelectedDrivers = [...prev.selectedDrivers];

        if (suggestedPrinciple && suggestedPrinciple.suggestedDrivers) {
          const driverNames = suggestedPrinciple.suggestedDrivers.map(d => d.name);
          // Add suggested drivers if they are valid mandates for this principle
          const validDrivers = driverNames.filter(d => mandates.includes(d));
          // Use the first valid suggested driver by default
          if (validDrivers.length > 0) {
            principleToAdd.selectedDriver = validDrivers[0];
            const matchingSuggested = suggestedPrinciple.suggestedDrivers.find(d => d.name === validDrivers[0]);
            if (matchingSuggested) {
              principleToAdd.whatToDo = matchingSuggested.whatToDo;
              principleToAdd.whatToAvoid = matchingSuggested.whatToAvoid;
            }
          }
          // Add only if not already selected
          validDrivers.forEach(d => {
            if (!newSelectedDrivers.includes(d)) {
              newSelectedDrivers.push(d);
            }
          });
        }

        return {
          ...prev,
          principlesData: [...prev.principlesData, principleToAdd],
          selectedDrivers: newSelectedDrivers
        };
      }
    });
  };

  const isPrincipleSelected = (principleName: string) => {
    return data.principlesData?.some(p => p.name === principleName);
  }

  const isAnyPrincipleSelectedInCategory = (categoryName: string) => {
    return data.principlesData?.some(p => p.category === categoryName);
  }

  const isAnyPrincipleSelectedInGroup = (groupName: string) => {
    const group = PRINCIPLE_GROUPS.find(g => g.name === groupName);
    if (!group) return false;
    const categoriesInGroup = group.categories;
    return data.principlesData?.some(p => categoriesInGroup.includes(p.category));
  }

  const handleSelectAll = (select: boolean) => {
    setData(prev => {
      if (!select) {
        return {
          ...prev,
          principlesData: [],
          selectedDrivers: []
        };
      } else {
        const allPrinciples: SelectedPrinciple[] = [];
        const allMandates = new Set<string>();

        PRINCIPLE_GROUPS.forEach(group => {
          group.categories.forEach(categoryName => {
            const categoryData = filteredFrameworkData.find(c => c.category === categoryName);
            if (categoryData) {
              categoryData.principles.forEach(principle => {
                allPrinciples.push({
                  ...principle,
                  category: categoryName,
                  id: `${categoryName}-${principle.name}`,
                  selectedDriver: '',
                  whatToDo: '',
                  whatToAvoid: ''
                });
                principle.mandates.forEach(mandate => allMandates.add(mandate));
              });
            }
          });
        });

        return {
          ...prev,
          principlesData: allPrinciples,
          selectedDrivers: Array.from(allMandates)
        };
      }
    });
  };

  const handleSelectGroup = (groupName: string) => {
    const group = PRINCIPLE_GROUPS.find(g => g.name === groupName);
    if (!group) return;

    const categoriesInGroup = group.categories;
    const principlesInGroup = categoriesInGroup.flatMap(catName => filteredFrameworkData.find(c => c.category === catName)?.principles || []);
    const principleNamesInGroup = principlesInGroup.map(p => p.name);

    setData(prev => {
      const isAnySelected = prev.principlesData?.some(p => principleNamesInGroup.includes(p.name));

      if (isAnySelected) {
        // Deselect all principles and their mandates in this group
        const mandatesToDeselect = principlesInGroup.flatMap(p => p.mandates || []);
        return {
          ...prev,
          principlesData: prev.principlesData.filter(p => !principleNamesInGroup.includes(p.name)),
          selectedDrivers: prev.selectedDrivers.filter(d => !mandatesToDeselect.includes(d))
        };
      } else {
        // Select all principles and their mandates in this group
        const principlesToAdd = principlesInGroup.map(p => {
          const category = categoriesInGroup.find(catName => {
            const cat = filteredFrameworkData.find(c => c.category === catName);
            return cat?.principles?.some(fp => fp.name === p.name);
          });
          return {
            ...p,
            category: category || '',
            id: `${category || 'unknown'}-${p.name}`,
            selectedDriver: '',
            whatToDo: '',
            whatToAvoid: ''
          };
        });
        const mandatesToAdd = principlesInGroup.flatMap(p => p.mandates || []);
        return {
          ...prev,
          principlesData: [...prev.principlesData, ...principlesToAdd],
          selectedDrivers: [...new Set([...prev.selectedDrivers, ...mandatesToAdd])]
        };
      }
    });
  };

  const handleSelectCategory = (categoryName: string) => {
    setData(prev => {
      const principlesInCategory = filteredFrameworkData.find(c => c.category === categoryName)?.principles || [];
      const principleNamesInCategory = principlesInCategory.map(p => p.name);

      const isAnySelected = prev.principlesData?.some(p => principleNamesInCategory.includes(p.name));

      if (isAnySelected) {
        // Deselect all principles and their mandates in this category
        const mandatesToDeselect = principlesInCategory.flatMap(p => p.mandates || []);
        return {
          ...prev,
          principlesData: prev.principlesData.filter(p => !principleNamesInCategory.includes(p.name)),
          selectedDrivers: prev.selectedDrivers.filter(d => !mandatesToDeselect.includes(d))
        };
      } else {
        // Select all principles and their mandates in this category
        const principlesToAdd = principlesInCategory.map(p => ({
          ...p,
          category: categoryName,
          id: `${categoryName}-${p.name}`,
          mandate: ''
        }));
        const mandatesToAdd = principlesInCategory.flatMap(p => p.mandates || []);
        return {
          ...prev,
          principlesData: [...prev.principlesData, ...principlesToAdd],
          selectedDrivers: [...new Set([...prev.selectedDrivers, ...mandatesToAdd])]
        };
      }
    });
  };

  const handleSelectDriver = (driverName: string) => {
    setData(prev => {
      const isSelected = prev.selectedDrivers.includes(driverName);
      if (isSelected) {
        return {
          ...prev,
          selectedDrivers: prev.selectedDrivers.filter(d => d !== driverName)
        };
      } else {
        return {
          ...prev,
          selectedDrivers: [...prev.selectedDrivers, driverName]
        };
      }
    });
  };

  const handleFinalizeSummary = async () => {
    setIsLoading(true);
    setApiError(null);
    try {

      const [visualResult, insightsResult] = await Promise.all([
        generateVisualSummary(data),
        generateFinalInsights(data)
      ]);

      setData(prev => ({
        ...prev,
        visualSummary: visualResult.visualSummary,
        finalInsights: insightsResult
      }));
      setCurrentStep(AppStep.SUMMARY);
    } catch (e) {
      handleError(e);
      setCurrentStep(AppStep.SUMMARY);
    } finally {
      setIsLoading(false);
    }
  };

  const goToStep = (step: AppStep) => {
    setCurrentStep(step);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type === 'application/pdf') {
        try {
          setIsLoading(true);
          const text = await extractTextFromPdf(file);
          setData(prev => ({ ...prev, rawBrief: text }));
        } catch (error) {
          console.error("Error extracting PDF text:", error);
          alert("Failed to extract text from PDF. Please try copying and pasting the text manually.");
        } finally {
          setIsLoading(false);
        }
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          setData(prev => ({ ...prev, rawBrief: event.target?.result as string }));
        };
        reader.readAsText(file);
      }
    }
  };

  const handleDeconstructBrief = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const result = await extractBriefData(data.rawBrief);
      console.log("[DEBUG: App.tsx] AI extraction successful. Result:", result);
      console.log("[DEBUG: Entropy Index] Parameters:", {
        intentClarity: result.entropyMetrics?.intentClarity,
        briefDivergence: result.entropyMetrics?.briefDivergence,
        constraintRigidity: result.entropyMetrics?.constraintRigidity,
        riskExposure: result.entropyMetrics?.riskExposure,
        overallEntropy: result.entropyMetrics?.overallEntropy
      });

      setAiData(prev => ({
        ...prev,
        saidBrief: result.saidBrief,
        unsaidBrief: result.unsaidBrief,
        decodedBrief: result.decodedBrief,
        purpose: {
          ...prev.purpose,
          ...result.purpose
        },
        scopeStakeBoundaries: result.scopeStakeBoundaries,
        visualConstraints: result.visualConstraints,
        entropyMetrics: result.entropyMetrics
      }));

      setData(prev => ({
        ...prev,
        entropyMetrics: result.entropyMetrics
      }));

      setCurrentStep(AppStep.DECODE);
    } catch (e) {
      console.error("[ERROR: Deconstruction Failed]", e);
      handleError(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyBriefAnalysis = () => {
    setData(prev => ({
      ...prev,
      saidBrief: { ...aiData.saidBrief },
      unsaidBrief: { ...aiData.unsaidBrief }
    }));
  };

  const handleApplyParameters = () => {
    setData(prev => ({
      ...prev,
      scopeStakeBoundaries: { ...aiData.scopeStakeBoundaries }
    }));
  };

  const handleGeneratePurpose = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const result = await generatePurpose(data);

      setData(prev => ({
        ...prev,
        purpose: {
          ...prev.purpose,
          statement: result.purposeStatement
        }
      }));

      try {
        const principlesResult = await suggestPrinciples(
          { ...data, purpose: { ...data.purpose, statement: result.purposeStatement } },
          filteredFrameworkData
        );
        if (principlesResult && principlesResult.suggestedPrinciples) {
          setAiSuggestedPrinciples(principlesResult.suggestedPrinciples);
          lastFetchParamsRef.current = JSON.stringify({
            purpose: result.purposeStatement,
            scope: data.scopeStakeBoundaries,
            visuals: data.visualConstraints
          });
        }
      } catch (err) {
        console.error("Failed to suggest principles:", err);
        handleError(err);
      }

      setPurposeTab('analysis');
    } catch (e) {
      handleError(e);
    } finally {
      setIsLoading(false);
    }
  };

  const renderWorkflowContent = () => {
    switch (currentStep) {
      case AppStep.BRIEF:
        return (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 py-10">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
               ENTROPY CONTROLLED
            </h2>

            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-[3] relative flex items-center">
                   <input
                    type="text"
                    value={data.projectName || ''}
                    onChange={(e) => setData(prev => ({ ...prev, projectName: e.target.value }))}
                    placeholder="Project Name"
                    className="w-full p-3.5 pr-10 rounded-3xl border border-[#999999] bg-[#F5F5F5] dark:bg-[#F5F5F5] text-[#2D2D2D] dark:text-[#2D2D2D] placeholder:text-[#999999] font-sans text-sm focus:outline-none focus:ring-1 focus:ring-[#EE7623]"
                  />
                  <div className="absolute right-4">
                    <Tooltip text="Enter a clear, descriptive name for your project.">
                      <Info className="w-4 h-4 text-gray-400 hover:text-[#EE7623] cursor-help" />
                    </Tooltip>
                  </div>
                </div>
                <button
                  onClick={() => setData(prev => ({ ...prev, projectType: 'branding' }))}
                  className={`flex-1 py-1.5 px-6 rounded-3xl border transition-all text-[11px] font-bold uppercase tracking-widest ${data.projectType === 'branding' ? 'border-[#EE7623] text-[#EE7623] bg-transparent' : 'border-[#999999] text-[#999999] bg-transparent'}`}
                >
                  Branding
                </button>
                <button
                  onClick={() => setData(prev => ({ ...prev, projectType: 'spatial' }))}
                  className={`flex-1 py-1.5 px-6 rounded-3xl border transition-all text-[11px] font-bold uppercase tracking-widest ${data.projectType === 'spatial' ? 'border-[#EE7623] text-[#EE7623] bg-transparent' : 'border-[#999999] text-[#999999] bg-transparent'}`}
                >
                  Spatial
                </button>
              </div>

              <div className="relative group">
                <StrategicInput 
                  label="Project Brief"
                  value={data.rawBrief || ''}
                  onChange={(e) => setData(prev => ({ ...prev, rawBrief: e.target.value }))}
                  placeholder="Paste the full project brief or description here..."
                  tooltip="Include as much detail as possible about goals, constraints, and context. The more detail you provide, the better the AI deconstruction."
                  rows={20}
                  className="!rounded-[32px] !p-8"
                />
                <button
                   onClick={() => fileInputRef.current?.click()}
                   className="absolute top-7 right-14 text-[10px] font-bold uppercase tracking-widest text-[#EE7623] hover:scale-110 transition-all p-2 bg-white rounded-full border border-orange-100 shadow-sm"
                   title="Upload File"
                >
                   <Download className="w-4 h-4" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".txt,.md,.doc,.docx,.pdf"
                />
              </div>

              <button
                disabled={!data.rawBrief || isLoading}
                onClick={handleDeconstructBrief}
                className="w-full py-2.5 bg-[#424242] hover:bg-[#333333] text-white rounded-xl font-sans font-medium text-xs tracking-wider transition-all flex items-center justify-center gap-1.5 group shadow-sm active:scale-[0.99]"
              >
                {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <span className="uppercase text-[11px]">Deconstruct Brief</span>}
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </button>

               <div className="w-full min-h-[400px] border border-[#999999] rounded-3xl bg-[#F5F5F5] overflow-hidden flex flex-col">
                 <div className="p-6 border-b border-gray-200">
                   <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#2D2D2D] flex items-center gap-2">
                     <FolderOpen className="w-4 h-4 text-[#EE7623]" />
                     PROJECT LIBRARY
                   </h3>
                 </div>
                 <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                   {savedProjects.length > 0 ? (
                     <div className="grid grid-cols-1 gap-3">
                       {savedProjects.map((project) => (
                         <div 
                           key={project.id}
                           onClick={() => {
                             setData(project.data);
                             setAiData(project.aiData || getInitialData());
                             setAiSuggestedPrinciples(project.aiSuggestedPrinciples || []);
                             setCurrentStep(AppStep.SUMMARY);
                           }}
                           className="group p-4 border border-[#999999] rounded-2xl hover:border-[#EE7623] hover:shadow-md transition-all cursor-pointer flex justify-between items-center bg-white"
                         >
                           <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-[#F5F5F5] rounded-xl flex items-center justify-center text-[#EE7623]">
                               <FileText className="w-5 h-5" />
                             </div>
                             <div>
                               <h3 className="font-bold text-sm text-[#2D2D2D] group-hover:text-[#EE7623] transition-colors">{project.name}</h3>
                               <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{project.type} • {project.date}</p>
                             </div>
                           </div>
                           <button 
                             onClick={(e) => {
                               e.stopPropagation();
                               setProjectToDelete(project);
                             }}
                             className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                           >
                             <Trash2 className="w-4 h-4" />
                           </button>
                         </div>
                       ))}
                     </div>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-2 opacity-50">
                       <FolderOpen className="w-8 h-8" />
                       <p className="text-[10px] font-bold uppercase tracking-widest">Library is empty</p>
                     </div>
                   )}
                 </div>
               </div>
            </div>
          </div>
        );
      case AppStep.DECODE:
        return (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 py-10">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
              BRIEF DECONSTRUCTION
            </h2>

            <div className="grid grid-cols-2 gap-8">
              {/* SAID BRIEF Column */}
              <div className="space-y-6">
                <h3 className="text-sm font-bold tracking-widest uppercase text-[#2D2D2D] dark:text-hw-text border-b border-[#CCCCCC] pb-2 flex items-center gap-2">
                   Said Brief
                   <Tooltip text="Explicitly stated information in the project brief.">
                     <Info className="w-3.5 h-3.5 text-gray-400 hover:text-[#EE7623] cursor-help" />
                   </Tooltip>
                 </h3>
                {[
                  { label: "Q1. Explicit Asks", key: "explicitAsks", placeholder: "What is explicitly asked?", tooltip: "List specific requirements directly stated by the client in the document." },
                  { label: "Q2. Deliverables", key: "deliverables", placeholder: "What deliverables are expected?", tooltip: "Specify the tangible outputs expected (e.g., logo, furniture, layout diagrams)." },
                  { label: "Q3. Keywords", key: "emphasisedWords", placeholder: "Keywords/Emphasised words?", tooltip: "Identify recurring keywords or concepts that the client focused on during discussions." },
                  { label: "Q4. Constraints", key: "constraints", placeholder: "Explicit constraints?", tooltip: "Detail any hard limits mentioned, such as budget, timeline, or mandatory inclusions." }
                ].map((q, idx) => (
                  <StrategicInput 
                    key={idx}
                    label={q.label}
                    value={(data.saidBrief as any)[q.key] || ''}
                    onChange={(e) => updateData('saidBrief', { [q.key]: e.target.value })}
                    placeholder={q.placeholder}
                    tooltip={q.tooltip}
                    className="flex-1"
                  />
                ))}
              </div>

              {/* UNSAID BRIEF Column */}
              <div className="space-y-6">
                <h3 className="text-sm font-bold tracking-widest uppercase text-[#2D2D2D] dark:text-hw-text border-b border-[#CCCCCC] pb-2 flex items-center gap-2">
                   Unsaid Brief
                   <Tooltip text="Implicit information, fears, and underlying desires discovered between the lines.">
                     <Info className="w-3.5 h-3.5 text-gray-400 hover:text-[#EE7623] cursor-help" />
                   </Tooltip>
                 </h3>
                {[
                  { label: "Q1. Client Emphasis", key: "clientEmphases", placeholder: "What is the client emphasizing?", tooltip: "Note what the client seems most passionate or concerned about, even if not explicitly required." },
                  { label: "Q2. Problem vs Opportunity", key: "problemVsOpportunity", placeholder: "Problem vs Opportunity?", tooltip: "Is the client trying to fix a failure (problem) or achieve a new vision (opportunity)?" },
                  { label: "Q3. Avoided Topics", key: "avoidedTopics", placeholder: "What is being avoided/softened?", tooltip: "Identify subjects the client mentions briefly or completely ignores." },
                  { label: "Q4. Implied Fears", key: "impliedFears", placeholder: "Implied fears or past failures?", tooltip: "What underlying concerns or past bad experiences might be driving the client's current requests?" }
                ].map((q, idx) => (
                  <StrategicInput 
                    key={idx}
                    label={q.label}
                    value={(data.unsaidBrief as any)[q.key] || ''}
                    onChange={(e) => updateData('unsaidBrief', { [q.key]: e.target.value })}
                    placeholder={q.placeholder}
                    tooltip={q.tooltip}
                    className="flex-1"
                  />
                ))}
              </div>
            </div>

            {/* AI STRATEGIC DIAGNOSTIC SECTION */}
            {data.entropyMetrics && (
              <div className="bg-white dark:bg-white border border-[#999999] rounded-[32px] p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center border border-orange-100 shadow-sm">
                      <Zap className="w-5 h-5 text-[#f36b24] fill-[#f36b24]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold tracking-widest uppercase text-[#2D2D2D]">AI Strategic Diagnostic</h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Reasoning behind the Entropy Index and project stability</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Overall Entropy</p>
                    <p className="text-3xl font-bold tracking-tight text-[#f36b24] leading-none">
                      {data.entropyMetrics.overallEntropy || 0}%
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Strategic Recommendation */}
                  <div className="bg-[#EBF5FF] border border-[#3B82F6] rounded-2xl p-6 space-y-3">
                    <div className="flex items-center gap-2">
                       <AlertTriangle className="w-4 h-4 text-[#3B82F6]" />
                       <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#3B82F6]">Strategic Recommendation</h4>
                    </div>
                    <p className="text-[11px] font-bold text-[#1E40AF] leading-relaxed uppercase tracking-wide">
                      {data.entropyMetrics.strategicRecommendation || "Proceed with caution. Analyze markers of system complexity."}
                    </p>
                  </div>

                  {/* AI Reasoning Actions */}
                  <div className="bg-[#FFF9F5] border border-[#FDE68A] rounded-2xl p-6 space-y-4">
                    <div className="space-y-1">
                       <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f36b24]">AI Reasoning Actions</h4>
                       <p className="text-[10px] text-gray-500 leading-relaxed italic">
                         Apply suggestions to pre-fill your workspace.
                       </p>
                    </div>
                    <div className="flex gap-3">
                      <button 
                        onClick={handleApplyBriefAnalysis}
                        className="flex-1 py-2 px-3 border border-[#f36b24] rounded-xl text-[9px] font-bold uppercase tracking-widest text-[#f36b24] hover:bg-[#ffe0ce] transition-all flex items-center justify-center gap-1.5"
                      >
                         <RefreshCw className="w-3 h-3" />
                         Apply Brief Analysis
                      </button>
                      <button 
                        onClick={handleApplyParameters}
                        className="flex-1 py-2 px-3 border border-[#f36b24] rounded-xl text-[9px] font-bold uppercase tracking-widest text-[#f36b24] hover:bg-[#ffe0ce] transition-all flex items-center justify-center gap-1.5"
                      >
                         <RefreshCw className="w-3 h-3" />
                         Apply Parameters
                      </button>
                    </div>
                  </div>
                </div>

                {/* Diagnostic Reasoning Table */}
                <div className="space-y-4 pt-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Diagnostic Reasoning</h4>
                  <div className="overflow-hidden border-t border-[#CCCCCC]">
                    <div className="flex py-4 text-[9px] font-bold uppercase tracking-widest text-gray-400">
                       <div className="w-[180px]">Parameter</div>
                       <div className="w-[80px]">Score</div>
                       <div className="flex-1">Reasoning</div>
                    </div>
                    
                    {[
                      { label: "Intent Clarity", value: data.entropyMetrics.intentClarity, reasoning: data.entropyMetrics.parameterReasonings?.intentClarity || "Clear definition of core project goals." },
                      { label: "Stakeholder Alignment", value: data.entropyMetrics.stakeholderAlignment, reasoning: data.entropyMetrics.parameterReasonings?.stakeholderAlignment || "Managed alignment across multiple entities." },
                      { label: "Constraint Rigidity", value: data.entropyMetrics.constraintRigidity, reasoning: data.entropyMetrics.parameterReasonings?.constraintRigidity || "Defined timeline and budget adherence." },
                      { label: "System Complexity", value: data.entropyMetrics.systemComplexity, reasoning: data.entropyMetrics.parameterReasonings?.systemComplexity || "Structural and technical depth requirement." },
                      { label: "Risk Exposure", value: data.entropyMetrics.riskExposure, reasoning: data.entropyMetrics.parameterReasonings?.riskExposure || "Mitigation plan for public and technical visibility." },
                    ].map((row, i) => (
                      <div key={i} className="flex py-4 border-t border-[#F0F0F0] items-center text-[10px] font-medium text-[#2D2D2D]">
                         <div className="w-[180px] font-bold uppercase tracking-wide">{row.label}</div>
                         <div className="w-[80px] font-bold text-[#f36b24]">{row.value || 0}/100</div>
                         <div className="flex-1 text-[#424242] leading-relaxed italic">{row.reasoning}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-8">
              <button
                onClick={() => setCurrentStep(AppStep.BRIEF)}
                className="flex-none px-12 py-2.5 border border-[#999999] bg-white rounded-xl text-[#EE7623] font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Back
              </button>
              <button
                onClick={() => setCurrentStep(AppStep.PURPOSE)}
                className="flex-1 py-2.5 bg-[#424242] text-white rounded-xl font-medium text-xs tracking-wider hover:bg-[#333333] transition-all flex items-center justify-center gap-1.5 active:scale-[0.99]"
              >
                <span className="uppercase text-[11px]">Define the Purpose</span>
                <span>→</span>
              </button>
            </div>
          </div>
        );

      case AppStep.PURPOSE:
        return (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 py-10">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
              DEFINING THE PURPOSE
            </h2>

            <div className="bg-white dark:bg-white rounded-3xl border border-[#999999] overflow-hidden shadow-sm">
              <div className="flex border-b border-[#999999]">
                <button
                  onClick={() => setPurposeTab('questions')}
                  className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${purposeTab === 'questions' ? 'bg-[#424242] text-white' : 'bg-[#F5F5F5] text-gray-400 hover:bg-gray-200'}`}
                >
                  Purpose Questions
                </button>
                <button
                  onClick={() => setPurposeTab('analysis')}
                  className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${purposeTab === 'analysis' ? 'bg-[#424242] text-white' : 'bg-[#F5F5F5] text-gray-400 hover:bg-gray-200'}`}
                >
                  Purpose Analysis
                </button>
              </div>

              <div className="p-8">
                {purposeTab === 'questions' ? (
                  <div className="space-y-8">
                    <div className="border-b border-[#CCCCCC] pb-2 flex items-center justify-between">
                       <h3 className="text-sm font-bold tracking-widest uppercase text-[#2D2D2D] flex items-center gap-2">
                         Purpose Intent
                         <Tooltip text="The underlying design intention discovered from deconstruction.">
                           <Info className="w-3.5 h-3.5 text-gray-400 hover:text-[#EE7623] cursor-help" />
                         </Tooltip>
                       </h3>
                    </div>
                    <div className="flex gap-4">
                      <button
                        onClick={() => setPurposeSubTab('intent')}
                        className={`px-8 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${purposeSubTab === 'intent' ? 'bg-orange-50 text-[#EE7623] border-[#EE7623]' : 'text-gray-400 border-[#999999] hover:bg-gray-50'}`}
                      >
                        Intent
                      </button>
                      <button
                        onClick={() => setPurposeSubTab('context')}
                        className={`px-8 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${purposeSubTab === 'context' ? 'bg-orange-50 text-[#EE7623] border-[#EE7623]' : 'text-gray-400 border-[#999999] hover:bg-gray-50'}`}
                      >
                        Context
                      </button>
                    </div>

                    <div className="space-y-6">
                      {(purposeSubTab === 'intent' ? [
                        { label: "Q1. Intervention Necessity", key: "intervention_necessary", placeholder: "Why is intervention necessary?", tooltip: "Explain why design action is required versus doing nothing." },
                        { label: "Q2. Condition to Disrupt", key: "disrupt_condition", placeholder: "What condition to disrupt?", tooltip: "What specific negative state or chaos is this project intended to stop?" },
                        { label: "Q3. Misalignment Definition", key: "misalignment", placeholder: "What counts as misalignment?", tooltip: "Define what would constitute a failure or a step in the wrong direction." },
                        { label: "Q4. Responsibility", key: "responsibility", placeholder: "What is the responsibility?", tooltip: "What is the primary ethical or functional duty of this design?" },
                        { label: "Q5. Unresolved Problems", key: "unresolved_problems", placeholder: "What remains unresolved?", tooltip: "What issues will persist if this project does not succeed?" }
                      ] : [
                        { label: "Q1. Ecosystem Context", key: "exist_within", placeholder: "What does this exist within?", tooltip: "Describe the broader ecosystem or market context this project lives in." },
                        { label: "Q2. Tension/Necessity", key: "tension_necessity", placeholder: "What tension makes this necessary?", tooltip: "What conflicting forces or needs make this project a priority right now?" },
                        { label: "Q3. Affected Parties", key: "affected_parties", placeholder: "Who is affected?", tooltip: "Identify all groups who will be impacted by the presence or absence of this project." },
                        { label: "Q4. Chosen Action", key: "chosen_action", placeholder: "What is the chosen action?", tooltip: "Define the core strategy or physical intervention being proposed." },
                        { label: "Q5. Residual Impact", key: "unresolved_if_absent", placeholder: "What remains unresolved if absent?", tooltip: "What vacuum or problem remains if this project is never implemented?" }
                      ]).map((q, idx) => (
                        <StrategicInput 
                          key={idx}
                          label={q.label}
                          value={(data.purpose as any)[purposeSubTab][q.key] || ''}
                          onChange={(e) => updateData('purpose', { [purposeSubTab]: { ...(data.purpose as any)[purposeSubTab], [q.key]: e.target.value } })}
                          placeholder={q.placeholder}
                          tooltip={q.tooltip}
                          className="flex-1"
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8 animate-in fade-in duration-500">
                    <div className="space-y-2">
                      <StrategicInput 
                        label="Purpose Statement"
                        value={data.purpose.statement}
                        onChange={(e) => updateData('purpose', { statement: e.target.value })}
                        placeholder="Synthesize the core purpose here..."
                        tooltip="This is the central anchor of your project. It should be concise, powerful, and strategic."
                        rows={8}
                        className="text-lg font-medium"
                      />
                    </div>
                    
                    <div className="space-y-6 pt-4">
                      {[
                        { label: "WHY NECESSARY?", key: "whyNecessary", tooltip: "What makes this intervention essential right now?" },
                        { label: "WHY NOW?", key: "whyNow", tooltip: "The temporal urgency of the purpose." },
                        { label: "WHY ALIGNED?", key: "whyAligned", tooltip: "How this purpose aligns with the overarching goals." }
                      ].map((field) => (
                        <div key={field.key} className="flex gap-6 items-start">
                          <div className="w-44 pt-4 shrink-0">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] flex items-center gap-2">
                              {field.label}
                              <Tooltip text={field.tooltip}>
                                <Info className="w-3 h-3 text-gray-400 hover:text-[#EE7623] cursor-help" />
                              </Tooltip>
                            </label>
                          </div>
                          <StrategicInput 
                            label={field.label}
                            value={(data.purpose.validation as any)[field.key] || ''}
                            onChange={(e) => updateData('purpose', { validation: { ...data.purpose.validation, [field.key]: e.target.value } })}
                            tooltip={field.tooltip}
                            className="flex-1"
                            rows={3}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-4 pt-8">
              <button
                onClick={() => setCurrentStep(AppStep.DECODE)}
                className="flex-none px-12 py-2.5 border border-[#999999] bg-white rounded-xl text-[#EE7623] font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Back
              </button>
              <button
                onClick={purposeTab === 'questions' ? handleGeneratePurpose : () => setCurrentStep(AppStep.PARAMETERS)}
                disabled={isLoading}
                className="flex-1 py-2.5 bg-[#424242] text-white rounded-xl font-medium text-xs tracking-wider hover:bg-[#333333] transition-all flex items-center justify-center gap-1.5 active:scale-[0.99] disabled:opacity-50"
              >
                {isLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span className="uppercase text-[11px]">
                    {purposeTab === 'questions' ? 'Synthesise Purpose Statement' : 'Define the Parameters'}
                  </span>
                )}
                {!isLoading && <span>→</span>}
              </button>
            </div>
          </div>
        );

      case AppStep.PARAMETERS:
        return (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 py-10">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
              DEFINING THE PARAMETERS OF SCOPE, BOUNDARY AND STAKE
            </h2>

            {/* Sub-step Navigation Pills */}
            <div className="flex justify-center gap-4 mb-12">
              {(['SCOPE', 'BOUNDARY', 'STAKE'] as const).map((step) => (
                <button
                  key={step}
                  onClick={() => setParameterSubStep(step)}
                  className={`
                    px-12 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border
                    ${parameterSubStep === step
                      ? 'bg-[#424242] text-white border-[#424242]'
                      : 'bg-white text-gray-400 border-[#999999] hover:bg-gray-50'}
                  `}
                >
                  {step}
                </button>
              ))}
            </div>

            <div className="space-y-12 min-h-[500px]">
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold uppercase tracking-widest text-[#EE7623]">
                  {parameterSubStep}
                </h3>
                <p className="text-xs text-gray-500 italic">
                  {parameterSubStep === 'SCOPE' && "(Responsibility — where intervention acts and where it stops.)"}
                  {parameterSubStep === 'BOUNDARY' && "(Non-negotiables — limits that cannot be crossed.)"}
                  {parameterSubStep === 'STAKE' && "(Consequence — who absorbs impact.)"}
                </p>
              </div>

              {(parameterSubStep === 'SCOPE' ? SCOPE_QUESTIONS : parameterSubStep === 'BOUNDARY' ? BOUNDARY_QUESTIONS : STAKE_QUESTIONS).map((q, qIdx) => (
                <div key={q.id} className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] dark:text-hw-text flex items-center gap-2">
                       {qIdx + 1}. {q.label}
                       <Tooltip text={q.tooltip || q.subLabel}>
                         <Info className="w-3 h-3 text-gray-400 hover:text-[#EE7623] cursor-help" />
                       </Tooltip>
                    </p>
                    <p className="text-[10px] italic text-[#999999]">Select upto {q.maxSelect || 3}.</p>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {[...q.options, 'Other'].map((option) => {
                      const selection = (data.scopeStakeBoundaries as any)[q.id] || [];
                      // If it's a string not in q.options, it's the custom "Other" value
                      const customValue = selection.find((o: string) => !q.options.includes(o));
                      const isSelected = option === 'Other' ? !!customValue : selection.includes(option);

                      return (
                        <div key={option} className="h-24">
                          {option === 'Other' && customValue !== undefined ? (
                            <textarea
                              autoFocus
                              value={customValue}
                              onChange={(e) => {
                                const newVal = e.target.value;
                                const current = (data.scopeStakeBoundaries as any)[q.id] || [];
                                const filtered = current.filter((o: string) => q.options.includes(o));
                                updateScopeStakeBoundaries({ [q.id]: [...filtered, newVal] });
                              }}
                              onBlur={(e) => {
                                if (!e.target.value.trim()) {
                                  const current = (data.scopeStakeBoundaries as any)[q.id] || [];
                                  updateScopeStakeBoundaries({ [q.id]: current.filter((o: string) => q.options.includes(o)) });
                                }
                              }}
                              className="w-full h-full p-4 border border-[#EE7623] rounded-2xl bg-orange-50 text-[10px] font-bold uppercase tracking-wider text-[#EE7623] focus:ring-0 resize-none"
                              placeholder="Type custom option..."
                            />
                          ) : (
                            <button
                              onClick={() => {
                                const current = (data.scopeStakeBoundaries as any)[q.id] || [];
                                if (option === 'Other') {
                                  if (!customValue) {
                                    updateScopeStakeBoundaries({ [q.id]: [...current, ''] });
                                  }
                                } else {
                                  if (isSelected) {
                                    updateScopeStakeBoundaries({ [q.id]: current.filter((o: string) => o !== option) });
                                  } else if (current.length < (q.maxSelect || 3)) {
                                    updateScopeStakeBoundaries({ [q.id]: [...current, option] });
                                  }
                                }
                              }}
                              className={`
                                w-full h-full px-4 border rounded-2xl transition-all font-bold text-[10px] uppercase tracking-wider flex items-center justify-center text-center
                                ${isSelected 
                                  ? 'bg-orange-50 border-[#EE7623] text-[#EE7623]' 
                                  : 'bg-[#F5F5F5] border-[#999999] text-[#2D2D2D] hover:bg-gray-100'}
                              `}
                            >
                              {option}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4 pt-12">
              <button
                onClick={() => {
                  if (parameterSubStep === 'STAKE') setParameterSubStep('BOUNDARY');
                  else if (parameterSubStep === 'BOUNDARY') setParameterSubStep('SCOPE');
                  else setCurrentStep(AppStep.PURPOSE);
                }}
                className="flex-none px-12 py-2.5 border border-[#999999] bg-white rounded-xl text-[#EE7623] font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Back
              </button>
              <button
                onClick={() => {
                  if (parameterSubStep === 'SCOPE') setParameterSubStep('BOUNDARY');
                  else if (parameterSubStep === 'BOUNDARY') setParameterSubStep('STAKE');
                  else setCurrentStep(AppStep.PRINCIPLES);
                }}
                className="flex-1 py-2.5 bg-[#424242] text-white rounded-xl font-medium text-xs tracking-wider hover:bg-[#333333] transition-all flex items-center justify-center gap-1.5 active:scale-[0.99]"
              >
                <span className="uppercase text-[11px]">
                  {parameterSubStep === 'STAKE' ? 'Identify the Principles' : 'Next Parameter'}
                </span>
                <span>→</span>
              </button>
            </div>
          </div>
        );

      case AppStep.VISUAL_SYSTEM:
        return (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 py-10">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
              FRAMING THE VISUAL SYSTEM
            </h2>

            <div className="grid grid-cols-2 gap-8">
              <StrategicInput 
                label="Dominant Visual Form" 
                value={data.visualConstraints.dominance}
                onChange={(e) => updateVisualConstraints({ dominance: e.target.value })}
                tooltip="Specify the primary shape, structure, or visual element that should be the most prominent in the design."
                hint="Which visual form naturally commands attention in this project?"
                icon={<Box className="w-5 h-5" />}
                rows={6}
              />
              <StrategicInput 
                label="Material Behaviour" 
                value={data.visualConstraints.materiality}
                onChange={(e) => updateVisualConstraints({ materiality: e.target.value })}
                tooltip="Describe the tactile and physical qualities the project should embody."
                hint="What material qualities feel inseparable from the project?"
                icon={<Layout className="w-5 h-5" />}
                rows={6}
              />
              <StrategicInput 
                label="Immediate Colour Perception" 
                value={data.visualConstraints.color}
                onChange={(e) => updateVisualConstraints({ color: e.target.value })}
                tooltip="Define the first impression that colors should convey."
                hint="What colour relationship or tonal quality should be perceived first?"
                icon={<Palette className="w-5 h-5" />}
                rows={8}
              />
              <div className="row-span-2">
                <StrategicInput 
                  label="Primary Hierarchy of Experience" 
                  value={data.visualConstraints.hierarchy}
                  onChange={(e) => updateVisualConstraints({ hierarchy: e.target.value })}
                  tooltip="Outline the steps and sequence in which a user should discover and interact."
                  hint="What sequence or hierarchy should always remain intact?"
                  icon={<Layers className="w-5 h-5" />}
                  rows={20}
                  className="h-full"
                />
              </div>
              <StrategicInput 
                label="Organising Relationship" 
                value={data.visualConstraints.relationship}
                onChange={(e) => updateVisualConstraints({ relationship: e.target.value })}
                tooltip="Define the core logic that ties all visual or spatial elements together."
                hint="What spatial or visual relationship organises the primary elements?"
                icon={<Grid className="w-5 h-5" />}
                rows={6}
              />
            </div>

            <div className="flex gap-4 pt-12">
              <button
                onClick={() => setCurrentStep(AppStep.PRINCIPLES)}
                className="flex-none px-12 py-2.5 border border-[#999999] bg-white rounded-xl text-[#EE7623] font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Back
              </button>
              <button
                onClick={handleFinalizeSummary}
                className="flex-1 py-2.5 bg-[#424242] text-white rounded-xl font-medium text-xs tracking-wider hover:bg-[#333333] transition-all flex items-center justify-center gap-1.5 active:scale-[0.99]"
              >
                <span className="uppercase text-[11px]">Generate Summary</span>
                <span>→</span>
              </button>
            </div>
          </div>
        );

      case AppStep.PRINCIPLES:
        return (
          <div className="max-w-[1400px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 py-10 px-4 space-y-8">
            <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase mb-12">
              SELECTING THE GUIDING PRINCIPLES
            </h2>

            <div className="flex gap-6 min-h-[750px]">
              {/* Left Pane: Principle Selector Sidebar */}
              <div className="w-[350px] bg-white dark:bg-white rounded-3xl border border-[#999999] p-6 flex flex-col shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] dark:text-hw-text">Active Principles</h3>
                  <span className="text-[10px] text-[#999999]">{data.principlesData.length} Selected</span>
                </div>
                <div className="relative mb-6">
                  <input 
                    type="text" 
                    placeholder="Search" 
                    className="w-full bg-[#F5F5F5] border border-[#999999] rounded-xl px-4 py-2 text-[10px] uppercase font-bold focus:ring-0 focus:border-[#EE7623]" 
                  />
                  <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-[#999999]" />
                </div>
                
                <div className="flex-1 overflow-hidden">
                  <PrinciplesStack
                    purpose={data.purpose.statement || aiData.purpose.statement}
                    aiSuggestedPrinciples={aiSuggestedPrinciples}
                    selectedMandates={data.principlesData}
                    onToggleMandate={handleSelectPrinciple}
                    selectedDrivers={data.selectedDrivers}
                    onSelectDriver={handleSelectDriver}
                    frameworkData={filteredFrameworkData}
                    mandateMeanings={data.mandateMeanings || {}}
                    isSidebarMode={true}
                    activeCategory={activePrincipleCategory}
                    onSelectCategory={setActivePrincipleCategory}
                  />
                </div>
              </div>

              {/* Middle Pane: Grid View */}
              <div className="flex-1 bg-white dark:bg-white rounded-3xl border border-[#999999] overflow-hidden flex flex-col shadow-sm">
                <div className="p-4 border-b border-[#999999] flex justify-between items-center bg-[#F5F5F5]">
                   <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] dark:text-hw-text">
                     {activePrincipleCategory || 'Select a Category'}
                   </h3>
                   <span className="text-[10px] italic text-[#999999]">Select principles to define your operational mandates.</span>
                </div>
                <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
                  <div className="grid grid-cols-2 gap-4">
                    {filteredFrameworkData
                      .find(cat => cat.category === activePrincipleCategory)
                      ?.principles.map((p, idx) => {
                        const isSelected = data.principlesData.some(sm => sm.name === p.name);
                        return (
                          <div 
                            key={idx} 
                            className={`
                              border rounded-2xl p-6 flex flex-col gap-4 cursor-pointer transition-all
                              ${isSelected 
                                ? 'bg-orange-50 border-[#EE7623] shadow-inner' 
                                : 'bg-[#F5F5F5] border-[#999999] hover:border-[#EE7623] hover:shadow-md'}
                            `}
                            style={aiSuggestedPrinciples.some(sp => sp.name === p.name) ? { boxShadow: '0 0 20px rgba(8, 127, 170, 0.4)', borderColor: '#087FAA' } : {}}
                            onClick={() => handleSelectPrinciple(p, activePrincipleCategory)}
                          >
                            <div className="flex justify-between items-start">
                              <span className={`text-[11px] font-bold uppercase tracking-wider ${isSelected ? 'text-[#EE7623]' : 'text-[#2D2D2D]'}`}>
                                {p.name}
                              </span>
                              {isSelected && (
                                <div className="w-5 h-5 rounded-full bg-[#EE7623] flex items-center justify-center">
                                  <Check className="w-3 h-3 text-white" />
                                </div>
                              )}
                            </div>
                            
                            <p className="text-[9px] text-[#999999] leading-relaxed">
                              {data.mandateMeanings?.[p.name] || p.definition || "Operational mandate for this design principle."}
                            </p>

                            {/* Expandable Drivers for Selected Principles */}
                            {isSelected && (
                              <div className="pt-4 border-t border-orange-200/50 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Select Drivers</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {p.mandates.map((m: string) => {
                                    const isDriverSelected = data.selectedDrivers.includes(m);
                                    return (
                                      <button
                                        key={m}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleSelectDriver(m);
                                        }}
                                        className={`
                                          px-2.5 py-1 rounded-full text-[9px] font-medium transition-all
                                          ${isDriverSelected 
                                            ? 'bg-[#EE7623] text-white' 
                                            : 'bg-white border border-orange-200 text-[#EE7623] hover:bg-orange-100'}
                                        `}
                                      >
                                        {m}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    }
                  </div>
                </div>
              </div>

              {/* Right Pane: Active Summary */}
              <div className="w-[350px] bg-white dark:bg-white rounded-3xl border border-[#999999] p-6 flex flex-col shadow-sm">
                <div className="flex items-center gap-2 mb-8">
                  <div className="w-8 h-8 rounded-full border border-orange-200 flex items-center justify-center bg-white shadow-sm">
                    <span className="text-[10px] text-[#EE7623] font-bold">◎</span>
                  </div>
                  <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] dark:text-[#2D2D2D]">Active Principles</h3>
                    <span className="text-[10px] text-[#999999]">{data.principlesData.length} Selected</span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-start w-full pt-4">
                  {data.principlesData.length === 0 ? (
                    <div className="space-y-4 py-12 text-center w-full">
                      <div className="w-16 h-16 border border-[#999999] rounded-2xl mx-auto flex items-center justify-center bg-[#F5F5F5]">
                        <Layers className="w-8 h-8 text-[#999999]" />
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Active Principles</p>
                      <span className="text-[10px] text-[#999999]">{data.principlesData.length} Selected</span>
                    </div>
                  ) : (
                    <div className="w-full space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                      {data.principlesData.map(p => (
                        <div key={p.id} className="p-4 border border-[#999999] rounded-2xl bg-[#F5F5F5] text-left">
                           <p className="text-[9px] font-bold uppercase text-[#EE7623] mb-1">{p.name}</p>
                           <p className="text-[10px] text-[#2D2D2D] font-medium leading-relaxed">{p.selectedDriver}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                onClick={() => setCurrentStep(AppStep.PARAMETERS)}
                className="flex-none px-12 py-2.5 border border-[#999999] bg-white rounded-xl text-[#EE7623] font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Back
              </button>
              <button
                onClick={() => setCurrentStep(AppStep.VISUAL_SYSTEM)}
                className="flex-1 py-2.5 bg-[#424242] text-white rounded-xl font-medium text-xs tracking-wider hover:bg-[#333333] transition-all flex items-center justify-center gap-1.5 active:scale-[0.99]"
              >
                <span className="uppercase text-[11px]">Set the Visual System</span>
                <span>→</span>
              </button>
            </div>
          </div>
        );



      case AppStep.SUMMARY:
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1400px] mx-auto pb-32 space-y-12">
            {/* Header / Actions area */}
            <div className="flex flex-col items-center space-y-8">
              <h2 className="text-2xl font-sans tracking-widest text-[#2D2D2D] text-center uppercase">
                SUMMARY
              </h2>
              
              <div className="flex justify-end w-full gap-4 px-4 no-print">
                <button
                  onClick={handleExportPDF}
                  className="px-8 py-2 bg-white border border-[#999999] rounded-xl text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] hover:bg-gray-50 transition-all shadow-sm"
                >
                  Download PDF
                </button>
                <button
                  onClick={handleResetProject}
                  className="px-8 py-2 bg-white border border-[#999999] rounded-xl text-[10px] font-bold uppercase tracking-widest text-[#2D2D2D] hover:bg-gray-50 transition-all shadow-sm"
                >
                  Reset Project
                </button>
              </div>
            </div>

            {/* Main Summary Content Card */}
            <div id="summary-content" className="bg-white rounded-[32px] border border-[#999999] p-16 shadow-lg print:shadow-none print:border-[#999999] mx-4">
              {/* Project Header */}
              <div className="flex justify-between items-baseline mb-16 px-2">
                <div>
                  <h1 className="text-5xl font-bold tracking-tight text-[#2D2D2D] mb-4 uppercase">
                    {data.projectName || 'PROJECT NAME'}
                  </h1>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#999999]">
                    {data.projectType === 'branding' ? 'Branding' : 'Spatial'} Strategy
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#2D2D2D]">
                    {new Date().toLocaleDateString('en-GB')}
                  </p>
                </div>
              </div>

              {/* Grid Content */}
              <div className="space-y-6">
                {/* Purpose Statement */}
                <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                  <div className="px-6 py-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Purpose Statement</h3>
                  </div>
                  <div className="flex-1 p-8 bg-[#F5F5F5] min-h-[140px] flex items-center justify-center">
                    <p className="text-xl font-medium italic text-[#2D2D2D] text-center max-w-4xl leading-relaxed">
                      "{data.purpose.statement || aiData.purpose.statement || 'Core purpose not set.'}"
                    </p>
                  </div>
                </div>

                {/* New Row: Parameters Summary */}
                  <div className="grid grid-cols-3 gap-6">
                    <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                      <div className="px-6 py-4 bg-[#F5F5F5] border-b border-[#999999]">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Scope (Where it acts)</h3>
                      </div>
                      <div className="p-6 space-y-4">
                        {Object.entries(data.scopeStakeBoundaries)
                          .filter(([key]) => key.startsWith('scope_'))
                          .map(([key, value]) => (
                            <div key={key}>
                              <p className="text-[8px] font-bold uppercase text-gray-400 mb-1">{key.replace('scope_', '').replace(/_/g, ' ')}</p>
                              <p className="text-[10px] font-medium text-[#2D2D2D]">{Array.isArray(value) ? value.join(', ') : value || 'Not defined'}</p>
                            </div>
                          ))}
                      </div>
                    </div>
                    <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                      <div className="px-6 py-4 bg-[#F5F5F5] border-b border-[#999999]">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Boundary (Limits)</h3>
                      </div>
                      <div className="p-6 space-y-4">
                        {Object.entries(data.scopeStakeBoundaries)
                          .filter(([key]) => key.startsWith('boundary_'))
                          .map(([key, value]) => (
                            <div key={key}>
                              <p className="text-[8px] font-bold uppercase text-gray-400 mb-1">{key.replace('boundary_', '').replace(/_/g, ' ')}</p>
                              <p className="text-[10px] font-medium text-[#2D2D2D]">{Array.isArray(value) ? value.join(', ') : value || 'Not defined'}</p>
                            </div>
                          ))}
                      </div>
                    </div>
                    <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                      <div className="px-6 py-4 bg-[#F5F5F5] border-b border-[#999999]">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Stake (Consequences)</h3>
                      </div>
                      <div className="p-6 space-y-4">
                        {Object.entries(data.scopeStakeBoundaries)
                          .filter(([key]) => key.startsWith('stake_'))
                          .map(([key, value]) => (
                            <div key={key}>
                              <p className="text-[8px] font-bold uppercase text-gray-400 mb-1">{key.replace('stake_', '').replace(/_/g, ' ')}</p>
                              <p className="text-[10px] font-medium text-[#2D2D2D]">{Array.isArray(value) ? value.join(', ') : value || 'Not defined'}</p>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Principles and Entropy Row */}
                <div className="grid grid-cols-12 gap-6 min-h-[600px]">
                  {/* Left: Principles Selected */}
                  <div className="col-span-5 border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                    <div className="px-6 py-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Principles Selected</h3>
                    </div>
                    <div className="flex-1 p-8 bg-[#F5F5F5] space-y-8 overflow-y-auto custom-scrollbar">
                      {data.principlesData.length > 0 ? (
                        data.principlesData.map((p, i) => (
                          <div key={i} className="pb-8 border-b border-gray-200 last:border-0 last:pb-0">
                            <p className="text-[10px] font-bold uppercase text-[#EE7623] mb-1">{p.category}</p>
                            <p className="text-lg font-bold text-[#2D2D2D] mb-2">{p.name}</p>
                            <p className="text-[11px] text-[#424242] font-bold mb-4 uppercase tracking-widest">
                              Driver: <span className="text-[#EE7623]">{p.selectedDriver}</span>
                            </p>
                            <div className="grid grid-cols-1 gap-3">
                              <div className="p-4 bg-white/80 rounded-xl border border-gray-100">
                                <p className="text-[8px] font-bold uppercase text-gray-400 mb-1 tracking-widest text-[#2D2D2D]">Action Mandate</p>
                                <p className="text-[11px] text-[#2D2D2D] leading-relaxed">{p.whatToDo}</p>
                              </div>
                              <div className="p-4 border border-gray-200 rounded-xl">
                                <p className="text-[8px] font-bold uppercase text-gray-400 mb-1 tracking-widest text-[#2D2D2D]">Avoid / Exclude</p>
                                <p className="text-[11px] text-[#2D2D2D] leading-relaxed italic">{p.whatToAvoid}</p>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-400 italic">No principles selected.</p>
                      )}
                    </div>
                  </div>

                  {/* Right: Entropy Index + Visual Perspective */}
                  <div className="col-span-7 flex flex-col gap-6">
                    {/* Entropy Strategic Diagnostic */}
                    <div className="flex-none border border-[#999999] rounded-[24px] overflow-hidden flex flex-col bg-white">
                      <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">AI Strategic Diagnostic</h3>
                        <div className="flex items-baseline gap-2">
                           <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Entropy:</span>
                           <span className="text-2xl font-bold text-[#EE7623]">{data.entropyMetrics?.overallEntropy || 0}%</span>
                        </div>
                      </div>
                      
                      <div className="p-8 bg-white flex flex-col items-center gap-12">
                        <div className="w-full h-[450px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart 
                              cx="50%" 
                              cy="50%" 
                              outerRadius="80%" 
                              data={[
                                { parameter: 'Intent Clarity', value: data.entropyMetrics?.intentClarity || 0 },
                                { parameter: 'Stakeholder Alignment', value: data.entropyMetrics?.stakeholderAlignment || 0 },
                                { parameter: 'Constraint Rigidity', value: data.entropyMetrics?.constraintRigidity || 0 },
                                { parameter: 'System Complexity', value: data.entropyMetrics?.systemComplexity || 0 },
                                { parameter: 'Risk Exposure', value: data.entropyMetrics?.riskExposure || 0 },
                              ]}
                            >
                              <PolarGrid stroke="#E0E0E0" />
                              <PolarAngleAxis 
                                dataKey="parameter" 
                                tick={{ fontSize: 9, fontWeight: 700, fill: '#2D2D2D' }} 
                              />
                              <PolarRadiusAxis 
                                angle={30} 
                                domain={[0, 100]} 
                                tick={{ fontSize: 8, fill: '#999999' }}
                                axisLine={false}
                                tickCount={6}
                              />
                              <Radar
                                name="Project Stability"
                                dataKey="value"
                                stroke="#EE7623"
                                fill="#EE7623"
                                fillOpacity={0.4}
                                strokeWidth={2}
                              />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>

                        {/* Recommendation */}
                        <div className="w-full bg-[#EBF5FF] border border-[#3B82F6] rounded-2xl p-6 flex items-start gap-4">
                           <AlertTriangle className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
                           <div className="space-y-1">
                             <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#3B82F6]">Strategic Recommendation</h4>
                             <p className="text-[11px] font-bold text-[#1E40AF] leading-relaxed uppercase tracking-wide">
                               {data.entropyMetrics?.strategicRecommendation || "Recommendation pending analysis."}
                             </p>
                           </div>
                        </div>
                      </div>
                    </div>

                    {/* Visual Perspective */}
                    <div className="flex-1 border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                      <div className="px-6 py-4">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Visual Perspective</h3>
                      </div>
                      <div className="flex-1 p-8 bg-[#F5F5F5]">
                        <p className="text-sm text-[#2D2D2D] leading-loose whitespace-pre-wrap font-serif italic">
                          {data.visualSummary || 'Generating visual system overview...'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Narrative Statement */}
                <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                  <div className="px-6 py-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Narrative Statement</h3>
                  </div>
                  <div className="p-10 bg-[#F5F5F5] flex items-center justify-center min-h-[160px]">
                    <textarea
                      value={data.finalInsights?.narrativeStatement || ''}
                      onChange={(e) => setData(prev => ({
                        ...prev,
                        finalInsights: {
                          ...prev.finalInsights!,
                          narrativeStatement: e.target.value
                        }
                      }))}
                      placeholder="Narrative summary of the project mandate..."
                      className="w-full text-lg font-medium italic text-[#2D2D2D] text-center bg-transparent border-none focus:ring-0 resize-none font-serif leading-relaxed"
                      rows={4}
                    />
                  </div>
                </div>

                {/* Strategic Reasoning */}
                <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                  <div className="px-6 py-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Strategic Reasoning</h3>
                  </div>
                  <div className="p-8 bg-[#F5F5F5]">
                    <div className="grid grid-cols-2 gap-8">
                       {data.finalInsights?.principleReasons && data.finalInsights.principleReasons.length > 0 ? (
                         data.finalInsights.principleReasons.map((reason, idx) => (
                           <div key={idx} className="space-y-2">
                             <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#EE7623]">{reason.name}</h4>
                             <p className="text-[11px] text-[#2D2D2D] leading-relaxed italic">"{reason.reason}"</p>
                           </div>
                         ))
                       ) : (
                         <p className="text-[11px] text-[#999999] italic">Generating strategic reasoning for each principle...</p>
                       )}
                    </div>
                  </div>
                </div>

                {/* Strategic Insights */}
                <div className="border border-[#999999] rounded-[24px] overflow-hidden flex flex-col">
                  <div className="px-6 py-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2D2D2D]">Strategic Insights</h3>
                  </div>
                  <div className="p-8 bg-[#F5F5F5]">
                    <div className="space-y-6">
                      <p className="text-[13px] leading-relaxed text-[#2D2D2D] font-serif italic border-b border-gray-200 pb-6 mb-6">
                        {data.finalInsights?.keyInsights || 'Generating core insights...'}
                      </p>
                      <div className="grid grid-cols-3 gap-8">
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#999999] mb-2">Scope Alignment</p>
                          <p className="text-[11px] text-[#2D2D2D] leading-relaxed">{data.finalInsights?.scopeAlignment}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#999999] mb-2">Boundary Respect</p>
                          <p className="text-[11px] text-[#2D2D2D] leading-relaxed">{data.finalInsights?.boundaryRespect}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#999999] mb-2">Stakeholder Impact</p>
                          <p className="text-[11px] text-[#2D2D2D] leading-relaxed">{data.finalInsights?.stakeholderImpact}</p>
                        </div>
                      </div>
                    </div>
                  </div>
            </div>
            {/* Bottom Nav */}
            <div className="flex gap-4 px-4 no-print">
              <button
                onClick={() => setCurrentStep(AppStep.VISUAL_SYSTEM)}
                className="flex-1 py-4 border border-[#999999] rounded-2xl text-[10px] font-bold uppercase tracking-widest text-[#EE7623] hover:bg-white/50 transition-all shadow-sm"
              >
                Back
              </button>
              <button
                onClick={handleFinalizeSummary}
                className="flex-[2] py-4 bg-[#2D2D2D] text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#1A1A1A] transition-all shadow-lg flex items-center justify-center gap-2"
              >
                 {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Generate Summary"}
              </button>
            </div>
          </div>
        );

      default:
        return <div>Workflow Content Placeholder</div>;
    }
  };

  if (hasApiKey === false) {
    return (
      <div className="min-h-screen bg-figma-bg flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-figma-border p-8 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
          <div className="w-16 h-16 bg-[#EE7623]/10 rounded-full flex items-center justify-center mx-auto">
            <Key className="w-8 h-8 text-[#EE7623]" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-[#424242]">Connect AI Features</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              To use the AI-powered strategic deconstruction and synthesis features, you need to connect your Gemini API key.
            </p>
          </div>
          <button
            onClick={handleConnectAI}
            className="w-full py-3 bg-[#EE7623] text-white rounded-xl font-bold uppercase tracking-widest text-xs shadow-lg shadow-[#EE7623]/20 hover:bg-[#e25a13] transition-all flex items-center justify-center gap-2 group"
          >
            <Zap className="w-4 h-4 group-hover:animate-pulse" />
            Connect to AI Studio
          </button>
          <div className="pt-4 border-t border-figma-border">
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Note: You must select an API key from a paid Google Cloud project.
              <a
                href="https://ai.google.dev/gemini-api/docs/billing"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 text-[#EE7623] hover:underline font-bold"
              >
                Learn about billing
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (hasApiKey === null) {
    return (
      <div className="min-h-screen bg-figma-bg flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-[#EE7623] animate-spin" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${darkMode ? 'dark bg-[#050505]' : 'bg-[#F2F2F2]'}`}>
      <style>{`
        @media print {
          @page { margin: 20mm; size: auto; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          main { overflow: visible !important; height: auto !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <Header
        currentStep={currentStep}
        onReset={handleResetProject}
        projectName={data.projectName || "Project Mandate Engine"}
        onStepChange={goToStep}
        onOpenLibrary={() => setIsSidebarOpen(true)}
        onExportPDF={handleExportPDF}
        socketStatus={socketStatus}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
      />

      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        onSelectCategory={(cat) => {
          if (cat === 'PROJECT LIBRARY' || cat === 'LIBRARY') {
            setIsLibraryOpen(true);
            setIsSidebarOpen(false);
          }
        }}
      />

      {currentStep > AppStep.PURPOSE && data.purpose.statement && (
        <FloatingPurposeTab statement={data.purpose.statement || aiData.purpose.statement} />
      )}

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 overflow-y-auto custom-scrollbar relative">
        <AnimatePresence mode="wait">
          {isLoading && <EntropyAnimation />}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="w-full"
          >
            {renderWorkflowContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Library Modal */}
      {isLibraryOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-[#424242]">Project Library</h2>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-gray-500">View and load projects shared by all users</p>
                  <div className={`w-1.5 h-1.5 rounded-full ${socketStatus === 'connected' ? 'bg-green-500' : socketStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`} title={`Connection: ${socketStatus}`} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchSharedProjects}
                  className="p-2 text-gray-400 hover:text-[#EE7623] transition-colors"
                  title="Refresh Library"
                >
                  <RefreshCw className={`w-4 h-4 ${socketStatus === 'connecting' ? 'animate-spin' : ''}`} />
                </button>
                <button onClick={() => setIsLibraryOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {sharedProjects.length === 0 && savedProjects.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">No projects in the library yet.</p>
                  <p className="text-xs text-gray-400 mt-1">Save a project from the Final Summary step to share it.</p>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Combined Projects Section */}
                  {['branding', 'spatial'].map((type) => {
                    // Combine shared and local projects for categorization
                    const allProjects = [...sharedProjects];
                    savedProjects.forEach(local => {
                      // Check both ID and Name to avoid duplicates
                      if (!allProjects.find(p => p.id === local.id || p.name === local.name)) {
                        allProjects.push(local);
                      }
                    });

                    const typeProjects = allProjects.filter(p => {
                      if (type === 'branding') return p.data?.projectType === 'branding' || !p.data?.projectType;
                      if (type === 'spatial') return p.data?.projectType === 'spatial';
                      return false;
                    });

                    if (typeProjects.length === 0) return null;
                    return (
                      <div key={type}>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-[#424242] mb-4 border-b border-gray-100 pb-2">
                          {type === 'branding' ? 'Branding Projects' : 'Spatial Design Projects'}
                        </h3>
                        <div className="space-y-3">
                          {typeProjects.map(project => (
                            <div
                              key={project.id}
                              onClick={() => handleLoadProject(project)}
                              className="group p-4 border border-gray-100 rounded-xl hover:border-[#EE7623] hover:shadow-md transition-all cursor-pointer flex justify-between items-center bg-white"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center text-[#EE7623]">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                  <h3 className="font-bold text-[#424242] group-hover:text-[#EE7623] transition-colors">{project.name}</h3>
                                  <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider">
                                    Last updated: {new Date(project.updatedAt).toLocaleDateString()}
                                    {savedProjects.find(p => p.id === project.id) && !sharedProjects.find(p => p.id === project.id) && " • Local Copy"}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={(e) => handleDeleteProject(project.id, e)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors group/del"
                                title="Delete Project"
                              >
                                <Trash2 className="w-4 h-4 group-hover/del:scale-110 transition-transform" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {projectToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-[#424242] mb-2">Delete Project?</h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete <span className="font-bold text-[#424242]">"{projectToDelete.name}"</span>? This action cannot be undone and will remove it for all users.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setProjectToDelete(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-bold uppercase tracking-widest text-gray-500 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteProject}
                  className="flex-1 px-4 py-2.5 text-sm font-bold uppercase tracking-widest text-white bg-red-500 hover:bg-red-600 rounded-xl transition-colors shadow-lg shadow-red-500/20"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-[#EE7623] animate-spin" />
            <p key={loadingMessageIndex} className="text-sm font-bold tracking-widest uppercase text-[#424242] text-center max-w-md animate-in fade-in duration-500">
              {LOADING_PHRASES[loadingMessageIndex]}
            </p>
          </div>
        </div>
      )}

      {apiError && (
        <div className="fixed bottom-8 right-8 bg-red-50 border border-red-200 p-4 rounded-lg shadow-lg max-w-md z-50 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-bold text-red-800 mb-1">System Error</p>
              <p className="text-xs text-red-600 leading-relaxed">{apiError.message}</p>
              {apiError.isRateLimit && (
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] text-red-500 font-medium leading-tight">
                    You've exceeded your API quota. This usually happens on the free tier or if billing isn't enabled.
                  </p>
                  <button
                    onClick={() => {
                      setApiError(null);
                      handleConnectAI();
                    }}
                    className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest rounded hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Change API Key
                  </button>
                </div>
              )}
              {!apiError.isRateLimit && (
                <button
                  onClick={() => setApiError(null)}
                  className="mt-3 text-[10px] font-bold uppercase tracking-wider text-red-800 hover:underline"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ChatBot
        projectData={data}
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen(!isChatOpen)}
        onUpdateData={handleUpdateDataFromChat}
      />
    </div>
  );
};

export default App;
