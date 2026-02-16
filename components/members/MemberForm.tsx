import React, { useState } from 'react';
import { FamilyMember, Gender } from '../../types';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { Trash2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatName } from '../../utils/textUtils';
import PhotoUploader from './PhotoUploader';

interface MemberFormProps {
  initialData?: FamilyMember;
  allMembers: FamilyMember[];
  onSubmit: (data: FamilyMember) => void;
  onDelete?: (id: string) => void;
  onCancel: () => void;
  isSaving?: boolean;
  isDeleting?: boolean;
}

const MemberForm: React.FC<MemberFormProps> = ({ 
  initialData, 
  allMembers, 
  onSubmit, 
  onDelete, 
  onCancel,
  isSaving = false,
  isDeleting = false
}) => {
  const [formData, setFormData] = useState<FamilyMember>({
    id: crypto.randomUUID(),
    firstName: '',
    lastName: '',
    gender: Gender.MALE,
    isAlive: true,
    spouseIds: [],
    childrenIds: [],
    photoUrl: '',
    ...initialData
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { t, language } = useLanguage();
  
  const isLoading = isSaving || isDeleting;

  const handleChange = (field: keyof FamilyMember, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const possibleParents = allMembers.filter(m => m.id !== formData.id);

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }} className="space-y-4 text-slate-900 dark:text-white">
        
        <PhotoUploader 
            photoUrl={formData.photoUrl || ''} 
            gender={formData.gender} 
            onPhotoChange={(url) => handleChange('photoUrl', url)} 
            isLoading={isLoading} 
        />

        <div className="grid grid-cols-2 gap-4">
          <Input 
            label={t('form.firstName')} 
            value={formData.firstName} 
            onChange={e => handleChange('firstName', e.target.value)} 
            required 
            disabled={isLoading}
          />
          <Input 
            label={t('form.lastName')} 
            value={formData.lastName} 
            onChange={e => handleChange('lastName', e.target.value)} 
            required 
            disabled={isLoading}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('form.gender')}</label>
             <select 
               className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
               value={formData.gender}
               onChange={e => handleChange('gender', e.target.value)}
               disabled={isLoading}
             >
               <option value={Gender.MALE}>{t('gender.male')}</option>
               <option value={Gender.FEMALE}>{t('gender.female')}</option>
               <option value={Gender.OTHER}>{t('gender.other')}</option>
             </select>
          </div>
          <div className="flex items-end pb-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                  <input 
                      type="checkbox" 
                      checked={!formData.isAlive} 
                      onChange={e => handleChange('isAlive', !e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 disabled:opacity-50"
                      disabled={isLoading}
                  />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('form.deceasedCheck')}</span>
              </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input 
            type="date" 
            label={t('form.dob')} 
            value={formData.birthDate || ''} 
            onChange={e => handleChange('birthDate', e.target.value)} 
            disabled={isLoading}
          />
          {!formData.isAlive && (
            <Input 
              type="date" 
              label={t('form.dod')} 
              value={formData.deathDate || ''} 
              onChange={e => handleChange('deathDate', e.target.value)} 
              disabled={isLoading}
            />
          )}
        </div>

         <div className="grid grid-cols-2 gap-4">
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('form.father')}</label>
             <select 
               className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
               value={formData.fatherId || ''}
               onChange={e => handleChange('fatherId', e.target.value === '' ? undefined : e.target.value)}
               disabled={isLoading}
             >
               <option value="">{t('form.unknown')}</option>
               {possibleParents.filter(m => m.gender === Gender.MALE).map(p => (
                   <option key={p.id} value={p.id}>{formatName(p.firstName, p.lastName, language)}</option>
               ))}
             </select>
          </div>
          <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('form.mother')}</label>
             <select 
               className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
               value={formData.motherId || ''}
               onChange={e => handleChange('motherId', e.target.value === '' ? undefined : e.target.value)}
               disabled={isLoading}
             >
               <option value="">{t('form.unknown')}</option>
               {possibleParents.filter(m => m.gender === Gender.FEMALE).map(p => (
                   <option key={p.id} value={p.id}>{formatName(p.firstName, p.lastName, language)}</option>
               ))}
             </select>
          </div>
        </div>

         <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('form.spouse')}</label>
             <select 
               className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
               value={formData.spouseIds[0] || ''}
               onChange={e => handleChange('spouseIds', e.target.value ? [e.target.value] : [])}
               disabled={isLoading}
             >
               <option value="">{t('form.none')}</option>
               {possibleParents.map(p => (
                   <option key={p.id} value={p.id}>{formatName(p.firstName, p.lastName, language)}</option>
               ))}
             </select>
          </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('form.bio')}</label>
          <textarea 
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm h-24 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              value={formData.notes || ''}
              onChange={e => handleChange('notes', e.target.value)}
              disabled={isLoading}
          />
        </div>

        <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          {initialData && onDelete ? (
              <Button 
                  type="button" 
                  variant="ghost" 
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-3" 
                  onClick={() => setShowDeleteConfirm(true)}
                  isLoading={isDeleting}
                  disabled={isLoading}
              >
                  {!isDeleting && <Trash2 size={16} className="mr-1"/>} {t('btn.delete')}
              </Button>
          ) : <div></div>}
          <div className="flex space-x-2">
              <Button variant="secondary" onClick={onCancel} type="button" disabled={isLoading}>{t('btn.cancel')}</Button>
              <Button type="submit" isLoading={isSaving} disabled={isLoading}>{t('btn.save')}</Button>
          </div>
        </div>
      </form>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title={t('form.deleteConfirmTitle')}
        size="sm"
      >
        <div className="space-y-4">
            <div className="flex items-center gap-3 text-amber-600 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800">
                <AlertTriangle size={24} className="shrink-0" />
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {t('form.deleteConfirm')}
                </p>
            </div>
            
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
               {t('form.deleteConfirm')}
            </p>

            <div className="flex justify-end gap-3 pt-2">
                <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)} disabled={isDeleting}>
                    {t('btn.cancel')}
                </Button>
                <Button 
                    variant="danger" 
                    onClick={() => {
                        if (initialData && onDelete) onDelete(initialData.id);
                    }} 
                    isLoading={isDeleting}
                >
                    {t('btn.delete')}
                </Button>
            </div>
        </div>
      </Modal>
    </>
  );
};

export default MemberForm;