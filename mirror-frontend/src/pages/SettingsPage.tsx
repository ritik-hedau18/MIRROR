import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserSettings, updateUserSettings, hardDeleteAccount } from '../services/user-service';
import DataDeleteModal from '../components/privacy/DataDeleteModal';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [aiProvider, setAiProvider] = useState<'ollama' | 'groq'>('ollama');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await getUserSettings();
        if (settings && settings.aiProvider) {
          setAiProvider(settings.aiProvider);
        }
      } catch (err) {
        console.error('Failed to load user settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleProviderChange = async (provider: 'ollama' | 'groq') => {
    setUpdating(true);
    setSuccessMsg(null);
    setError(null);
    try {
      await updateUserSettings({ aiProvider: provider });
      setAiProvider(provider);
      setSuccessMsg(`AI provider updated to ${provider === 'ollama' ? 'Ollama' : 'Groq'} successfully.`);
    } catch (err) {
      console.error('Failed to update provider:', err);
      setError('Could not update AI provider settings.');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await hardDeleteAccount();
      setShowDeleteModal(false);
      logout();
      navigate('/');
    } catch (err) {
      console.error('Failed to delete account:', err);
      setError('An error occurred during account deletion.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-400">Retrieving security parameters...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Account & Privacy Settings</h1>
        <p className="text-slate-400 text-sm">Configure AI models, manage email targets, and request cascades.</p>
      </div>

      {successMsg && (
        <div className="max-w-2xl p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="max-w-2xl p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      <div className="glass-card rounded-2xl p-6 border border-white/5 space-y-8 max-w-2xl bg-[#0f172a]/30">
        {/* AI Selection */}
        <div>
          <h3 className="text-lg font-bold text-white mb-1">AI Processing Provider</h3>
          <p className="text-xs text-slate-400 mb-4">
            Select which engine should analyze your journal entries and extract emotional vectors.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Ollama Option */}
            <button
              onClick={() => handleProviderChange('ollama')}
              disabled={updating}
              className={`p-4 rounded-xl border text-left transition ${
                aiProvider === 'ollama'
                  ? 'bg-indigo-600/10 border-indigo-500 text-indigo-300'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-200'
              }`}
            >
              <div className="font-bold text-sm text-white mb-1">Ollama (Local Llama 3.2)</div>
              <p className="text-[11px] leading-relaxed">
                Processes all journal logs locally on your machine. Maximum privacy. Requires local Ollama server running.
              </p>
            </button>

            {/* Groq Option */}
            <button
              onClick={() => handleProviderChange('groq')}
              disabled={updating}
              className={`p-4 rounded-xl border text-left transition ${
                aiProvider === 'groq'
                  ? 'bg-indigo-600/10 border-indigo-500 text-indigo-300'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-200'
              }`}
            >
              <div className="font-bold text-sm text-white mb-1">Groq Cloud (Llama 3.3)</div>
              <p className="text-[11px] leading-relaxed">
                Submits journal text to Groq Cloud for ultra-fast, high-accuracy inference. Requires active internet connection.
              </p>
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="pt-6 border-t border-white/5">
          <h3 className="text-lg font-bold text-rose-400 mb-1">Danger Zone</h3>
          <p className="text-xs text-slate-400 mb-4">
            Permanently delete your profile and cascade remove all parsed data, journals, and reports.
          </p>
          
          <button
            onClick={() => setShowDeleteModal(true)}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-rose-600/10 transition"
          >
            Hard Delete Account & Data
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DataDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />
    </div>
  );
}
