import React, { useState } from 'react';
import { FamilyMember, Gender } from '../types';
import { Calendar, Users, Briefcase, MapPin, ScrollText, Sparkles, User, Cross } from 'lucide-react';
import Button from './Button';
import { getHistoricalContext } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';
import { formatName } from '../utils/textUtils';

interface MemberDetailProps {
  member: FamilyMember;
  allMembers: FamilyMember[];
  onClose: () => void;
  onEdit: (member: FamilyMember) => void;
  isAdmin: boolean;
}

const MemberDetail: React.FC<MemberDetailProps> = ({ member, allMembers, onClose, onEdit, isAdmin }) => {
  const [aiContext, setAiContext] = useState<string>('');
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const { t, language } = useLanguage();

  const getMemberName = (id?: string) => {
    if (!id) return t('form.unknown');
    const m = allMembers.find(mem => mem.id === id);
    return m ? formatName(m.firstName, m.lastName, language) : t('form.unknown');
  };

  const handleGetHistory = async () => {
    if (!member.birthDate) return;
    setLoadingHistory(true);
    const year = new Date(member.birthDate).getFullYear();
    const history = await getHistoricalContext(year, language);
    setAiContext(history);
    setLoadingHistory(false);
  }

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <div className={`w-32 h-32 rounded-full flex items-center justify-center text-4xl font-bold border-4 shrink-0 
          ${member.gender === Gender.MALE ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' : 
            member.gender === Gender.FEMALE ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800' : 
            'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
           {member.photoUrl ? <img src={member.photoUrl} alt={member.firstName} className="w-full h-full rounded-full object-cover" /> : member.firstName[0]}
        </div>
        
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-3xl font-bold text-slate-900 dark:text-white">
                {formatName(member.firstName, member.lastName, language)}
              </h3>
              <div className="flex items-center gap-2 mt-2 text-slate-600 dark:text-slate-400">
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${member.isAlive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                  {member.isAlive ? t('detail.living') : t('detail.deceased')}
                </span>
                <span className="text-sm">{member.occupation || t('detail.noOccupation')}</span>
              </div>
            </div>
            {isAdmin && <Button variant="secondary" size="sm" onClick={() => onEdit(member)}>{t('btn.edit')}</Button>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <Calendar size={18} className="text-slate-400" />
              <span className="font-medium">{t('detail.born')}:</span>
              <span>{member.birthDate || t('form.unknown')}</span>
            </div>
            {!member.isAlive && (
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Cross size={18} className="text-slate-400" />
                <span className="font-medium">{t('detail.died')}:</span>
                <span>{member.deathDate || t('form.unknown')}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <MapPin size={18} className="text-slate-400" />
              <span className="font-medium">{t('detail.from')}:</span>
              <span>{member.placeOfBirth || t('form.unknown')}</span>
            </div>
             <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <Briefcase size={18} className="text-slate-400" />
              <span className="font-medium">{t('detail.job')}:</span>
              <span>{member.occupation || t('form.unknown')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Relationships */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-100 dark:border-slate-800">
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
          <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <User size={18} /> {t('detail.parents')}
          </h4>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li><span className="text-slate-500">{t('detail.father')}:</span> {getMemberName(member.fatherId)}</li>
            <li><span className="text-slate-500">{t('detail.mother')}:</span> {getMemberName(member.motherId)}</li>
          </ul>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
          <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <Users size={18} /> {t('detail.spouses')}
          </h4>
          {member.spouseIds.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {member.spouseIds.map(sid => (
                <li key={sid}>{getMemberName(sid)}</li>
              ))}
            </ul>
          ) : <span className="text-sm text-slate-400">{t('detail.noSpouses')}</span>}
        </div>
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
          <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <Users size={18} /> {t('detail.children')}
          </h4>
           {member.childrenIds.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {member.childrenIds.map(cid => (
                <li key={cid}>{getMemberName(cid)}</li>
              ))}
            </ul>
          ) : <span className="text-sm text-slate-400">{t('detail.noChildren')}</span>}
        </div>
      </div>

      {/* AI Section (Historical Context only) */}
      <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
           <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={18} className="text-purple-500" /> {t('detail.aiInsights')}
          </h4>
        </div>
        
        <div className="w-full">
             <div className="border border-blue-100 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-lg">
                 <div className="flex justify-between items-center mb-2">
                     <h5 className="font-medium text-blue-900 dark:text-blue-300 text-sm">{t('detail.aiHistory')} ({member.birthDate ? new Date(member.birthDate).getFullYear() : 'N/A'})</h5>
                     <Button size="sm" variant="ghost" onClick={handleGetHistory} isLoading={loadingHistory} disabled={!member.birthDate} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/40">
                        {aiContext ? t('btn.refresh') : t('btn.explore')}
                     </Button>
                </div>
                {aiContext ? (
                     <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">{aiContext}</div>
                ) : (
                    <p className="text-xs text-slate-400">{t('detail.seeHistory')}</p>
                )}
            </div>
        </div>
      </div>
      
      {/* Notes */}
      {member.notes && (
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                <ScrollText size={18} /> {t('detail.notes')}
            </h4>
            <p className="text-slate-600 dark:text-slate-400 text-sm">{member.notes}</p>
          </div>
      )}
    </div>
  );
};

export default MemberDetail;