import React from 'react';
import { AuditLog } from '../../types';
import { FileText } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface AuditLogTableProps {
  logs: AuditLog[];
}

const AuditLogTable: React.FC<AuditLogTableProps> = ({ logs }) => {
  const { t } = useLanguage();

  return (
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
  );
};

export default AuditLogTable;