import React, { useCallback, useEffect, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const ResizableSplitter: React.FC = () => {
  const { splitRatio, setSplitRatio } = useWorkspaceStore();
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDoubleClick = useCallback(() => {
    setSplitRatio(50);
  }, [setSplitRatio]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const windowWidth = window.innerWidth;
      const newRatio = (e.clientX / windowWidth) * 100;
      setSplitRatio(newRatio);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, setSplitRatio]);

  return (
    <div
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      title="Drag to resize panels (Double click to center 50/50)"
      className={`relative w-2 group cursor-col-resize select-none flex items-center justify-center transition-colors z-20 ${
        isDragging ? 'bg-blue-600' : 'bg-[#161b22] hover:bg-blue-500/40'
      } border-x border-[#21262d]`}
    >
      <div className={`p-0.5 rounded transition-opacity ${
        isDragging ? 'opacity-100 text-white' : 'opacity-40 group-hover:opacity-100 text-[#8b949e]'
      }`}>
        <GripVertical className="w-3.5 h-3.5" />
      </div>
    </div>
  );
};
