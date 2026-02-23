import React, { useEffect, useState } from 'react';
import { User, Role } from '../../types';
import * as familyService from '../../services/familyService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Trash2, Shield, User as UserIcon, Key, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import ChangePasswordModal from '../auth/ChangePasswordModal';

interface UserManagementProps {
  currentUser: string;
}

const UserManagement: React.FC<UserManagementProps> = ({ currentUser }) => {
  const { t } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  
  // Reset Password Modal State
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  
  // Form State
  const [newUser, setNewUser] = useState({
      username: '',
      password: '',
      role: Role.READ_ONLY
  });

  const loadUsers = async () => {
      setIsLoading(true);
      const data = await familyService.getUsers();
      setUsers(data);
      setIsLoading(false);
  };

  useEffect(() => {
      loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsCreating(true);
      setError('');
      try {
          await familyService.createUser(newUser);
          setNewUser({ username: '', password: '', role: Role.READ_ONLY });
          await loadUsers();
      } catch (err: any) {
          setError(err.message);
      } finally {
          setIsCreating(false);
      }
  };

  const handleDelete = async (id: string) => {
      if (!confirm(t('admin.confirmDelete'))) return;
      try {
          await familyService.deleteUser(id);
          await loadUsers();
      } catch (err: any) {
          alert(err.message);
      }
  };

  const getRoleBadge = (role: Role) => {
      switch(role) {
          case Role.ADMIN: return <span className="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">ADMIN</span>;
          case Role.EDITOR: return <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200">EDITOR</span>;
          default: return <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">READ ONLY</span>;
      }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-bold uppercase text-slate-500 mb-4">{t('admin.createUser')}</h3>
          <form onSubmit={handleCreate} className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                  <Input 
                    label={t('login.username')}
                    value={newUser.username}
                    onChange={e => setNewUser({...newUser, username: e.target.value})}
                    placeholder="e.g. cousin_vinny"
                    required
                  />
              </div>
              <div className="flex-1 w-full">
                  <Input 
                    type="password"
                    label={t('login.password')}
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                    placeholder="******"
                    required
                  />
              </div>
              <div className="flex-1 w-full">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('admin.role')}</label>
                  <select 
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
                      value={newUser.role}
                      onChange={e => setNewUser({...newUser, role: e.target.value as Role})}
                  >
                      <option value={Role.READ_ONLY}>READ ONLY</option>
                      <option value={Role.EDITOR}>EDITOR</option>
                      <option value={Role.ADMIN}>ADMIN</option>
                  </select>
              </div>
              <Button type="submit" isLoading={isCreating}>{t('btn.create')}</Button>
          </form>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-300 font-medium">
                  <tr>
                      <th className="px-4 py-3">{t('login.username')}</th>
                      <th className="px-4 py-3">{t('account.email')}</th>
                      <th className="px-4 py-3">{t('admin.role')}</th>
                      <th className="px-4 py-3">{t('stats.auditTime')}</th>
                      <th className="px-4 py-3 text-right">{t('table.actions')}</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                          <td className="px-4 py-3 font-medium flex items-center gap-2">
                             {u.role === Role.ADMIN ? <Shield size={16} className="text-purple-500"/> : <UserIcon size={16} className="text-slate-400"/>}
                             {u.username} 
                             {u.username === currentUser && <span className="text-xs text-slate-400 ml-1">({t('admin.you')})</span>}
                          </td>
                          <td className="px-4 py-3">
                            {u.email ? (
                               <div className="flex items-center gap-1.5">
                                  <span className="text-slate-600 dark:text-slate-400">{u.email}</span>
                                  {u.emailVerified ? (
                                    <div title={t('account.verified')} className="flex items-center">
                                        <CheckCircle2 size={14} className="text-green-500" />
                                    </div>
                                  ) : (
                                     <div title={t('account.unverified')} className="flex items-center">
                                        <AlertCircle size={14} className="text-amber-500" />
                                     </div>
                                  )}
                               </div>
                            ) : (
                               <span className="text-slate-400 text-xs italic">--</span>
                            )}
                          </td>
                          <td className="px-4 py-3">{getRoleBadge(u.role)}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                  <button 
                                      onClick={() => setResetTarget(u)}
                                      className="text-slate-400 hover:text-blue-500 transition-colors"
                                      title={t('admin.resetTitle')}
                                  >
                                      <Key size={16} />
                                  </button>
                                  {u.username !== currentUser && (
                                      <button 
                                        onClick={() => handleDelete(u.id)}
                                        className="text-slate-400 hover:text-red-500 transition-colors"
                                        title={t('btn.delete')}
                                      >
                                          <Trash2 size={16} />
                                      </button>
                                  )}
                              </div>
                          </td>
                      </tr>
                  ))}
                  {users.length === 0 && !isLoading && (
                      <tr><td colSpan={5} className="p-4 text-center text-slate-400">No users found</td></tr>
                  )}
              </tbody>
          </table>
      </div>

      {resetTarget && (
          <ChangePasswordModal 
            isOpen={true}
            onClose={() => setResetTarget(null)}
            userId={resetTarget.id}
            username={resetTarget.username}
            onSuccess={() => alert(t('toast.passwordChanged'))}
          />
      )}
    </div>
  );
};

export default UserManagement;