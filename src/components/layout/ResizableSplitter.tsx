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
      title="Drag to resize Antigravity and ChatGPT windows (Double click to center 50/50)"
      className={`relative w-1.5 group cursor-col-resize select-none flex items-center justify-center transition-colors z-30 ${
        isDragging ? 'bg-[#3b82f6]' : 'bg-[#000000] hover:bg-[#383a3e]'
      } border-x border-[#1a1a1a] shadow-md`}
    >
      <div className={`w-0.5 h-6 rounded-full transition-opacity ${
        isDragging ? 'opacity-100 bg-white' : 'opacity-30 group-hover:opacity-100 bg-[#71767b]'
      }`} />
    </div>
  );
};
