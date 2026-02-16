import React from 'react';
import Modal from '../ui/Modal';
import { useLanguage } from '../../contexts/LanguageContext';
import { User, Shield } from 'lucide-react';
import { Role } from '../../types';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  role: Role;
  onChangePassword: () => void;
}

const AccountModal: React.FC<AccountModalProps> = ({ isOpen, onClose, username, role, onChangePassword }) => {
  const { t } = useLanguage();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('menu.viewAccount')} size="sm">
      <div className="flex flex-col items-center py-4 space-y-4">
        <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-200 dark:border-slate-700">
            {role === Role.ADMIN ? <Shield size={40} className="text-purple-500"/> : <User size={40} className="text-blue-500"/>}
        </div>
        
        <div className="text-center">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">{username}</h3>
            <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold border
                ${role === Role.ADMIN ? 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800' : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'}`}>
                {role}
            </span>
        </div>

        <div className="w-full pt-6 border-t border-slate-100 dark:border-slate-800">
             <button 
                onClick={() => { onClose(); onChangePassword(); }}
                className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
             >
                 {t('btn.changePassword')}
             </button>
        </div>
      </div>
    </Modal>
  );
};

export default AccountModal;