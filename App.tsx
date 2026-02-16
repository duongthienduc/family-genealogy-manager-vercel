import React, { useState, useEffect, useRef } from 'react';
import { FamilyMember, Role, TreeStats } from './types';
import * as familyService from './services/familyService';
import FamilyTree from './components/FamilyTree';
import MemberTable from './components/MemberTable';
import Dashboard from './components/Dashboard';
import Modal from './components/Modal';
import MemberForm from './components/MemberForm';
import MemberDetail from './components/MemberDetail';
import UserManagement from './components/admin/UserManagement';
import ChangePasswordModal from './components/ChangePasswordModal';
import AccountModal from './components/AccountModal';
import Button from './components/Button';
import Input from './components/Input';
import { Network, Search, Plus, Download, Lock, Loader2, Moon, Sun, Table, BarChart3, Users as UsersIcon, Key, LogOut, User } from 'lucide-react';
import { useLanguage } from './contexts/LanguageContext';
import { Toast, ToastMessage, ToastType } from './components/Toast';
import { formatName, normalizeSearchText } from './utils/textUtils';

const App: React.FC = () => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'tree' | 'table' | 'dashboard'>('tree');
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  
  // Login State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Modal states
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isUserMgmtOpen, setIsUserMgmtOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Menu State
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  
  // Action Loading States
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const { t, language, setLanguage } = useLanguage();

  // Derived Permissions
  const canEdit = userRole === Role.ADMIN || userRole === Role.EDITOR;
  const isAdmin = userRole === Role.ADMIN;

  // Load Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Close User Menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const newMode = !prev;
      if (newMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
      return newMode;
    });
  };

  const loadData = async () => {
    setLoading(true);
    const data = await familyService.getMembers();
    setMembers(data);
    setLoading(false);
  };

  const verifyStoredToken = async (token: string, storedRole: Role, storedUsername: string, storedUserId: string) => {
      await familyService.verifyToken(token);
      // Auto-run migrations on re-auth from token as well
      familyService.runMigrations(); 
      setUserRole(storedRole);
      setCurrentUsername(storedUsername);
      setCurrentUserId(storedUserId);
  };

  useEffect(() => {
    // Check both localStorage (remember me) and sessionStorage (active session)
    const storedToken = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    // Ensure we parse the stored role correctly, defaulting to READ_ONLY if invalid/missing
    let storedRole = (localStorage.getItem('auth_role') || sessionStorage.getItem('auth_role')) as Role;
    // Map legacy 'USER' to 'READ_ONLY' if stored
    if ((storedRole as any) === 'USER') storedRole = Role.READ_ONLY;

    const storedUser = localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user') || '';
    const storedUserId = localStorage.getItem('auth_user_id') || sessionStorage.getItem('auth_user_id') || '';

    if (storedToken) {
        verifyStoredToken(storedToken, storedRole || Role.READ_ONLY, storedUser, storedUserId);
    }
  }, []);

  useEffect(() => {
    if (userRole) {
        loadData();
    }
  }, [userRole]);

  // Toast Helpers
  const addToast = (message: string, type: ToastType) => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoggingIn(true);
      setLoginError('');

      try {
          const result = await familyService.login(password, username);
          
          if (result) {
              const { token, role, username: resUsername, userId } = result;
              
              // Save token based on 'Remember Me' preference
              const storage = rememberMe ? localStorage : sessionStorage;
              storage.setItem('auth_token', token);
              storage.setItem('auth_role', role);
              storage.setItem('auth_user', resUsername);
              storage.setItem('auth_user_id', userId);

              // Trigger migrations automatically on login
              await familyService.runMigrations();
              setUserRole(role);
              setCurrentUsername(resUsername);
              setCurrentUserId(userId);
          } else {
              setLoginError(t('login.error'));
          }
      } catch (err) {
          setLoginError('Server error occurred');
      } finally {
          setIsLoggingIn(false);
      }
  };

  const handleLogout = () => {
    setUserRole(null);
    setCurrentUsername('');
    setCurrentUserId('');
    setIsLoginModalOpen(false);
    setUsername('');
    setPassword('');
    setRememberMe(false);
    familyService.setAdminToken('');
    setMembers([]);
    // Clear both storages
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_role');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_user_id');
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_role');
    sessionStorage.removeItem('auth_user');
    sessionStorage.removeItem('auth_user_id');
  };

  const handleSaveMember = async (data: FamilyMember) => {
    setIsSaving(true);
    try {
        await familyService.saveMember(data);
        await loadData();
        setIsAdding(false);
        setIsEditing(false);
        if (selectedMember && selectedMember.id === data.id) {
            setSelectedMember(data); 
        }
        addToast(t('toast.saveSuccess'), 'success');
    } catch (e) {
        addToast(t('toast.saveError'), 'error');
    } finally {
        setIsSaving(false);
    }
  };

  const handleDeleteMember = async (id: string) => {
    setIsDeleting(true);
    try {
        await familyService.deleteMember(id);
        await loadData();
        setSelectedMember(null);
        setIsEditing(false);
        addToast(t('toast.deleteSuccess'), 'success');
    } catch (e) {
        addToast(t('toast.deleteError'), 'error');
    } finally {
        setIsDeleting(false);
    }
  };

  const handleExport = async () => {
      await familyService.exportData();
  }

  // Filter for search suggestion dropdown
  const filteredMembers = members.filter(m => {
    const fullName = formatName(m.firstName, m.lastName, language);
    return normalizeSearchText(fullName).includes(normalizeSearchText(searchTerm));
  });

  const stats: TreeStats = familyService.calculateStats(members);

  if (!userRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <div className="absolute top-4 right-4 flex gap-2">
           <button onClick={() => setLanguage('vi')} className={`px-2 py-1 rounded text-sm font-medium ${language === 'vi' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>VI</button>
           <button onClick={() => setLanguage('en')} className={`px-2 py-1 rounded text-sm font-medium ${language === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>EN</button>
           <button onClick={toggleTheme} className="p-1.5 rounded bg-slate-700 text-slate-300 hover:text-white">
             {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
           </button>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center border dark:border-slate-800">
          <div className="w-16 h-16 bg-blue-600 rounded-xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-blue-500/30">
             <Network className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{t('app.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-8">{t('app.subtitle')}</p>
          
          {!isLoginModalOpen ? (
            <div className="space-y-3">
                <Button className="w-full justify-center" size="lg" onClick={() => setIsLoginModalOpen(true)}>
                <Lock className="mr-2" size={18} /> {t('login.admin')}
                </Button>
            </div>
          ) : (
             <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-3 text-left">
                     <Input 
                        type="text" 
                        label={t('login.username')}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="e.g. admin"
                        autoFocus
                        disabled={isLoggingIn}
                     />
                     <Input 
                        type="password" 
                        label={t('login.password')} 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        error={loginError}
                        disabled={isLoggingIn}
                     />
                </div>
                <div className="flex items-center">
                    <input
                        id="remember-me"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                        disabled={isLoggingIn}
                    />
                    <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-700 dark:text-slate-300">
                        {t('login.rememberMe')}
                    </label>
                </div>
                <div className="space-y-2">
                    <Button type="submit" className="w-full justify-center" size="lg" isLoading={isLoggingIn}>
                        {t('login.enter')}
                    </Button>
                     <Button type="button" variant="ghost" className="w-full justify-center" size="sm" onClick={() => { setIsLoginModalOpen(false); setLoginError(''); }}>
                        {t('login.back')}
                    </Button>
                </div>
             </form>
          )}
        </div>
      </div>
    );
  }

  const ViewIcon = ({ active, children, onClick, title }: any) => (
      <button 
          onClick={onClick}
          title={title}
          className={`p-2 rounded-md transition-all ${active ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-500' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-600/50'}`}
      >
          {children}
      </button>
  );

  return (
    <div className="h-screen w-full flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200 overflow-hidden">
      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <Toast key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </div>

      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10 shadow-sm transition-colors duration-200 h-16 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Network className="text-white" size={18} />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white hidden sm:block">{t('app.title')}</span>
          </div>
          
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
             <ViewIcon 
                active={view === 'tree'} 
                onClick={() => setView('tree')}
                title={t('nav.tree')}
             >
                 <Network size={18} />
             </ViewIcon>
             <ViewIcon 
                active={view === 'table'} 
                onClick={() => setView('table')}
                title={t('nav.table')}
             >
                 <Table size={18} />
             </ViewIcon>
             <ViewIcon 
                active={view === 'dashboard'} 
                onClick={() => setView('dashboard')}
                title={t('nav.stats')}
             >
                 <BarChart3 size={18} />
             </ViewIcon>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
                 <button onClick={() => setLanguage('vi')} className={`px-2 py-0.5 rounded text-xs font-bold ${language === 'vi' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>VI</button>
                 <button onClick={() => setLanguage('en')} className={`px-2 py-0.5 rounded text-xs font-bold ${language === 'en' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>EN</button>
             </div>
             
             <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors hidden sm:block">
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
             </button>

             <div className="relative hidden lg:block">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                 <input 
                    type="text" 
                    placeholder={t('search.placeholder')} 
                    className="pl-9 pr-4 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 border-transparent focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-blue-500 rounded-full w-48 transition-all dark:text-white dark:placeholder-slate-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                 />
                 {searchTerm && filteredMembers.length > 0 && (
                    <div className="absolute top-full mt-2 w-full bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-100 dark:border-slate-700 py-2 max-h-60 overflow-y-auto z-20">
                        {filteredMembers.map(m => (
                            <div key={m.id} className="px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer text-sm dark:text-slate-200" onClick={() => { setSelectedMember(m); setSearchTerm(''); }}>
                                {formatName(m.firstName, m.lastName, language)}
                            </div>
                        ))}
                    </div>
                 )}
             </div>

             {/* Admin: User Management */}
             {isAdmin && (
                 <Button size="sm" variant="secondary" onClick={() => setIsUserMgmtOpen(true)} className="hidden sm:flex" title={t('admin.users')}>
                     <UsersIcon size={16} />
                 </Button>
             )}

             {/* Add Member: Admin or Editor */}
             {canEdit && (
                <Button size="sm" onClick={() => setIsAdding(true)}>
                    <Plus size={16} className="mr-1" /> <span className="hidden sm:inline">{t('btn.addMember')}</span>
                </Button>
             )}
             
             <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-2 hidden sm:block"></div>
             
             {/* User Menu */}
             <div className="relative" ref={userMenuRef}>
                 <button 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
                    title={t('menu.account')}
                 >
                     <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
                         {currentUsername[0]?.toUpperCase()}
                     </div>
                 </button>

                 {isUserMenuOpen && (
                     <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-2 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                         <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                             <p className="text-xs text-slate-500 dark:text-slate-400">{t('menu.signedInAs')}</p>
                             <p className="font-semibold text-slate-800 dark:text-white truncate" title={currentUsername}>{currentUsername}</p>
                         </div>
                         
                         <button 
                            onClick={() => { setIsUserMenuOpen(false); setIsAccountModalOpen(true); }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                         >
                             <User size={16} className="text-slate-400" /> {t('menu.viewAccount')}
                         </button>
                         
                         <button 
                            onClick={() => { setIsUserMenuOpen(false); setIsChangePasswordOpen(true); }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                         >
                             <Key size={16} className="text-slate-400" /> {t('btn.changePassword')}
                         </button>

                         <div className="h-px bg-slate-100 dark:bg-slate-700 my-1"></div>

                         <button 
                            onClick={() => { setIsUserMenuOpen(false); handleLogout(); }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
                         >
                             <LogOut size={16} /> {t('btn.logout')}
                         </button>
                     </div>
                 )}
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow overflow-hidden relative flex flex-col h-[calc(100vh-4rem)]">
        {loading ? (
           <div className="flex items-center justify-center h-full">
              <Loader2 className="animate-spin text-blue-600" size={32} />
           </div>
        ) : view === 'tree' ? (
           <div className="flex-1 p-4 h-full">
              <div className="h-full w-full bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden relative">
                 <div className="absolute top-4 left-4 z-10 flex gap-2">
                    <Button variant="secondary" size="sm" onClick={handleExport}>
                        <Download size={14} className="mr-2" /> {t('btn.export')}
                    </Button>
                 </div>
                 <FamilyTree members={members} onMemberClick={setSelectedMember} searchTerm={searchTerm} isDarkMode={isDarkMode} />
              </div>
           </div>
        ) : view === 'table' ? (
            <div className="flex-1 p-4 h-full overflow-y-auto">
                <div className="max-w-7xl mx-auto">
                     <MemberTable 
                        members={members} 
                        onMemberClick={setSelectedMember}
                        onEdit={(m) => { setSelectedMember(m); setIsEditing(true); }}
                        onDelete={handleDeleteMember}
                        isAdmin={canEdit} // Pass canEdit instead of isAdmin to allow Editors
                        searchTerm={searchTerm}
                     />
                </div>
            </div>
        ) : (
            <div className="max-w-7xl mx-auto px-4 py-8 overflow-y-auto h-full w-full">
                <Dashboard 
                    stats={stats} 
                    members={members} 
                    isDarkMode={isDarkMode}
                    isAdmin={isAdmin} // Dashboard audit log is strictly Admin only
                />
            </div>
        )}
      </main>

      {/* Detail Modal */}
      <Modal 
        isOpen={!!selectedMember && !isEditing} 
        onClose={() => setSelectedMember(null)} 
        title={selectedMember ? formatName(selectedMember.firstName, selectedMember.lastName, language) : ""}
        size="lg"
      >
        {selectedMember && (
            <MemberDetail 
                member={selectedMember} 
                allMembers={members}
                onClose={() => setSelectedMember(null)}
                onEdit={() => setIsEditing(true)}
                isAdmin={canEdit} // Allow Editors to see Edit button
            />
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal 
        isOpen={isAdding || isEditing} 
        onClose={() => { if (!isSaving && !isDeleting) { setIsAdding(false); setIsEditing(false); } }} 
        title={isAdding ? t('form.addTitle') : t('form.editTitle')}
      >
        <div className="relative">
            <MemberForm 
                initialData={isEditing && selectedMember ? selectedMember : undefined}
                allMembers={members}
                onSubmit={handleSaveMember}
                onDelete={isEditing ? handleDeleteMember : undefined}
                onCancel={() => { setIsAdding(false); setIsEditing(false); }}
                isSaving={isSaving}
                isDeleting={isDeleting}
            />
        </div>
      </Modal>

      {/* User Management Modal */}
      <Modal
         isOpen={isUserMgmtOpen}
         onClose={() => setIsUserMgmtOpen(false)}
         title={t('admin.manageUsers')}
         size="lg"
      >
         <UserManagement currentUser={currentUsername} />
      </Modal>

      {/* Account Info Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        username={currentUsername}
        role={userRole || Role.READ_ONLY}
        onChangePassword={() => setIsChangePasswordOpen(true)}
      />

      {/* Change Password Modal (Self) */}
      <ChangePasswordModal
         isOpen={isChangePasswordOpen}
         onClose={() => setIsChangePasswordOpen(false)}
         userId={currentUserId}
         username={currentUsername}
         isSelf={true}
         onSuccess={() => addToast(t('toast.passwordChanged'), 'success')}
      />

    </div>
  );
};

export default App;