import React, { useState, useCallback } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import Button from './Button';
import { getCroppedImg } from '../../utils/canvasUtils';
import { ZoomIn, ZoomOut, Check, X } from 'lucide-react';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedBlob: Blob) => void;
  onCancel: () => void;
}

const ImageCropper: React.FC<ImageCropperProps> = ({ imageSrc, onCropComplete, onCancel }) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropChange = (crop: { x: number; y: number }) => {
    setCrop(crop);
  };

  const onZoomChange = (zoom: number) => {
    setZoom(zoom);
  };

  const onCropCompleteHandler = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      if (croppedBlob) {
        onCropComplete(croppedBlob);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black/90 text-white animate-in fade-in duration-200">
      <div className="flex-1 relative w-full h-full bg-black">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={1}
          onCropChange={onCropChange}
          onCropComplete={onCropCompleteHandler}
          onZoomChange={onZoomChange}
          objectFit="contain"
          showGrid={true}
        />
      </div>
      
      <div className="bg-slate-900 border-t border-slate-800 p-6 flex flex-col gap-4 shrink-0 safe-area-bottom">
        <div className="flex items-center gap-4 max-w-md mx-auto w-full">
          <ZoomOut size={20} className="text-slate-400" />
          <input
            type="range"
            value={zoom}
            min={1}
            max={3}
            step={0.1}
            aria-labelledby="Zoom"
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <ZoomIn size={20} className="text-slate-400" />
        </div>

        <div className="flex justify-center gap-4">
          <Button variant="secondary" onClick={onCancel} disabled={isProcessing}>
            <X size={18} className="mr-2" /> Cancel
          </Button>
          <Button onClick={handleSave} isLoading={isProcessing}>
            <Check size={18} className="mr-2" /> Crop & Save
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ImageCropper;