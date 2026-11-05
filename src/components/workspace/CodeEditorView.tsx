import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Search, 
  Replace, 
  FileCode, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const CodeEditorView: React.FC = () => {
  const { 
    openFiles, 
    activeEditorPath, 
    openFileInEditor, 
    closeEditorFile, 
    updateEditorFileContent, 
    saveEditorFile 
  } = useWorkspaceStore();

  const [isSearching, setIsSearching] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeFile = openFiles.find(f => f.path === activeEditorPath) || openFiles[0];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeFile) {
          handleSave();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setIsSearching(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFile]);

  const handleSave = async () => {
    if (!activeFile) return;
    const ok = await saveEditorFile(activeFile.path);
    if (ok) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }
  };

  const handleReplaceAll = () => {
    if (!activeFile || !searchTerm) return;
    const newContent = activeFile.content.replaceAll(searchTerm, replaceTerm);
    updateEditorFileContent(activeFile.path, newContent);
  };

  if (!activeFile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-xs text-[#8b949e] p-6 space-y-2 bg-[#0d1117]">
        <FileCode className="w-8 h-8 text-[#30363d]" />
        <p>No file open in editor.</p>
        <p className="text-[11px]">Select a file from the Project Explorer or ask the Coding Agent to create one.</p>
      </div>
    );
  }

  const lines = activeFile.content.split('\n');

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d1117] text-[#c9d1d9] font-mono text-xs overflow-hidden select-none">
      {/* 1. Tab Bar */}
      <div className="h-9 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between px-2 overflow-x-auto select-none flex-shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {openFiles.map((file) => {
            const isActive = file.path === activeFile.path;
            return (
              <div
                key={file.path}
                onClick={() => openFileInEditor(file.path)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-t text-xs cursor-pointer border-t-2 transition-colors ${
                  isActive
                    ? 'bg-[#0d1117] border-blue-500 text-white font-medium'
                    : 'bg-[#161b22] border-transparent text-[#8b949e] hover:bg-[#21262d] hover:text-[#c9d1d9]'
                }`}
              >
                <FileCode className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                <span className="truncate max-w-[130px]">{file.name}</span>
                {file.isDirty && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" title="Unsaved changes" />
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeEditorFile(file.path);
                  }}
                  className="p-0.5 hover:bg-[#30363d] rounded text-[#8b949e] hover:text-white"
                  title="Close tab"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => setIsSearching(!isSearching)}
            className={`p-1 rounded transition-colors ${isSearching ? 'bg-[#30363d] text-white' : 'text-[#8b949e] hover:text-white'}`}
            title="Search & Replace (Ctrl+F)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleSave}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-colors ${
              activeFile.isDirty
                ? 'bg-blue-600 hover:bg-blue-500 text-white font-semibold'
                : 'bg-[#21262d] text-[#8b949e] hover:text-white'
            }`}
            title="Save file (Ctrl+S)"
          >
            {saveSuccess ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 text-[11px]">Saved</span>
              </>
            ) : (
              <>
                <Save className="w-3 h-3" />
                <span className="text-[11px]">Save</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Optional Search & Replace Bar */}
      {isSearching && (
        <div className="p-2 bg-[#161b22] border-b border-[#30363d] flex items-center gap-2 text-xs flex-wrap">
          <div className="flex items-center gap-1 bg-[#0d1117] border border-[#30363d] rounded px-2 py-0.5">
            <Search className="w-3 h-3 text-[#8b949e]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Find..."
              className="bg-transparent text-white focus:outline-none w-36 text-xs font-mono"
            />
          </div>
          <div className="flex items-center gap-1 bg-[#0d1117] border border-[#30363d] rounded px-2 py-0.5">
            <Replace className="w-3 h-3 text-[#8b949e]" />
            <input
              type="text"
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              placeholder="Replace..."
              className="bg-transparent text-white focus:outline-none w-36 text-xs font-mono"
            />
          </div>
          <button
            onClick={handleReplaceAll}
            className="px-2 py-1 bg-[#21262d] hover:bg-[#30363d] rounded text-[11px] text-[#c9d1d9] hover:text-white"
          >
            Replace All
          </button>
          <button
            onClick={() => setIsSearching(false)}
            className="p-1 text-[#8b949e] hover:text-white ml-auto"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3. Editor Body: Line Numbers + Textarea */}
      <div className="flex-1 flex overflow-hidden relative select-text">
        {/* Line Numbers */}
        <div className="w-12 bg-[#0d1117] border-r border-[#21262d] py-3 pr-2 select-none text-right text-[11px] text-[#484f58] font-mono leading-relaxed overflow-hidden">
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Textarea Code Input */}
        <div className="flex-1 overflow-auto relative">
          <textarea
            ref={textareaRef}
            value={activeFile.content}
            onChange={(e) => updateEditorFileContent(activeFile.path, e.target.value)}
            spellCheck={false}
            className="w-full h-full bg-[#0d1117] text-[#e6edf3] p-3 text-[12px] font-mono leading-relaxed resize-none focus:outline-none whitespace-pre selection:bg-blue-600/40"
          />
        </div>
      </div>

      {/* 4. Status Bar */}
      <div className="h-6 px-3 bg-[#161b22] border-t border-[#30363d] flex items-center justify-between text-[10px] text-[#8b949e]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-blue-400">{activeFile.path}</span>
          <span>{lines.length} lines</span>
          <span>{activeFile.content.length} characters</span>
        </div>
        <div className="flex items-center gap-2">
          {activeFile.isDirty ? (
            <span className="text-amber-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Unsaved changes
            </span>
          ) : (
            <span className="text-emerald-400 flex items-center gap-1">
              <Check className="w-3 h-3" /> Synced to disk
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
