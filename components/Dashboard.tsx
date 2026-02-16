import React, { useEffect, useState } from 'react';
import { TreeStats, FamilyMember, AuditLog } from '../types';
import { getAuditLogs } from '../services/familyService';
import { Users, Activity, Clock, Layers } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import StatCard from './StatCard';
import AuditLogTable from './dashboard/AuditLogTable';
import { GenderChart, DecadeChart } from './dashboard/TreeCharts';

interface DashboardProps {
  stats: TreeStats;
  members: FamilyMember[];
  isDarkMode: boolean;
  isAdmin: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ stats, members, isDarkMode, isAdmin }) => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (isAdmin) {
      getAuditLogs().then(setLogs);
    }
  }, [isAdmin]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t('nav.stats')}</h2>
      
      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('stats.totalMembers')} value={stats.totalMembers} icon={<Users size={20} />} colorClass="bg-blue-500" />
        <StatCard title={t('stats.living')} value={stats.livingMembers} icon={<Activity size={20} />} colorClass="bg-green-500" />
        <StatCard title={t('stats.avgLifespan')} value={`${stats.averageLifespan} yrs`} icon={<Clock size={20} />} colorClass="bg-orange-500" />
        <StatCard title={t('stats.generations')} value={stats.generations} icon={<Layers size={20} />} colorClass="bg-purple-500" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GenderChart members={members} isDarkMode={isDarkMode} />
        <DecadeChart members={members} isDarkMode={isDarkMode} />
      </div>

      {/* Audit Log - Only Visible to Admin */}
      {isAdmin && (
        <AuditLogTable logs={logs} />
      )}
    </div>
  );
};

export default Dashboard;