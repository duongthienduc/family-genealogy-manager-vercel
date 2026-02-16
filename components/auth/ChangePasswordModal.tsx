import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { useLanguage } from '../../contexts/LanguageContext';
import * as familyService from '../../services/familyService';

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
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (newPassword !== confirmPassword) {
        setError(t('error.passwordMismatch'));
        setLoading(false);
        return;
    }

    try {
        await familyService.changePassword(userId, newPassword, isSelf ? currentPassword : undefined);
        setNewPassword('');
        setConfirmPassword('');
        setCurrentPassword('');
        if (onSuccess) onSuccess();
        onClose();
    } catch (err: any) {
        setError(err.message || 'Failed to change password');
    } finally {
        setLoading(false);
    }
  };

  const handleClose = () => {
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
      setError('');
      onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isSelf ? t('btn.changePassword') : `${t('admin.resetTitle')}: ${username}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
          {isSelf && (
              <Input 
                type="password"
                label={t('form.currentPassword')}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="******"
                required
                autoFocus
              />
          )}
          
          <Input 
            type="password"
            label={t('form.newPassword')}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="******"
            required
            autoFocus={!isSelf}
          />

          <Input 
            type="password"
            label={t('form.confirmPassword')}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="******"
            required
          />

          {error && <p className="text-red-500 text-sm">{error}</p>}
          
          <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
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