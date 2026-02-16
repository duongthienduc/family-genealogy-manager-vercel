import React, { useState, useEffect, useRef } from 'react';
import { FamilyMember, Gender } from '../types';
import Button from './Button';
import Input from './Input';
import Modal from './Modal';
import { Trash2, Upload, User, X, Loader2, CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatName } from '../utils/textUtils';
import { getThumbnailUrl } from '../utils/imageUtils';

interface MemberFormProps {
  initialData?: FamilyMember;
  allMembers: FamilyMember[];
  onSubmit: (data: FamilyMember) => void;
  onDelete?: (id: string) => void;
  onCancel: () => void;
  isSaving?: boolean;
  isDeleting?: boolean;
}

// Utility to resize image before upload to save bandwidth/storage
const resizeImage = (file: File, maxWidth = 800): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const elem = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round(height * (maxWidth / width));
          width = maxWidth;
        }

        elem.width = width;
        elem.height = height;
        const ctx = elem.getContext('2d');
        if (!ctx) {
            reject(new Error("Canvas context failed"));
            return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        
        // Export as JPEG with 0.8 quality
        ctx.canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Blob creation failed"));
        }, 'image/jpeg', 0.8);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Photo upload states
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [photoMessage, setPhotoMessage] = useState('');

  const isLoading = isSaving || isDeleting;

  const handleChange = (field: keyof FamilyMember, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
        setPhotoStatus('error');
        setPhotoMessage('Cloudinary config missing');
        console.error("Missing Cloudinary env vars");
        return;
    }

    setPhotoStatus('loading');
    setPhotoMessage(t('form.photoUploading') || 'Optimizing & Uploading...'); // Optional translation fallback

    // Validation
    if (file.size > 10 * 1024 * 1024) { // 10MB Hard Limit (we resize anyway, but good to check)
        setPhotoStatus('error');
        setPhotoMessage(t('form.fileSizeError'));
        return;
    }

    try {
        // 1. Client-side Resize
        const optimizedBlob = await resizeImage(file, 800);
        
        // 2. Upload to Cloudinary
        const formData = new FormData();
        formData.append('file', optimizedBlob);
        formData.append('upload_preset', uploadPreset); 
        formData.append('cloud_name', cloudName);

        const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Upload failed');
        }

        const data = await response.json();
        
        if (data.secure_url) {
             handleChange('photoUrl', data.secure_url);
             setPhotoStatus('success');
             setPhotoMessage(t('form.photoSuccess'));
             
             // Clear success message after 3 seconds
             setTimeout(() => {
                if (photoStatus === 'success') {
                    setPhotoMessage('');
                }
             }, 3000);
        } else {
             throw new Error('No url returned');
        }

    } catch (error) {
         console.error("Cloudinary Error:", error);
         setPhotoStatus('error');
         setPhotoMessage(t('form.photoError'));
    }
  };

  const handleRemovePhoto = () => {
    handleChange('photoUrl', '');
    setPhotoStatus('idle');
    setPhotoMessage('');
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const possibleParents = allMembers.filter(m => m.id !== formData.id);

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }} className="space-y-4 text-slate-900 dark:text-white">
        {/* Photo Upload Section */}
        <div className="flex flex-col items-center mb-6">
          <div className={`w-32 h-32 rounded-full flex items-center justify-center text-4xl border-4 mb-3 overflow-hidden relative group transition-all duration-300 shadow-md
             ${formData.gender === Gender.MALE ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' : 
               formData.gender === Gender.FEMALE ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800' : 
               'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}
             ${photoStatus === 'loading' ? 'opacity-70' : ''}`}>
              
              {photoStatus === 'loading' ? (
                  <Loader2 className="animate-spin text-slate-400" size={32} />
              ) : formData.photoUrl ? (
                  <img src={getThumbnailUrl(formData.photoUrl, 300, 300)} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                  <User size={48} />
              )}
              
              {!isLoading && photoStatus !== 'loading' && (
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="text-white" size={28} />
                  </div>
              )}
          </div>
          
          <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handlePhotoUpload}
              disabled={isLoading}
          />
          
          <div className="flex flex-col items-center gap-2">
              <div className="flex gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={photoStatus === 'loading' || isLoading}>
                      {t('btn.uploadPhoto')}
                  </Button>
                  {formData.photoUrl && (
                      <Button type="button" size="sm" variant="ghost" onClick={handleRemovePhoto} disabled={isLoading} className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                          <X size={16} />
                      </Button>
                  )}
              </div>
              
              {/* Feedback Message */}
              {photoMessage && (
                  <div className={`text-xs flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1 
                      ${photoStatus === 'error' ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                      {photoStatus === 'error' ? <AlertCircle size={12} /> : photoStatus === 'success' ? <CheckCircle2 size={12} className="text-green-500" /> : <Loader2 size={12} className="animate-spin" />}
                      {photoMessage}
                  </div>
              )}
          </div>
        </div>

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
                      checked={formData.isAlive} 
                      onChange={e => handleChange('isAlive', e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 disabled:opacity-50"
                      disabled={isLoading}
                  />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('form.living')}</span>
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
          <Input 
            type="date" 
            label={t('form.dod')} 
            value={formData.deathDate || ''} 
            onChange={e => handleChange('deathDate', e.target.value)} 
            disabled={formData.isAlive || isLoading}
          />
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