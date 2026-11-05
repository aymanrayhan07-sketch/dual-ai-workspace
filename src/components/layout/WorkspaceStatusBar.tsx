import React from 'react';
import { Bot, Compass, Folder, Cpu, GitBranch, ShieldCheck } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const WorkspaceStatusBar: React.FC = () => {
  const { 
    coderProvider, 
    coderModel, 
    coderStatus, 
    researchProvider, 
    researchModel, 
    researchStatus, 
    activeProjectPath,
    models
  } = useWorkspaceStore();

  const coderModelInfo = models.find((m) => m.id === coderModel);
  const researchModelInfo = models.find((m) => m.id === researchModel);

  return (
    <footer className="h-6 border-t border-[#21262d] bg-[#0d1117] px-3 flex items-center justify-between text-[11px] font-mono text-[#8b949e] select-none flex-shrink-0">
      {/* Left Agent Status */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-[#c9d1d9]">
          <Bot className="w-3 h-3 text-blue-400" />
          <span className="text-blue-300 font-medium">Coder:</span>
          <span>{coderModelInfo?.name || coderModel}</span>
          <span className="text-[10px] px-1 bg-[#161b22] border border-[#30363d] rounded uppercase text-[#8b949e]">
            {coderProvider}
          </span>
          <span className={`w-1.5 h-1.5 rounded-full ${
            coderStatus === 'idle' ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
          }`} />
          <span className="text-[10px] capitalize text-[#8b949e]">{coderStatus.replace('_', ' ')}</span>
        </div>

        <div className="h-3 w-px bg-[#30363d]" />

        {/* Directory and Git */}
        <div className="hidden sm:flex items-center gap-1.5 truncate max-w-[280px]">
          <Folder className="w-3 h-3 text-amber-400" />
          <span className="truncate">{activeProjectPath}</span>
        </div>

        <div className="hidden md:flex items-center gap-1 text-[#8b949e]">
          <GitBranch className="w-3 h-3 text-purple-400" />
          <span>main</span>
        </div>
      </div>

      {/* Right Agent Status */}
      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-1 text-emerald-400 text-[10px]">
          <ShieldCheck className="w-3 h-3" />
          <span>BYOK Security Sandbox Active</span>
        </div>

        <div className="h-3 w-px bg-[#30363d] hidden lg:block" />

        <div className="flex items-center gap-1.5 text-[#c9d1d9]">
          <Compass className="w-3 h-3 text-purple-400" />
          <span className="text-purple-300 font-medium">Research:</span>
          <span>{researchModelInfo?.name || researchModel}</span>
          <span className="text-[10px] px-1 bg-[#161b22] border border-[#30363d] rounded uppercase text-[#8b949e]">
            {researchProvider}
          </span>
          <span className={`w-1.5 h-1.5 rounded-full ${
            researchStatus === 'idle' ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
          }`} />
        </div>
      </div>
    </footer>
  );
};
