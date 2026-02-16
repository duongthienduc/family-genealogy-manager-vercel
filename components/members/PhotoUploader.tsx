import React, { useRef, useState } from 'react';
import { Loader2, User, Upload, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import Button from '../ui/Button';
import ImageCropper from '../ui/ImageCropper';
import { useLanguage } from '../../contexts/LanguageContext';
import { getThumbnailUrl } from '../../utils/imageUtils';
import { Gender } from '../../types';

interface PhotoUploaderProps {
  photoUrl: string;
  gender: Gender;
  onPhotoChange: (url: string) => void;
  isLoading?: boolean;
}

const PhotoUploader: React.FC<PhotoUploaderProps> = ({ 
  photoUrl, 
  gender, 
  onPhotoChange, 
  isLoading 
}) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [photoMessage, setPhotoMessage] = useState('');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) { 
        setPhotoStatus('error');
        setPhotoMessage(t('form.fileSizeError'));
        return;
    }

    const reader = new FileReader();
    reader.addEventListener('load', () => {
        setCropImageSrc(reader.result as string);
        if (fileInputRef.current) fileInputRef.current.value = '';
    });
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropImageSrc(null);
    await uploadToCloudinary(croppedBlob);
  };

  const uploadToCloudinary = async (fileBlob: Blob) => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
        setPhotoStatus('error');
        setPhotoMessage('Cloudinary config missing');
        console.error("Missing Cloudinary env vars");
        return;
    }

    setPhotoStatus('loading');
    setPhotoMessage(t('form.photoUploading') || 'Uploading...');

    try {
        const formData = new FormData();
        formData.append('file', fileBlob);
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
             onPhotoChange(data.secure_url);
             setPhotoStatus('success');
             setPhotoMessage(t('form.photoSuccess'));
             
             setTimeout(() => {
                setPhotoStatus((prev) => prev === 'success' ? 'idle' : prev);
                setPhotoMessage((prev) => prev === t('form.photoSuccess') ? '' : prev);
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
    onPhotoChange('');
    setPhotoStatus('idle');
    setPhotoMessage('');
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <>
      {cropImageSrc && (
          <ImageCropper 
            imageSrc={cropImageSrc} 
            onCropComplete={handleCropComplete} 
            onCancel={() => { setCropImageSrc(null); setPhotoStatus('idle'); }} 
          />
      )}

      <div className="flex flex-col items-center mb-6">
          <div className={`w-32 h-32 rounded-full flex items-center justify-center text-4xl border-4 mb-3 overflow-hidden relative group transition-all duration-300 shadow-md
             ${gender === Gender.MALE ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' : 
               gender === Gender.FEMALE ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800' : 
               'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}
             ${photoStatus === 'loading' ? 'opacity-70' : ''}`}>
              
              {photoStatus === 'loading' ? (
                  <Loader2 className="animate-spin text-slate-400" size={32} />
              ) : photoUrl ? (
                  <img src={getThumbnailUrl(photoUrl, 300, 300)} alt="Preview" className="w-full h-full object-cover" />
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
              onChange={handleFileSelect}
              disabled={isLoading}
          />
          
          <div className="flex flex-col items-center gap-2">
              <div className="flex gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={photoStatus === 'loading' || isLoading}>
                      {t('btn.uploadPhoto')}
                  </Button>
                  {photoUrl && (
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
    </>
  );
};

export default PhotoUploader;