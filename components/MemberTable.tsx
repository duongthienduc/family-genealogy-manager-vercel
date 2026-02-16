import React, { useState, useMemo } from 'react';
import { FamilyMember, Gender } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { formatName, normalizeSearchText } from '../utils/textUtils';
import { getThumbnailUrl } from '../utils/imageUtils';
import Button from './Button';
import { Edit2, Eye, Trash2, ArrowUpDown, User } from 'lucide-react';

interface MemberTableProps {
  members: FamilyMember[];
  onMemberClick: (member: FamilyMember) => void;
  onEdit: (member: FamilyMember) => void;
  onDelete: (id: string) => void;
  isAdmin: boolean;
  searchTerm?: string;
}

type SortField = 'name' | 'birthDate' | 'gender' | 'status';

const MemberTable: React.FC<MemberTableProps> = ({ 
  members, 
  onMemberClick, 
  onEdit, 
  onDelete, 
  isAdmin,
  searchTerm 
}) => {
  const { t, language } = useLanguage();
  const [sortField, setSortField] = useState<SortField>('birthDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredAndSortedMembers = useMemo(() => {
    let result = [...members];

    // Filter
    if (searchTerm) {
      const lowerTerm = normalizeSearchText(searchTerm);
      result = result.filter(m => 
        normalizeSearchText(formatName(m.firstName, m.lastName, language)).includes(lowerTerm)
      );
    }

    // Sort
    result.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      switch (sortField) {
        case 'name':
          valA = formatName(a.firstName, a.lastName, language);
          valB = formatName(b.firstName, b.lastName, language);
          break;
        case 'birthDate':
          valA = a.birthDate ? new Date(a.birthDate).getTime() : -Infinity;
          valB = b.birthDate ? new Date(b.birthDate).getTime() : -Infinity;
          break;
        case 'gender':
          valA = a.gender;
          valB = b.gender;
          break;
        case 'status':
          valA = a.isAlive ? 1 : 0;
          valB = b.isAlive ? 1 : 0;
          break;
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [members, searchTerm, sortField, sortDirection, language]);

  const SortIcon = ({ field }: { field: SortField }) => (
    <span className={`inline-block ml-1 transition-opacity ${sortField === field ? 'opacity-100 text-blue-500' : 'opacity-30'}`}>
      <ArrowUpDown size={14} />
    </span>
  );

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors w-[30%]" onClick={() => handleSort('name')}>
                <div className="flex items-center">{t('table.name')} <SortIcon field="name" /></div>
              </th>
              <th className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => handleSort('gender')}>
                 <div className="flex items-center">{t('table.gender')} <SortIcon field="gender" /></div>
              </th>
              <th className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => handleSort('birthDate')}>
                 <div className="flex items-center">{t('table.dates')} <SortIcon field="birthDate" /></div>
              </th>
              <th className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => handleSort('status')}>
                 <div className="flex items-center">{t('table.status')} <SortIcon field="status" /></div>
              </th>
              <th className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400 text-right">
                {t('table.actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredAndSortedMembers.map((member) => (
              <tr 
                key={member.id} 
                className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
                onClick={() => onMemberClick(member)}
              >
                <td className="px-6 py-3 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center overflow-hidden shrink-0 border
                      ${member.gender === Gender.MALE ? 'bg-blue-50 border-blue-100 dark:bg-blue-900/20 dark:border-blue-800' : 
                        member.gender === Gender.FEMALE ? 'bg-pink-50 border-pink-100 dark:bg-pink-900/20 dark:border-pink-800' : 
                        'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700'}`}>
                      {member.photoUrl ? (
                         <img src={getThumbnailUrl(member.photoUrl, 80, 80)} alt="" className="w-full h-full object-cover" />
                      ) : (
                         <span className={`text-sm font-bold ${
                           member.gender === Gender.MALE ? 'text-blue-500' : 
                           member.gender === Gender.FEMALE ? 'text-pink-500' : 'text-slate-500'
                         }`}>{member.firstName[0]}</span>
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {formatName(member.firstName, member.lastName, language)}
                      </div>
                      {(member.spouseIds.length > 0) && (
                         <div className="text-xs text-slate-400 flex items-center gap-1">
                             <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                             {t('detail.spouses')}: {member.spouseIds.length}
                         </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-3">
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border
                    ${member.gender === Gender.MALE ? 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-900/30' : 
                      member.gender === Gender.FEMALE ? 'bg-pink-50 text-pink-700 border-pink-100 dark:bg-pink-900/20 dark:text-pink-300 dark:border-pink-900/30' : 
                      'bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                    {t(`gender.${member.gender.toLowerCase()}`)}
                  </span>
                </td>
                <td className="px-6 py-3 text-slate-600 dark:text-slate-400">
                   <div className="flex flex-col text-xs">
                       <span><span className="text-slate-400 w-8 inline-block">{t('detail.born')}:</span> {member.birthDate ? new Date(member.birthDate).getFullYear() : '?'}</span>
                       {!member.isAlive && (
                           <span><span className="text-slate-400 w-8 inline-block">{t('detail.died')}:</span> {member.deathDate ? new Date(member.deathDate).getFullYear() : '?'}</span>
                       )}
                   </div>
                </td>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-2">
                     <span className={`w-2 h-2 rounded-full ${member.isAlive ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-slate-400'}`}></span>
                     <span className="text-slate-700 dark:text-slate-300">
                       {member.isAlive ? t('detail.living') : t('detail.deceased')}
                     </span>
                  </div>
                </td>
                <td className="px-6 py-3 text-right">
                   <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={(e) => { e.stopPropagation(); onMemberClick(member); }}
                        title={t('btn.view')}
                      >
                         <Eye size={16} />
                      </Button>
                      {isAdmin && (
                        <>
                            <Button 
                                size="sm" 
                                variant="ghost" 
                                className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                onClick={(e) => { e.stopPropagation(); onEdit(member); }}
                                title={t('btn.edit')}
                            >
                                <Edit2 size={16} />
                            </Button>
                            <Button 
                                size="sm" 
                                variant="ghost" 
                                className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                onClick={(e) => { e.stopPropagation(); onDelete(member.id); }}
                                title={t('btn.delete')}
                            >
                                <Trash2 size={16} />
                            </Button>
                        </>
                      )}
                   </div>
                </td>
              </tr>
            ))}
            {filteredAndSortedMembers.length === 0 && (
                <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                             <User size={48} className="text-slate-200 dark:text-slate-700" />
                             <p>{t('search.noResults')}</p>
                        </div>
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MemberTable;