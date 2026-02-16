import React from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';

interface TreeControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

const TreeControls: React.FC<TreeControlsProps> = ({ onZoomIn, onZoomOut, onResetZoom }) => {
  return (
      <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-10">
         <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur p-1 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
            <button onClick={onZoomIn} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300 transition-colors" title="Zoom In">
                <Plus size={18} />
            </button>
            <button onClick={onZoomOut} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300 transition-colors" title="Zoom Out">
                <Minus size={18} />
            </button>
             <button onClick={onResetZoom} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300 transition-colors" title="Reset View">
                <RotateCcw size={18} />
            </button>
         </div>
      </div>
  );
};

export default TreeControls;