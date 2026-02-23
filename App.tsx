import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Outlet, Link } from 'react-router-dom';
import { useLanguage } from './contexts/LanguageContext';
import * as familyService from './services/familyService';
import { FamilyMember, TreeStats, Role, User as UserType } from './types';
import { INITIAL_MEMBERS } from './constants';
import FamilyTree, { FamilyTreeRef } from './components/visualization/FamilyTree';
import MemberTable from './components/members/MemberTable';
import Dashboard from './components/dashboard/Dashboard';
import UserManagement from './components/admin/UserManagement';
import CalendarView from './components/calendar/CalendarView';
import MemberDetail from './components/members/MemberDetail';
import MemberForm from './components/members/MemberForm';
import AccountModal from './components/auth/AccountModal';
import ChangePasswordModal from './components/auth/ChangePasswordModal';
import Modal from './components/ui/Modal';
import Button from './components/ui/Button';
import Input from './components/ui/Input';
import { Toast, ToastMessage } from './components/ui/Toast';
import { formatName } from './utils/textUtils';
import { 
  User, Key, LogOut, Search, Moon, Sun, Plus, ImageDown,
  LayoutDashboard, List, Network, Menu, Shield, Globe, Users, Loader2, Calendar as CalendarIcon,
  ChevronDown
} from 'lucide-react';

// --- Login Page Component ---
const LoginPage: React.FC<{
  onLogin: (e: React.FormEvent) => void;
  isLoading: boolean;
  error: string;
  username: string;
  setUsername: (s: string) => void;
  password: string;
  setPassword: (s: string) => void;
  rememberMe: boolean;
  setRememberMe: (b: boolean) => void;
}> = ({ onLogin, isLoading, error, username, setUsername, password, setPassword, rememberMe, setRememberMe }) => {
  const { t, language, setLanguage } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4 transition-colors">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-300">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-blue-600/20 mb-4">
            <Network className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{t('app.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">{t('app.subtitle')}</p>
        </div>

        <form onSubmit={onLogin} className="space-y-4">
          <Input 
              id="username"
              name="username"
              autoComplete="username"
              label={t('login.username')}
              value={username} 
              onChange={e => setUsername(e.target.value)}
              placeholder="admin"
              disabled={isLoading}
          />
          <Input 
              id="password"
              name="password"
              autoComplete="current-password"
              type="password"
              label={t('login.password')}
              value={password} 
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••"
              disabled={isLoading}
          />
          
          <label className="flex items-center space-x-2 cursor-pointer">
              <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              />
              <span className="text-sm text-slate-600 dark:text-slate-400">{t('login.rememberMe')}</span>
          </label>

          {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-center gap-2">
                  <Shield size={16} /> {error}
              </div>
          )}

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              {t('login.enter')}
          </Button>
          
          <div className="text-center">
               <div className="flex justify-center gap-4 mt-4">
                  <button type="button" onClick={() => setLanguage('vi')} className={`text-sm font-medium ${language === 'vi' ? 'text-blue-600' : 'text-slate-400'}`}>Tiếng Việt</button>
                  <span className="text-slate-300">|</span>
                  <button type="button" onClick={() => setLanguage('en')} className={`text-sm font-medium ${language === 'en' ? 'text-blue-600' : 'text-slate-400'}`}>English</button>
               </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- App Component ---
const App: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [token, setToken] = useState('');
  const [currentUser, setCurrentUser] = useState<{username: string, role: Role, id: string, email?: string, emailVerified?: boolean} | null>(null);
  
  // Data State
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [stats, setStats] = useState<TreeStats>({
    totalMembers: 0, livingMembers: 0, deceasedMembers: 0, generations: 0, averageLifespan: 0
  });
  
  // UI State
  const [searchTerm, setSearchTerm] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // User Menu State
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Login Form State
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Initialize Dark Mode
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Auth Persistence & DB Setup
  useEffect(() => {
    const initAuth = async () => {
        await familyService.runMigrations();
        const storedToken = localStorage.getItem('family_tree_token') || sessionStorage.getItem('family_tree_token');
        
        if (storedToken) {
            try {
                const user = await familyService.validateSession(storedToken);
                if (user) {
                    setToken(storedToken);
                    setCurrentUser(user);
                    setIsAuthenticated(true);
                    familyService.setAdminToken(storedToken);
                } else {
                    localStorage.removeItem('family_tree_token');
                    sessionStorage.removeItem('family_tree_token');
                }
            } catch (e) {
                console.error("Auth check failed", e);
                localStorage.removeItem('family_tree_token');
                sessionStorage.removeItem('family_tree_token');
            }
        }
        setIsAuthChecking(false);
    };
    initAuth();
  }, []);

  // Fetch Data
  const loadData = async () => {
    const data = await familyService.getMembers();
    if (data.length > 0) {
        setMembers(data);
        setStats(familyService.calculateStats(data));
    } else {
        setMembers(INITIAL_MEMBERS);
        setStats(familyService.calculateStats(INITIAL_MEMBERS));
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
        loadData();
    }
  }, [isAuthenticated]);

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const refreshSession = async () => {
      if (token) {
          try {
              const user = await familyService.validateSession(token);
              if (user) setCurrentUser(user);
          } catch (e) {
              console.error("Failed to refresh session", e);
          }
      }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoginLoading(true);
    setLoginError('');
    
    try {
        const result = await familyService.login(loginPassword, loginUsername);
        
        if (result) {
            setToken(result.token);
            const userFull = await familyService.validateSession(result.token);
            setCurrentUser(userFull || { username: result.username, role: result.role, id: result.userId });
            setIsAuthenticated(true);
            const storage = rememberMe ? localStorage : sessionStorage;
            storage.setItem('family_tree_token', result.token);
            addToast(`Welcome back, ${result.username}!`, 'success');
        } else {
            setLoginError(t('login.error'));
        }
    } catch (err) {
        setLoginError(t('login.error'));
    } finally {
        setIsLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setToken('');
    setCurrentUser(null);
    setMembers([]);
    localStorage.removeItem('family_tree_token');
    sessionStorage.removeItem('family_tree_token');
    navigate('/login');
  };

  const handleSaveMember = async (member: FamilyMember) => {
      try {
          await familyService.saveMember(member);
          await loadData();
          setIsAdding(false);
          setIsEditing(false);
          setSelectedMember(null);
          addToast(t('toast.saveSuccess'), 'success');
      } catch (e) {
          console.error(e);
          addToast(t('toast.saveError'), 'error');
      }
  };

  const handleDeleteMember = async (id: string) => {
      try {
          await familyService.deleteMember(id);
          await loadData();
          setIsEditing(false);
          setSelectedMember(null);
          addToast(t('toast.deleteSuccess'), 'success');
      } catch (e) {
          console.error(e);
          addToast(t('toast.deleteError'), 'error');
      }
  };

  const handleMemberClick = useCallback((m: FamilyMember) => {
      setSelectedMember(m);
  }, []);

  const isAdmin = currentUser?.role === Role.ADMIN || currentUser?.role === Role.EDITOR;
  const isSuperAdmin = currentUser?.role === Role.ADMIN;

  // --- Page Components ---

  const Layout = () => {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white flex flex-col transition-colors h-screen">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-16 shrink-0 z-30 relative">
        <div className="h-full px-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 md:gap-8">
                <Link to="/" className="flex items-center gap-2 font-bold text-xl text-blue-600 dark:text-blue-400 shrink-0">
                    <Network />
                    <span className="hidden md:inline">{t('app.title')}</span>
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-1">
                    <Link to="/tree">
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className={location.pathname === '/tree' ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}
                        >
                            <Network size={16} className="mr-2" /> {t('nav.tree')}
                        </Button>
                    </Link>
                    
                    <Link to="/list">
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className={location.pathname === '/list' ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}
                        >
                            <List size={16} className="mr-2" /> {t('nav.table')}
                        </Button>
                    </Link>

                    <Link to="/calendar">
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className={location.pathname === '/calendar' ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}
                        >
                            <CalendarIcon size={16} className="mr-2" /> {t('nav.calendar')}
                        </Button>
                    </Link>
                    
                    {/* Administration Dropdown - Visible to all Admins */}
                    {isAdmin && (
                        <div 
                            className="relative"
                            onMouseEnter={() => setIsAdminMenuOpen(true)}
                            onMouseLeave={() => setIsAdminMenuOpen(false)}
                        >
                            <button 
                                className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                                    ['/users', '/stats'].includes(location.pathname) 
                                    ? 'bg-blue-600 text-white dark:bg-blue-600 dark:text-white' 
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                                onClick={() => setIsAdminMenuOpen(!isAdminMenuOpen)}
                            >
                                <Shield size={16} className="mr-1" />
                                {t('nav.administration')}
                                <ChevronDown size={14} className={`ml-0.5 transition-transform ${isAdminMenuOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isAdminMenuOpen && (
                                <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-1 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-left">
                                    <Link 
                                        to="/stats"
                                        onClick={() => setIsAdminMenuOpen(false)}
                                        className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${location.pathname === '/stats' ? 'text-blue-600 dark:text-blue-400 font-medium bg-slate-50 dark:bg-slate-700/50' : 'text-slate-700 dark:text-slate-300'}`}
                                    >
                                        <LayoutDashboard size={16} /> {t('nav.stats')}
                                    </Link>

                                    {isSuperAdmin && (
                                        <>
                                            <div className="h-px bg-slate-100 dark:bg-slate-700 my-1"></div>
                                            <Link 
                                                to="/users"
                                                onClick={() => setIsAdminMenuOpen(false)}
                                                className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${location.pathname === '/users' ? 'text-blue-600 dark:text-blue-400 font-medium bg-slate-50 dark:bg-slate-700/50' : 'text-slate-700 dark:text-slate-300'}`}
                                            >
                                                <Users size={16} /> {t('admin.users')}
                                            </Link>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </nav>
            </div>

            <div className="flex items-center gap-2 flex-1 justify-end">
                {/* Search Bar - Hide in certain views */}
                {!['/calendar', '/users', '/stats'].includes(location.pathname) && (
                    <div className="relative max-w-xs w-full hidden sm:block">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                            type="text" 
                            placeholder={t('search.placeholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-700/50 border-none rounded-full text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200 transition-colors"
                        />
                    </div>
                )}

                 {/* Theme Toggle */}
                 <button 
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                 >
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                 </button>
                 
                 {/* Language Toggle */}
                 <button 
                    onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
                    className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    title={language === 'vi' ? "Switch to English" : "Chuyển sang Tiếng Việt"}
                 >
                    <Globe size={20} />
                 </button>

                 <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-2 hidden sm:block"></div>
                 
                 {/* User Menu */}
                 <div 
                    className="relative" 
                    ref={userMenuRef}
                    onMouseEnter={() => setIsUserMenuOpen(true)}
                    onMouseLeave={() => setIsUserMenuOpen(false)}
                 >
                     <button 
                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                        className="flex items-center gap-2 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
                        title={t('menu.account')}
                     >
                         <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-sm">
                             <User size={20} />
                         </div>
                     </button>

                     {isUserMenuOpen && (
                         <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-2 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                             <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                                 <p className="text-xs text-slate-500 dark:text-slate-400">{t('menu.signedInAs')}</p>
                                 <p className="font-semibold text-slate-800 dark:text-white truncate" title={currentUser?.username}>{currentUser?.username}</p>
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
                 
                 {/* Mobile Menu Toggle */}
                 <button className="md:hidden p-2 text-slate-500" onClick={() => setSidebarOpen(!sidebarOpen)}>
                    <Menu />
                 </button>
            </div>
        </div>
      </header>
      
      {/* Mobile Nav Drawer */}
      {sidebarOpen && (
          <div className="md:hidden fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}>
              <div className="w-64 h-full bg-white dark:bg-slate-900 p-4 shadow-xl animate-in slide-in-from-left duration-200" onClick={e => e.stopPropagation()}>
                  <div className="flex flex-col gap-2 mt-4">
                    <Link to="/tree" onClick={() => setSidebarOpen(false)}>
                        <Button 
                            variant={location.pathname === '/tree' ? 'primary' : 'ghost'} 
                            className="w-full justify-start"
                        >
                            <Network size={16} className="mr-2" /> {t('nav.tree')}
                        </Button>
                    </Link>
                    <Link to="/list" onClick={() => setSidebarOpen(false)}>
                         <Button 
                            variant={location.pathname === '/list' ? 'primary' : 'ghost'} 
                            className="w-full justify-start"
                        >
                            <List size={16} className="mr-2" /> {t('nav.table')}
                        </Button>
                    </Link>
                    <Link to="/calendar" onClick={() => setSidebarOpen(false)}>
                        <Button 
                            variant={location.pathname === '/calendar' ? 'primary' : 'ghost'} 
                            className="w-full justify-start"
                        >
                            <CalendarIcon size={16} className="mr-2" /> {t('nav.calendar')}
                        </Button>
                    </Link>
                    
                    {isAdmin && (
                        <>
                            <div className="h-px bg-slate-100 dark:bg-slate-800 my-2"></div>
                            <div className="px-3 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('nav.administration')}</div>
                            
                            <Link to="/stats" onClick={() => setSidebarOpen(false)}>
                                <Button 
                                    variant={location.pathname === '/stats' ? 'primary' : 'ghost'} 
                                    className="w-full justify-start"
                                >
                                    <LayoutDashboard size={16} className="mr-2" /> {t('nav.stats')}
                                </Button>
                            </Link>

                            {isSuperAdmin && (
                                <Link to="/users" onClick={() => setSidebarOpen(false)}>
                                    <Button 
                                        variant={location.pathname === '/users' ? 'primary' : 'ghost'} 
                                        className="w-full justify-start"
                                    >
                                        <Users size={16} className="mr-2" /> {t('admin.users')}
                                    </Button>
                                </Link>
                            )}
                        </>
                    )}
                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-2"></div>
                    {isAdmin && (
                        <Button className="justify-start w-full" onClick={() => { setIsAdding(true); setSidebarOpen(false); }}>
                            <Plus size={16} className="mr-2" /> {t('btn.addMember')}
                        </Button>
                    )}
                  </div>
              </div>
          </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        <div className="h-full overflow-y-auto p-4 md:p-6 scroll-smooth">
           <div className="max-w-7xl mx-auto h-full pb-20 md:pb-0">
               <Outlet />
           </div>
        </div>

        {/* Floating Add Button for Admins (visible on tree/list views) */}
        {isAdmin && (location.pathname === '/tree' || location.pathname === '/list') && (
            <div className="fixed bottom-6 right-6 z-40">
                <button
                    onClick={() => setIsAdding(true)}
                    className="p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg hover:shadow-xl hover:shadow-blue-600/30 transition-all duration-300 transform hover:scale-110 flex items-center justify-center group"
                    title={t('btn.addMember')}
                >
                    <Plus size={28} />
                    <span className="max-w-0 overflow-hidden group-hover:max-w-xs group-hover:ml-2 transition-all duration-300 ease-in-out whitespace-nowrap font-semibold">
                        {t('btn.addMember')}
                    </span>
                </button>
            </div>
        )}
      </main>
      </div>
    );
  };

  const TreePage = () => {
    const treeRef = useRef<FamilyTreeRef>(null);
    return (
      <>
        <div className="h-[calc(100vh-8rem)] bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden relative">
            <FamilyTree 
              ref={treeRef}
              members={members} 
              onMemberClick={handleMemberClick}
              searchTerm={searchTerm}
              isDarkMode={isDarkMode}
            />
        </div>
        {/* View Switcher & Export */}
        <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end pointer-events-none">
             <div className="pointer-events-auto flex flex-col gap-3 items-end">
                <button
                    onClick={() => treeRef.current?.exportPng()}
                    className="p-4 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 border border-slate-200 dark:border-slate-600 flex items-center justify-center group"
                    title={t('btn.exportPng')}
                >
                    <ImageDown size={24} />
                    <span className="max-w-0 overflow-hidden group-hover:max-w-xs group-hover:ml-3 transition-all duration-300 ease-in-out whitespace-nowrap font-semibold text-sm">
                        {t('btn.exportPng')}
                    </span>
                </button>
                <Link to="/list">
                    <button
                        className="p-4 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 border border-slate-200 dark:border-slate-600 flex items-center justify-center group"
                        title={t('btn.switchToTable')}
                    >
                        <List size={24} />
                        <span className="max-w-0 overflow-hidden group-hover:max-w-xs group-hover:ml-3 transition-all duration-300 ease-in-out whitespace-nowrap font-semibold text-sm">
                            {t('nav.table')}
                        </span>
                    </button>
                </Link>
                {/* Spacer for Add Button if admin */}
                {isAdmin && <div className="h-14 w-14"></div>}
             </div>
        </div>
      </>
    );
  };

  const TablePage = () => {
    return (
      <>
        <MemberTable 
          members={members} 
          onMemberClick={handleMemberClick}
          onEdit={(m) => { setSelectedMember(m); setIsEditing(true); }}
          onDelete={handleDeleteMember}
          isAdmin={isAdmin}
          searchTerm={searchTerm}
        />
         {/* View Switcher */}
         <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end pointer-events-none">
             <div className="pointer-events-auto flex flex-col gap-3 items-end">
                <Link to="/tree">
                    <button
                        className="p-4 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 border border-slate-200 dark:border-slate-600 flex items-center justify-center group"
                        title={t('btn.switchToTree')}
                    >
                        <Network size={24} />
                        <span className="max-w-0 overflow-hidden group-hover:max-w-xs group-hover:ml-3 transition-all duration-300 ease-in-out whitespace-nowrap font-semibold text-sm">
                            {t('nav.tree')}
                        </span>
                    </button>
                </Link>
                 {/* Spacer for Add Button if admin */}
                 {isAdmin && <div className="h-14 w-14"></div>}
             </div>
        </div>
      </>
    );
  };

  // --- Main Render ---

  if (isAuthChecking) {
      return (
          <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4 transition-colors">
              <div className="animate-spin text-blue-600 dark:text-blue-400 mb-4">
                  <Loader2 size={48} />
              </div>
              <p className="text-slate-500 dark:text-slate-400">Loading...</p>
          </div>
      );
  }

  return (
    <>
      <Routes>
        <Route 
            path="/login" 
            element={!isAuthenticated ? (
                <LoginPage 
                  onLogin={handleLogin} 
                  isLoading={isLoginLoading} 
                  error={loginError}
                  username={loginUsername}
                  setUsername={setLoginUsername}
                  password={loginPassword}
                  setPassword={setLoginPassword}
                  rememberMe={rememberMe}
                  setRememberMe={setRememberMe}
                />
            ) : <Navigate to="/" replace />} 
        />
        
        <Route element={isAuthenticated ? <Layout /> : <Navigate to="/login" replace />}>
            <Route path="/" element={<Navigate to="/tree" replace />} />
            <Route path="/tree" element={<TreePage />} />
            <Route path="/list" element={<TablePage />} />
            <Route path="/calendar" element={<CalendarView isAdmin={isAdmin} />} />
            
            {/* Admin Routes */}
            <Route path="/stats" element={isAdmin ? <Dashboard stats={stats} members={members} isDarkMode={isDarkMode} isAdmin={isAdmin} /> : <Navigate to="/" />} />
            <Route path="/users" element={isSuperAdmin && currentUser ? <UserManagement currentUser={currentUser.username} /> : <Navigate to="/" />} />
            
            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>

      {/* Global Modals */}
      <Modal 
        isOpen={!!selectedMember && !isEditing}
        onClose={() => setSelectedMember(null)}
        title={selectedMember ? formatName(selectedMember.firstName, selectedMember.lastName, language) : ''}
        size="lg"
      >
        {selectedMember && (
            <MemberDetail 
                member={selectedMember} 
                allMembers={members} 
                onClose={() => setSelectedMember(null)}
                onEdit={(m) => setIsEditing(true)}
                isAdmin={isAdmin}
            />
        )}
      </Modal>

      <Modal 
        isOpen={isAdding || isEditing} 
        onClose={() => { setIsAdding(false); setIsEditing(false); }}
        title={isAdding ? t('form.addTitle') : t('form.editTitle')}
        size="lg"
      >
          <MemberForm 
            initialData={isEditing && selectedMember ? selectedMember : undefined}
            allMembers={members}
            onSubmit={handleSaveMember}
            onCancel={() => { setIsAdding(false); setIsEditing(false); }}
            onDelete={isEditing ? handleDeleteMember : undefined}
            isSaving={false}
            isDeleting={false}
          />
      </Modal>
      
      {currentUser && (
        <>
            <AccountModal 
                isOpen={isAccountModalOpen}
                onClose={() => setIsAccountModalOpen(false)}
                username={currentUser.username}
                role={currentUser.role}
                initialEmail={currentUser.email}
                isEmailVerified={currentUser.emailVerified}
                onChangePassword={() => { setIsAccountModalOpen(false); setIsChangePasswordOpen(true); }}
                onEmailUpdated={refreshSession}
            />
            
            <ChangePasswordModal 
                isOpen={isChangePasswordOpen}
                onClose={() => setIsChangePasswordOpen(false)}
                userId={currentUser.id}
                username={currentUser.username}
                isSelf={true}
                onSuccess={() => addToast(t('toast.passwordChanged'), 'success')}
            />
        </>
      )}

      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          {toasts.map(toast => (
            <Toast key={toast.id} toast={toast} onClose={removeToast} />
          ))}
      </div>
    </>
  );
};

export default App;