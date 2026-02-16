import React, { useState } from 'react';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import { useLanguage } from '../contexts/LanguageContext';
import * as familyService from '../services/familyService';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  isSelf?: boolean;
  onSuccess?: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ 
  isOpen, 
  onClose, 
  userId, 
  username, 
  isSelf = false,
  onSuccess 
}) => {
  const { t } = useLanguage();
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
        await familyService.changePassword(userId, newPassword);
        setNewPassword('');
        if (onSuccess) onSuccess();
        onClose();
    } catch (err: any) {
        setError(err.message || 'Failed to change password');
    } finally {
        setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSelf ? t('btn.changePassword') : `${t('admin.resetTitle')}: ${username}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            type="password"
            label={t('form.newPassword')}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="******"
            required
            autoFocus
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          
          <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
                  {t('btn.cancel')}
              </Button>
              <Button type="submit" isLoading={loading}>
                  {isSelf ? t('btn.save') : t('btn.reset')}
              </Button>
          </div>
      </form>
    </Modal>
  );
};

export default ChangePasswordModal;