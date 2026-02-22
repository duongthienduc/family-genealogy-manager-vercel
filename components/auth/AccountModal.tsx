import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { useLanguage } from '../../contexts/LanguageContext';
import { User, Shield, Mail, CheckCircle2, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { Role } from '../../types';
import Input from '../ui/Input';
import Button from '../ui/Button';
import * as familyService from '../../services/familyService';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  role: Role;
  onChangePassword: () => void;
  initialEmail?: string;
  isEmailVerified?: boolean;
  onEmailUpdated?: () => void;
}

const AccountModal: React.FC<AccountModalProps> = ({ 
    isOpen, onClose, username, role, onChangePassword, 
    initialEmail, isEmailVerified, onEmailUpdated 
}) => {
  const { t } = useLanguage();
  
  const [email, setEmail] = useState(initialEmail || '');
  const [verificationCode, setVerificationCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'editing' | 'verifying' | 'success'>('idle');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{text: string, type: 'error' | 'success'} | null>(null);

  useEffect(() => {
      setEmail(initialEmail || '');
      setStatus('idle');
      setMessage(null);
  }, [isOpen, initialEmail]);

  const handleUpdateEmail = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setMessage(null);
      try {
          await familyService.updateEmail(email);
          setStatus('verifying');
          setMessage({ text: t('account.codeSent'), type: 'success' });
          if (onEmailUpdated) onEmailUpdated();
      } catch (err: any) {
          setMessage({ text: err.message, type: 'error' });
      } finally {
          setLoading(false);
      }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setMessage(null);
      try {
          await familyService.verifyEmail(verificationCode);
          setStatus('success');
          setMessage({ text: t('account.emailVerified'), type: 'success' });
          if (onEmailUpdated) onEmailUpdated();
      } catch (err: any) {
          setMessage({ text: err.message, type: 'error' });
      } finally {
          setLoading(false);
      }
  };

  const getRoleBadge = () => {
    return role === Role.ADMIN 
        ? 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800'
        : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('menu.viewAccount')} size="sm">
      <div className="flex flex-col items-center py-4 space-y-6">
        
        {/* Header Profile Icon */}
        <div className="flex flex-col items-center space-y-2">
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-200 dark:border-slate-700 shadow-sm">
                {role === Role.ADMIN ? <Shield size={40} className="text-purple-500"/> : <User size={40} className="text-blue-500"/>}
            </div>
            <div className="text-center">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">{username}</h3>
                <span className={`inline-block mt-1 px-3 py-0.5 rounded-full text-xs font-bold border ${getRoleBadge()}`}>
                    {role}
                </span>
            </div>
        </div>

        {/* Email Section */}
        <div className="w-full bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Mail size={16} /> 
                {t('account.email')}
            </div>
            
            {status === 'idle' && (
                <>
                    {initialEmail ? (
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                                <span>{initialEmail}</span>
                                {isEmailVerified ? (
                                    <div title={t('account.verified')} className="flex items-center">
                                        <CheckCircle2 size={16} className="text-green-500" />
                                    </div>
                                ) : (
                                    <div title={t('account.unverified')} className="flex items-center">
                                        <AlertCircle size={16} className="text-amber-500" />
                                    </div>
                                )}
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => setStatus('editing')}>
                                {t('btn.edit')}
                            </Button>
                        </div>
                    ) : (
                        <Button variant="secondary" size="sm" className="w-full" onClick={() => setStatus('editing')}>
                            <PlusIcon className="w-4 h-4 mr-2" /> {t('account.addEmail')}
                        </Button>
                    )}
                    {!isEmailVerified && initialEmail && (
                         <div className="mt-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-2 rounded flex items-center gap-2">
                             <AlertCircle size={14} />
                             {t('account.unverifiedMsg')}
                             <button onClick={() => setStatus('editing')} className="underline font-medium ml-auto">
                                 {t('btn.verify')}
                             </button>
                         </div>
                    )}
                </>
            )}

            {status === 'editing' && (
                <form onSubmit={handleUpdateEmail} className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <Input 
                        type="email" 
                        value={email} 
                        onChange={e => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        required
                        autoFocus
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="ghost" onClick={() => setStatus('idle')} disabled={loading}>
                            {t('btn.cancel')}
                        </Button>
                        <Button type="submit" size="sm" isLoading={loading}>
                            {t('btn.save')} <ArrowRight size={14} className="ml-1" />
                        </Button>
                    </div>
                </form>
            )}

            {status === 'verifying' && (
                <form onSubmit={handleVerifyCode} className="space-y-3 animate-in fade-in slide-in-from-top-2">
                     <p className="text-xs text-slate-500 dark:text-slate-400">
                         {t('account.enterCode')} <strong>{email}</strong>
                         <span className="block text-[10px] opacity-70">(Check server console for code in this demo)</span>
                     </p>
                    <Input 
                        value={verificationCode} 
                        onChange={e => setVerificationCode(e.target.value)}
                        placeholder="123456"
                        className="text-center tracking-widest font-mono text-lg"
                        maxLength={6}
                        required
                        autoFocus
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="ghost" onClick={() => setStatus('editing')} disabled={loading}>
                            {t('btn.back')}
                        </Button>
                        <Button type="submit" size="sm" isLoading={loading}>
                            {t('btn.verify')}
                        </Button>
                    </div>
                </form>
            )}

            {status === 'success' && (
                <div className="flex flex-col items-center justify-center py-2 text-green-600 dark:text-green-400 animate-in zoom-in">
                    <CheckCircle2 size={32} className="mb-2" />
                    <p className="text-sm font-medium">{t('account.emailVerified')}</p>
                </div>
            )}

            {message && (
                <p className={`mt-3 text-xs ${message.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                    {message.text}
                </p>
            )}
        </div>

        {/* Change Password Button */}
        <div className="w-full pt-4 border-t border-slate-100 dark:border-slate-800">
             <button 
                onClick={() => { onClose(); onChangePassword(); }}
                className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors shadow-sm"
             >
                 {t('btn.changePassword')}
             </button>
        </div>
      </div>
    </Modal>
  );
};

// Helper for icon
const PlusIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 12h14"/><path d="M12 5v14"/></svg>
);

export default AccountModal;