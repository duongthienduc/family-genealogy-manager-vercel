import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { getHistoricalContext } from '../../services/geminiService';
import Button from '../ui/Button';

interface AIInsightSectionProps {
  birthDate?: string;
  birthYear?: number;
}

const AIInsightSection: React.FC<AIInsightSectionProps> = ({ birthDate, birthYear }) => {
  const { t, language } = useLanguage();
  const [aiContext, setAiContext] = useState<string>('');
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  // Derive year if not explicitly provided but date is
  const year = birthYear || (birthDate ? new Date(birthDate).getFullYear() : undefined);

  const handleGetHistory = async () => {
    if (!year) return;
    setLoadingHistory(true);
    const history = await getHistoricalContext(year, language);
    setAiContext(history);
    setLoadingHistory(false);
  };

  return (
    <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles size={18} className="text-purple-500" /> {t('detail.aiInsights')}
        </h4>
      </div>
      
      <div className="w-full">
        <div className="border border-blue-100 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <h5 className="font-medium text-blue-900 dark:text-blue-300 text-sm">
              {t('detail.aiHistory')} ({year || 'N/A'})
            </h5>
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={handleGetHistory} 
              isLoading={loadingHistory} 
              disabled={!year} 
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/40"
            >
              {aiContext ? t('btn.refresh') : t('btn.explore')}
            </Button>
          </div>
          {aiContext ? (
            <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {aiContext}
            </div>
          ) : (
            <p className="text-xs text-slate-400">{t('detail.seeHistory')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIInsightSection;