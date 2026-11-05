import React, { useState, useEffect } from 'react';
import { 
  X, 
  Database, 
  LogIn, 
  UserPlus, 
  LogOut, 
  CheckCircle2, 
  AlertCircle, 
  Cloud, 
  CloudUpload, 
  Key, 
  Settings2,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { CloudStorageService, CloudConfig } from '../../services/cloudStorageService';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { User } from '@supabase/supabase-js';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'config'>('signin');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Cloud Config state
  const [config, setConfig] = useState<CloudConfig>(CloudStorageService.getConfig());

  const { coderSessions, researchSessions, sharedContext } = useWorkspaceStore();

  useEffect(() => {
    if (isOpen) {
      CloudStorageService.getCurrentUser().then(setCurrentUser);
      setConfig(CloudStorageService.getConfig());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const { user, error } = await CloudStorageService.signIn(email, password);
    setLoading(false);

    if (error) {
      setMessage({ type: 'error', text: error });
    } else {
      setCurrentUser(user);
      setMessage({ type: 'success', text: `Welcome back, ${user?.email}!` });
      setTimeout(() => {
        setMessage(null);
        onClose();
      }, 1000);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const { user, error } = await CloudStorageService.signUp(email, password);
    setLoading(false);

    if (error) {
      setMessage({ type: 'error', text: error });
    } else {
      setCurrentUser(user);
      setMessage({ type: 'success', text: 'Account created! Verification email sent.' });
    }
  };

  const handleSignOut = async () => {
    await CloudStorageService.signOut();
    setCurrentUser(null);
    setMessage({ type: 'success', text: 'Signed out successfully.' });
  };

  const handleSaveConfig = () => {
    CloudStorageService.saveConfig(config);
    setMessage({ type: 'success', text: 'Supabase cloud configuration saved!' });
    setTimeout(() => setMessage(null), 1500);
  };

  const handleSyncNow = async () => {
    if (!currentUser) return;
    setLoading(true);
    setMessage(null);

    // Sync all coding and research sessions
    for (const session of coderSessions) {
      await CloudStorageService.syncConversation(session);
    }
    for (const session of researchSessions) {
      await CloudStorageService.syncConversation(session);
    }
    await CloudStorageService.syncSharedContext(sharedContext);

    setLoading(false);
    setMessage({ type: 'success', text: 'All conversations and shared context synced to PostgreSQL!' });
    setTimeout(() => setMessage(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-md flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#21262d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-700/60 flex items-center justify-center">
              <Database className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Cloud Sync & Authentication
              </h2>
              <p className="text-[11px] text-[#8b949e]">
                PostgreSQL Cloud Conversation Storage
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded text-[#8b949e] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Status Banner if Logged In */}
        {currentUser ? (
          <div className="p-5 space-y-4 text-xs font-sans">
            <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase block font-semibold">
                  Signed in as
                </span>
                <span className="text-white font-medium text-xs font-mono">{currentUser.email}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1 text-[11px] font-mono text-rose-400 hover:text-rose-300 hover:bg-rose-950/60 px-2 py-1 rounded transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-[#8b949e]">
                <span>Cloud Storage:</span>
                <span className="text-emerald-400 font-mono">Connected</span>
              </div>
              <div className="flex items-center justify-between text-[#8b949e]">
                <span>Stored Threads:</span>
                <span className="font-mono text-white">{coderSessions.length + researchSessions.length} sessions</span>
              </div>
            </div>

            <button
              onClick={handleSyncNow}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded font-medium text-xs transition-colors shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Syncing to Cloud...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Sync All Local Conversations to Cloud Now</span>
                </>
              )}
            </button>
          </div>
        ) : (
          /* Unauthenticated Tabs */
          <div className="flex flex-col">
            <div className="flex border-b border-[#21262d] bg-[#161b22] text-xs font-mono">
              <button
                onClick={() => { setActiveTab('signin'); setMessage(null); }}
                className={`flex-1 py-2 text-center transition-colors ${
                  activeTab === 'signin' ? 'border-b-2 border-emerald-500 text-white font-medium' : 'text-[#8b949e] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setActiveTab('signup'); setMessage(null); }}
                className={`flex-1 py-2 text-center transition-colors ${
                  activeTab === 'signup' ? 'border-b-2 border-emerald-500 text-white font-medium' : 'text-[#8b949e] hover:text-white'
                }`}
              >
                Create Account
              </button>
              <button
                onClick={() => { setActiveTab('config'); setMessage(null); }}
                className={`flex-1 py-2 text-center transition-colors ${
                  activeTab === 'config' ? 'border-b-2 border-emerald-500 text-white font-medium' : 'text-[#8b949e] hover:text-white'
                }`}
              >
                Cloud Config
              </button>
            </div>

            <div className="p-5">
              {activeTab === 'config' ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="text-[11px] font-mono text-[#8b949e] block mb-1">
                      Supabase Project URL:
                    </label>
                    <input
                      type="text"
                      placeholder="https://xyz.supabase.co"
                      value={config.supabaseUrl}
                      onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                      className="w-full bg-[#0d1117] border border-[#30363d] focus:border-emerald-500 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-[#8b949e] block mb-1">
                      Supabase Anon Public API Key:
                    </label>
                    <input
                      type="password"
                      placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                      value={config.supabaseAnonKey}
                      onChange={(e) => setConfig({ ...config, supabaseAnonKey: e.target.value })}
                      className="w-full bg-[#0d1117] border border-[#30363d] focus:border-emerald-500 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={handleSaveConfig}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-medium transition-colors"
                    >
                      Save Configuration
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={activeTab === 'signin' ? handleSignIn : handleSignUp} className="space-y-3 text-xs">
                  <div>
                    <label className="text-[11px] font-mono text-[#8b949e] block mb-1">
                      Email Address:
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="developer@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363d] focus:border-emerald-500 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-[#8b949e] block mb-1">
                      Password:
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363d] focus:border-emerald-500 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded text-xs font-medium transition-colors shadow-sm flex items-center justify-center gap-1.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : activeTab === 'signin' ? (
                      <>
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign In & Sync Conversations</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create Account</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Status Message */}
        {message && (
          <div
            className={`mx-5 mb-4 p-2.5 rounded text-xs flex items-center gap-2 font-mono ${
              message.type === 'success'
                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                : 'bg-rose-950/60 text-rose-300 border border-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Security Notice */}
        <div className="px-5 py-2.5 border-t border-[#21262d] bg-[#0d1117] flex items-center gap-2 text-[10px] text-[#8b949e]">
          <ShieldCheck className="w-3 h-3 text-emerald-400 flex-shrink-0" />
          <span>Local project files stay on your machine. API keys are never uploaded.</span>
        </div>
      </div>
    </div>
  );
};
