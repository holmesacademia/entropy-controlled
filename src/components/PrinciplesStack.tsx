import React, { useState, useMemo, useEffect } from 'react';
import { ChevronDown, ChevronUp, Check, Filter, Layers, Search, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FRAMEWORK_DATABASE, PRINCIPLE_GROUPS } from '../../constants';
import { getRelevantDrivers } from '../../geminiService';
import { SelectedPrinciple, Principle, SuggestedPrinciple } from '../types';

interface PrinciplesStackProps {
  purpose: string;
  aiSuggestedPrinciples?: SuggestedPrinciple[];
  selectedMandates: SelectedPrinciple[];
  onToggleMandate: (principle: Principle, category: string) => void;
  selectedDrivers: string[];
  onSelectDriver: (driverName: string) => void;
  frameworkData: any[];
  mandateMeanings: { [key: string]: string };
  isSidebarMode?: boolean;
  activeCategory?: string;
  onSelectCategory?: (category: string) => void;
}

const PrinciplesStack: React.FC<PrinciplesStackProps> = ({
  purpose,
  aiSuggestedPrinciples = [],
  selectedMandates,
  onToggleMandate,
  selectedDrivers,
  onSelectDriver,
  frameworkData,
  mandateMeanings,
  isSidebarMode = false,
  activeCategory,
  onSelectCategory
}) => {
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [aiRelevantDrivers, setAiRelevantDrivers] = useState<string[] | null>(null);
  const [isLoadingDrivers, setIsLoadingDrivers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch AI-relevant drivers when purpose or selected mandates change
  useEffect(() => {
    const timer = setTimeout(() => {
      const fetchDrivers = async () => {
        if (!purpose || selectedMandates.length === 0) {
          setAiRelevantDrivers(null);
          return;
        }

        setIsLoadingDrivers(true);
        try {
          const result = await getRelevantDrivers(purpose, selectedMandates, frameworkData);
          setAiRelevantDrivers(result.relevantDrivers);
        } catch (error) {
          console.error('Error fetching relevant drivers:', error);
          // Keep previous drivers on error or set to null? 
          // Let's keep previous if possible, or just nullify if it's a hard fail.
          // For now, nullify to avoid showing stale/wrong data.
          setAiRelevantDrivers(null);
        } finally {
          setIsLoadingDrivers(false);
        }
      };

      fetchDrivers();
    }, 800); // 800ms debounce

    return () => clearTimeout(timer);
  }, [purpose, selectedMandates]);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev =>
      prev.includes(category) ? prev.filter(p => p !== category) : [...prev, category]
    );
  };

  const checkRelevance = (text: string, purposeText: string) => {
    if (aiSuggestedPrinciples && aiSuggestedPrinciples.some(p => p.name === text)) return true;
    if (!purposeText) return false;
    const words = purposeText.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    return words.some(w => text.toLowerCase().includes(w));
  };

  const filteredGroups = useMemo(() => {
    return PRINCIPLE_GROUPS.map(group => {
      const groupCategories = group.categories.map(catName => {
        const catData = frameworkData.find(fd => fd.category === catName);
        if (!catData) return null;

        // Filter principles within category if search query exists
        const filteredPrinciples = searchQuery
          ? catData.principles.filter(p =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.mandates.some(m => m.toLowerCase().includes(searchQuery.toLowerCase()))
          )
          : catData.principles;

        if (searchQuery && filteredPrinciples.length === 0 && !catData.category.toLowerCase().includes(searchQuery.toLowerCase())) {
          return null;
        }

        // Check if any principle in this category is suggested
        const hasSuggestedPrinciple = filteredPrinciples.some(p => aiSuggestedPrinciples.some(sug => sug.name === p.name));

        return {
          ...catData,
          principles: filteredPrinciples,
          relevanceScore: purpose ? ((checkRelevance(catData.category, purpose) || hasSuggestedPrinciple) ? 1 : 0) : 0
        };
      }).filter(Boolean);

      return {
        ...group,
        categories: groupCategories
      };
    }).filter(group => group.categories.length > 0);
  }, [searchQuery, purpose]);

  if (isSidebarMode) {
    return (
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-8 pr-2">
        {filteredGroups.map((group) => (
          <div key={group.name} className="space-y-4">
            <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{group.name}</h4>
            <div className="space-y-1">
              {group.categories.map((categoryData: any) => {
                const isActive = activeCategory === categoryData.category;
                const hasSelected = categoryData.principles?.some((p: any) =>
                  selectedMandates?.some(sm => sm.category === categoryData.category && sm.name === p.name)
                );
                const isRelevant = categoryData.relevanceScore > 0;
                const selectedCount = selectedMandates?.filter(sm => sm.category === categoryData.category).length;

                return (
                  <motion.button
                    key={categoryData.category}
                    whileHover={{ x: 4, backgroundColor: isActive ? 'rgba(238, 118, 35, 0.1)' : 'rgba(0, 0, 0, 0.05)' }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectCategory?.(categoryData.category)}
                    className={`
                      w-full text-left px-4 py-3 rounded-xl transition-all flex items-center justify-between group
                      ${isActive ? 'bg-orange-50 text-[#EE7623]' : 'bg-[#F5F5F5] text-[#424242] hover:bg-gray-100'}
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-[#EE7623]' : 'text-[#424242]'}`}>
                        {categoryData.category}
                      </span>
                      {isRelevant && (
                        <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse"></div>
                      )}
                    </div>
                    {selectedCount > 0 && (
                      <div className="w-4 h-4 rounded-full bg-[#EE7623] text-white text-[8px] font-bold flex items-center justify-center">
                        {selectedCount}
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full bg-white p-8 space-y-8 rounded-none border border-lokus-grey/10 shadow-none max-h-[80vh] overflow-y-auto custom-scrollbar">
      {/* Header / Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-sm font-bold text-figma-text uppercase tracking-wider">Progressive Disclosure Stack</h3>
          <p className="text-xs text-gray-500 mt-1">Select Principles, then Mandates, then Drivers.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="Search principles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-lokus-grey/10 rounded-none text-xs focus:outline-none focus:border-lokus-orange w-64 transition-all"
            />
          </div>
          {purpose && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium">
              <Filter size={12} />
              <span>AI Prioritized</span>
            </div>
          )}
        </div>
      </div>

      {/* Grouped Principles List */}
      <div className="space-y-12">
        {filteredGroups.map((group) => (
          <div key={group.name} className="space-y-6">
            <div className="flex items-center gap-4">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">{group.name}</h4>
              <div className="h-px w-full bg-gray-100"></div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {group.categories.map((categoryData: any) => {
                const isExpanded = expandedCategories.includes(categoryData.category);
                const hasSelectedMandates = categoryData.principles?.some((p: any) =>
                  selectedMandates?.some(sm => sm.category === categoryData.category && sm.name === p.name)
                );
                const isRelevant = categoryData.relevanceScore > 0;

                return (
                  <div
                    key={categoryData.category}
                    className={`
                      border rounded-none transition-all duration-300
                      ${isExpanded ? 'bg-white border-lokus-grey/30 shadow-lg' : 'bg-white border-lokus-grey/10 hover:border-lokus-grey/30'}
                      ${!isRelevant && purpose && !searchQuery ? 'opacity-70' : 'opacity-100'}
                      ${hasSelectedMandates && !isExpanded ? 'border-l-4 border-l-lokus-orange' : ''}
                    `}
                  >
                    {/* Category Header */}
                    <button
                      onClick={() => toggleCategory(categoryData.category)}
                      className={`
                        w-full flex items-center justify-between p-4 text-left transition-colors rounded-none
                        ${isExpanded ? 'bg-lokus-grey text-white' : 'text-lokus-grey hover:bg-gray-50'}
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold uppercase tracking-wide">{categoryData.category}</span>
                        {hasSelectedMandates && !isExpanded && (
                          <div className="w-2 h-2 bg-lokus-orange rounded-full"></div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isRelevant && (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-none uppercase ${isExpanded ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'}`}>
                            Suggested
                          </span>
                        )}
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>

                    {/* Principles (Mandates) & Drivers */}
                    {isExpanded && (
                      <div className="p-6 border-t border-gray-100 space-y-8 animate-in slide-in-from-top-2 duration-200">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Principles Column */}
                          <div>
                            <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Select Principles</h5>
                            <div className="flex flex-wrap gap-2">
                              {categoryData.principles.map((principle: Principle) => {
                                const isSelected = selectedMandates?.some(
                                  m => m.category === categoryData.category && m.name === principle.name
                                );
                                const suggestedPrinciple = aiSuggestedPrinciples.find(p => p.name === principle.name);
                                const isSuggested = !!suggestedPrinciple;

                                return (
                                    <motion.div 
                                      key={principle.name} 
                                      layout
                                      initial={{ scale: 0.9, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      className="relative group"
                                    >
                                      <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => onToggleMandate(principle, categoryData.category)}
                                        className={`
                                            px-3 py-1.5 rounded-none text-xs font-medium transition-all border relative flex items-center gap-1.5
                                            ${isSelected
                                            ? 'bg-lokus-grey border-lokus-grey text-white'
                                            : isSuggested
                                              ? 'bg-blue-50 border-blue-200 text-blue-700 hover:border-blue-300'
                                              : 'bg-white border-lokus-grey/10 text-lokus-grey hover:border-lokus-grey/30'}
                                          `}
                                      >
                                        {isSuggested && !isSelected && <Zap className="w-3 h-3 text-blue-500" />}
                                        {principle.name}
                                        {isSuggested && !isSelected && (
                                          <span className="absolute -top-1.5 -right-1.5 bg-blue-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-none border border-white shadow-sm">
                                            AI
                                          </span>
                                        )}
                                      </motion.button>

                                    {(principle.definition || isSuggested || mandateMeanings[principle.name]) && (
                                      <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 p-3 bg-gray-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50 pointer-events-none">
                                        {(principle.definition || mandateMeanings[principle.name]) && (
                                          <div className="mb-2">
                                            <span className="font-bold text-gray-300 block mb-1">Definition:</span>
                                            <p className="leading-relaxed text-gray-100">
                                              {mandateMeanings[principle.name] || principle.definition}
                                            </p>
                                          </div>
                                        )}

                                        {isSuggested && (
                                          <div className={principle.definition ? "pt-2 border-t border-gray-700" : ""}>
                                            <span className="font-bold text-blue-300 block mb-1">AI Rationale:</span>
                                            <p className="leading-relaxed text-gray-100">{suggestedPrinciple?.reason}</p>
                                          </div>
                                        )}

                                        {/* Arrow */}
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900/95"></div>
                                      </div>
                                    )}
                                    </motion.div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Drivers Column */}
                          <div className="space-y-4">
                            <h5 className="text-[10px] font-bold text-[#f36b24] uppercase tracking-widest flex items-center gap-2">
                              Active Mandates
                              {isLoadingDrivers && <span className="animate-pulse text-[9px] font-normal text-gray-400 lowercase">(AI processing...)</span>}
                            </h5>

                            {selectedMandates?.filter(sm => sm.category === categoryData.category).length > 0 ? (
                              <div className="space-y-4">
                                <AnimatePresence mode="popLayout">
                                  {selectedMandates
                                    .filter(sm => sm.category === categoryData.category)
                                    .map(sm => {
                                      const principle = categoryData.principles.find((p: any) => p.name === sm.name);
                                      if (!principle) return null;

                                      return (
                                        <motion.div 
                                          key={sm.name}
                                          layout
                                          initial={{ x: 20, opacity: 0 }}
                                          animate={{ x: 0, opacity: 1 }}
                                          exit={{ x: -20, opacity: 0 }}
                                          className="bg-orange-50/30 p-4 rounded-lg border border-orange-100/50"
                                        >
                                          <div className="flex items-center gap-2 mb-3">
                                            <div className="w-1.5 h-1.5 rounded-full bg-[#f36b24]"></div>
                                            <span className="text-xs font-bold text-gray-700">{sm.name}</span>
                                          </div>
                                          <div className="space-y-2">
                                            {principle.mandates.map((driver: string, idx: number) => {
                                              const isDriverSelected = selectedDrivers.includes(driver);
                                              const isAiRelevant = aiRelevantDrivers === null || aiRelevantDrivers.includes(driver);

                                              // Check if driver is suggested by AI
                                              const suggestedPrinciple = aiSuggestedPrinciples.find(sp => sp.name === sm.name);
                                              const suggestedDriver = suggestedPrinciple?.suggestedDrivers?.find(d => d.name === driver);
                                              const isSuggested = !!suggestedDriver;

                                              if (!isAiRelevant && !isDriverSelected && !isSuggested) return null;

                                              return (
                                                <div key={`${driver}-${idx}`} className="relative group/driver">
                                                  <button
                                                    onClick={() => onSelectDriver(driver)}
                                                    className={`
                                                      w-full text-left px-3 py-2.5 rounded-none text-[11px] font-medium transition-all border flex items-start gap-2 whitespace-normal leading-relaxed
                                                      ${isDriverSelected
                                                        ? 'bg-lokus-orange border-lokus-orange text-white shadow-lg shadow-lokus-orange/20'
                                                        : isSuggested
                                                          ? 'bg-blue-50 border-blue-300 text-blue-700 hover:border-blue-400 shadow-sm'
                                                          : 'bg-white border-lokus-grey/10 text-lokus-grey hover:border-lokus-orange hover:text-lokus-orange'}
                                                    `}
                                                  >
                                                    {isSuggested && !isDriverSelected && <Zap className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />}
                                                    {driver}
                                                  </button>

                                                  {/* Meaning on hover */}
                                                  {mandateMeanings[driver] && (
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-gray-800 text-white text-[11px] leading-relaxed rounded-lg shadow-xl opacity-0 group-hover/driver:opacity-100 transition-opacity z-50 pointer-events-none">
                                                      <span className="font-bold block mb-1 text-[#f36b24]">Mandate Meaning:</span>
                                                      {mandateMeanings[driver]}
                                                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                                                    </div>
                                                  )}

                                                  {isSuggested && !isDriverSelected && (
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-gray-800 text-white text-[10px] leading-relaxed rounded shadow-lg opacity-0 group-hover/driver:opacity-100 transition-opacity z-20 pointer-events-none">
                                                      <span className="font-bold block mb-1 text-blue-300">AI Recommendation:</span>
                                                      <div className="space-y-1.5">
                                                        <p><span className="text-green-400 font-bold uppercase text-[8px]">In:</span> {suggestedDriver.whatToDo}</p>
                                                        <p><span className="text-red-400 font-bold uppercase text-[8px]">Avoid:</span> {suggestedDriver.whatToAvoid}</p>
                                                      </div>
                                                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </motion.div>
                                      );
                                    })}
                                </AnimatePresence>
                              </div>
                            ) : (
                              <div className="h-24 flex items-center justify-center border border-dashed border-gray-200 rounded-lg bg-gray-50">
                                <p className="text-[11px] text-gray-400 italic">Select a principle to reveal drivers</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {filteredGroups.length === 0 && (
        <div className="p-20 text-center">
          <Layers className="mx-auto text-gray-200 mb-4" size={48} />
          <p className="text-gray-500 font-medium">No principles match your search.</p>
          <button
            onClick={() => setSearchQuery('')}
            className="text-[#f36b24] text-sm font-bold mt-2 hover:underline"
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
};

export default PrinciplesStack;
