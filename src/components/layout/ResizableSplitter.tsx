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
      title="Drag to resize panels (Double-click to reset 50/50)"
      className="relative w-2.5 -mx-1 group cursor-col-resize select-none flex items-center justify-center z-30 transition-colors"
    >
      {/* 1px hairline divider with dynamic glow */}
      <div
        className={`w-[1px] h-full transition-colors duration-150 ${
          isDragging
            ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]'
            : 'bg-white/[0.08] group-hover:bg-zinc-600'
        }`}
      />

      {/* Modern Center Pill Grip */}
      <div
        className={`absolute w-1 rounded-full transition-all duration-150 flex items-center justify-center ${
          isDragging
            ? 'h-10 bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.9)] scale-110'
            : 'h-6 bg-zinc-700/80 group-hover:h-9 group-hover:bg-zinc-400'
        }`}
      />
    </div>
  );
};
