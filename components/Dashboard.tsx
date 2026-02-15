import React, { useEffect, useState } from 'react';
import { TreeStats, FamilyMember, Gender, AuditLog } from '../types';
import { getAuditLogs } from '../services/familyService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { Users, Activity, Clock, Layers, FileText } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface DashboardProps {
  stats: TreeStats;
  members: FamilyMember[];
  isDarkMode: boolean;
  isAdmin: boolean;
}

const COLORS = ['#0ea5e9', '#ec4899', '#94a3b8'];

const Dashboard: React.FC<DashboardProps> = ({ stats, members, isDarkMode, isAdmin }) => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (isAdmin) {
      getAuditLogs().then(setLogs);
    }
  }, [isAdmin]);

  const genderData = [
    { name: t('gender.male'), value: members.filter(m => m.gender === Gender.MALE).length },
    { name: t('gender.female'), value: members.filter(m => m.gender === Gender.FEMALE).length },
    { name: t('gender.other'), value: members.filter(m => m.gender === Gender.OTHER).length },
  ].filter(d => d.value > 0);

  // Decade distribution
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

  const Card = ({ title, value, icon, color }: any) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between transition-colors">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{value}</p>
      </div>
      <div className={`p-3 rounded-full ${color} text-white shadow-lg`}>
        {icon}
      </div>
    </div>
  );

  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
    borderRadius: '8px',
    color: isDarkMode ? '#f1f5f9' : '#1e293b',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t('nav.stats')}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card title={t('stats.totalMembers')} value={stats.totalMembers} icon={<Users size={20} />} color="bg-blue-500" />
        <Card title={t('stats.living')} value={stats.livingMembers} icon={<Activity size={20} />} color="bg-green-500" />
        <Card title={t('stats.avgLifespan')} value={`${stats.averageLifespan} yrs`} icon={<Clock size={20} />} color="bg-orange-500" />
        <Card title={t('stats.generations')} value={stats.generations} icon={<Layers size={20} />} color="bg-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[index]}}></div>
                    {entry.name} ({entry.value})
                </div>
             ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">{t('stats.birthsByDecade')}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={decadeData}>
                <XAxis dataKey="name" fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                <YAxis fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                <Tooltip cursor={{fill: isDarkMode ? '#334155' : '#f1f5f9', opacity: 0.4}} contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Audit Log - Only Visible to Admin */}
      {isAdmin && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors">
          <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <FileText size={20} className="text-slate-400" />
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white">{t('stats.auditLog')}</h3>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-300 font-medium">
                      <tr>
                          <th className="px-6 py-3">{t('stats.auditAction')}</th>
                          <th className="px-6 py-3">{t('stats.auditDetails')}</th>
                          <th className="px-6 py-3">User</th>
                          <th className="px-6 py-3 text-right">{t('stats.auditTime')}</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {logs.map(log => (
                          <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                              <td className="px-6 py-3 font-medium text-slate-900 dark:text-slate-200">{log.action}</td>
                              <td className="px-6 py-3 text-slate-600 dark:text-slate-400">{log.details}</td>
                              <td className="px-6 py-3 text-slate-500 dark:text-slate-500 text-xs uppercase tracking-wider">{log.actor}</td>
                              <td className="px-6 py-3 text-right text-slate-400 font-mono text-xs">
                                  {new Date(log.createdAt).toLocaleString()}
                              </td>
                          </tr>
                      ))}
                      {logs.length === 0 && (
                          <tr>
                              <td colSpan={4} className="px-6 py-8 text-center text-slate-400">No activity recorded</td>
                          </tr>
                      )}
                  </tbody>
              </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;