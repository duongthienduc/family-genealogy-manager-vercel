import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { FamilyMember, Gender } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

interface TreeChartsProps {
  members: FamilyMember[];
  isDarkMode: boolean;
}

const COLORS = ['#0ea5e9', '#ec4899', '#94a3b8'];

export const GenderChart: React.FC<TreeChartsProps> = ({ members, isDarkMode }) => {
  const { t } = useLanguage();

  const genderData = [
    { name: t('gender.male'), value: members.filter(m => m.gender === Gender.MALE).length },
    { name: t('gender.female'), value: members.filter(m => m.gender === Gender.FEMALE).length },
    { name: t('gender.other'), value: members.filter(m => m.gender === Gender.OTHER).length },
  ].filter(d => d.value > 0);

  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
    borderRadius: '8px',
    color: isDarkMode ? '#f1f5f9' : '#1e293b',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">{t('stats.genderDist')}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={genderData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              fill="#8884d8"
              paddingAngle={5}
              dataKey="value"
              stroke={isDarkMode ? "#1e293b" : "#ffffff"}
            >
              {genderData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-4 text-sm text-slate-600 dark:text-slate-300">
        {genderData.map((entry, index) => (
          <div key={entry.name} className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
            {entry.name} ({entry.value})
          </div>
        ))}
      </div>
    </div>
  );
};

export const DecadeChart: React.FC<TreeChartsProps> = ({ members, isDarkMode }) => {
  const { t } = useLanguage();

  const decades: Record<string, number> = {};
  members.forEach(m => {
    if (m.birthDate) {
      const year = new Date(m.birthDate).getFullYear();
      const decade = Math.floor(year / 10) * 10;
      decades[decade] = (decades[decade] || 0) + 1;
    }
  });

  const decadeData = Object.keys(decades).sort().map(k => ({
    name: `${k}s`,
    count: decades[k]
  }));

  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
    borderRadius: '8px',
    color: isDarkMode ? '#f1f5f9' : '#1e293b',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">{t('stats.birthsByDecade')}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={decadeData}>
            <XAxis dataKey="name" fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
            <YAxis fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
            <Tooltip cursor={{ fill: isDarkMode ? '#334155' : '#f1f5f9', opacity: 0.4 }} contentStyle={tooltipStyle} />
            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};