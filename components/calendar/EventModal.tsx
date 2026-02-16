import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { CeremonialEvent } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { Trash2 } from 'lucide-react';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: CeremonialEvent) => void;
  onDelete?: (id: string) => void;
  initialData?: CeremonialEvent | null;
  isSaving?: boolean;
  isDeleting?: boolean;
}

const EventModal: React.FC<EventModalProps> = ({ 
  isOpen, onClose, onSave, onDelete, initialData, isSaving, isDeleting 
}) => {
  const { t } = useLanguage();
  
  const [formData, setFormData] = useState<CeremonialEvent>({
    id: crypto.randomUUID(),
    title: '',
    lunarDay: 1,
    lunarMonth: 1,
    type: 'ANNIVERSARY',
    description: '',
    lunarYear: undefined
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        id: crypto.randomUUID(),
        title: '',
        lunarDay: 1,
        lunarMonth: 1,
        type: 'ANNIVERSARY',
        description: '',
        lunarYear: undefined
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleChange = (field: keyof CeremonialEvent, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={initialData ? t('calendar.editEvent') : t('calendar.addEvent')} 
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-900 dark:text-white">
        <Input 
          label={t('calendar.eventTitle')} 
          value={formData.title} 
          onChange={(e) => handleChange('title', e.target.value)} 
          required 
        />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('calendar.lunarMonth')}
            </label>
            <select 
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
              value={formData.lunarMonth}
              onChange={(e) => handleChange('lunarMonth', Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
               {t('calendar.lunarDay')}
            </label>
            <select 
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
              value={formData.lunarDay}
              onChange={(e) => handleChange('lunarDay', Number(e.target.value))}
            >
              {Array.from({ length: 30 }, (_, i) => i + 1).map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
           <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
               {t('calendar.eventType')}
            </label>
            <select 
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
              value={formData.type}
              onChange={(e) => handleChange('type', e.target.value)}
            >
              <option value="ANNIVERSARY">{t('calendar.type.anniversary')}</option>
              <option value="FESTIVAL">{t('calendar.type.festival')}</option>
              <option value="OTHER">{t('calendar.type.other')}</option>
            </select>
          </div>
          
          <Input 
            type="number"
            label={t('calendar.specificYear')}
            value={formData.lunarYear || ''}
            onChange={(e) => handleChange('lunarYear', e.target.value ? Number(e.target.value) : undefined)}
            placeholder={t('calendar.recurring')}
          />
        </div>

        <div>
           <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
               {t('calendar.eventDesc')}
            </label>
           <textarea 
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm h-24 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary"
              value={formData.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
           />
        </div>

        <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
           {initialData && onDelete && (
             <Button 
               type="button" 
               variant="ghost" 
               className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-3"
               onClick={() => onDelete(formData.id)}
               isLoading={isDeleting}
             >
               <Trash2 size={16} className="mr-1"/> {t('btn.delete')}
             </Button>
           )}
           <div className={`flex space-x-2 ${!initialData ? 'ml-auto' : ''}`}>
             <Button variant="secondary" onClick={onClose} type="button" disabled={isSaving}>
               {t('btn.cancel')}
             </Button>
             <Button type="submit" isLoading={isSaving}>
               {t('btn.save')}
             </Button>
           </div>
        </div>
      </form>
    </Modal>
  );
};

export default EventModal;