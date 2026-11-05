import React, { useState } from 'react';
import { 
  Globe, 
  RotateCw, 
  ExternalLink, 
  Monitor, 
  Tablet, 
  Smartphone 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const AppPreviewView: React.FC = () => {
  const { previewUrl, setPreviewUrl } = useWorkspaceStore();
  const [currentUrl, setCurrentUrl] = useState(previewUrl);
  const [key, setKey] = useState(0);
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const handleRefresh = () => {
    setPreviewUrl(currentUrl);
    setKey(prev => prev + 1);
  };

  const getContainerWidth = () => {
    switch (deviceMode) {
      case 'mobile': return 'max-w-[375px]';
      case 'tablet': return 'max-w-[768px]';
      default: return 'w-full';
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d1117] text-[#c9d1d9] font-sans text-xs overflow-hidden select-none">
      {/* 1. Address Bar & Controls */}
      <div className="h-10 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-1.5 flex-1 max-w-lg">
          <Globe className="w-4 h-4 text-blue-400 flex-shrink-0" />
          <input
            type="text"
            value={currentUrl}
            onChange={(e) => setCurrentUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRefresh();
            }}
            placeholder="http://localhost:5173"
            className="flex-1 bg-[#0d1117] border border-[#30363d] rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
          />
          <button
            onClick={handleRefresh}
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="Reload Preview"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <a
            href={currentUrl}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="Open in External Browser"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Device Mode Toggles */}
        <div className="flex items-center gap-1 bg-[#0d1117] p-0.5 rounded border border-[#30363d]">
          <button
            onClick={() => setDeviceMode('desktop')}
            className={`p-1 rounded ${deviceMode === 'desktop' ? 'bg-[#21262d] text-white' : 'text-[#8b949e] hover:text-white'}`}
            title="Desktop Mode"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeviceMode('tablet')}
            className={`p-1 rounded ${deviceMode === 'tablet' ? 'bg-[#21262d] text-white' : 'text-[#8b949e] hover:text-white'}`}
            title="Tablet Mode"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeviceMode('mobile')}
            className={`p-1 rounded ${deviceMode === 'mobile' ? 'bg-[#21262d] text-white' : 'text-[#8b949e] hover:text-white'}`}
            title="Mobile Mode"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Iframe Preview Container */}
      <div className="flex-1 bg-[#010409] flex items-center justify-center p-3 overflow-hidden">
        <div className={`h-full ${getContainerWidth()} bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-200 border border-[#30363d]`}>
          <iframe
            key={key}
            src={previewUrl}
            title="Local Application Preview"
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      </div>
    </div>
  );
};
