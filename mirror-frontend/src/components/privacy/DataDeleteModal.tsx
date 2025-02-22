import React, { useState } from 'react';

interface DataDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
}

export default function DataDeleteModal({ isOpen, onClose, onConfirm, loading }: DataDeleteModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText !== 'DELETE') return;

    setError(null);
    try {
      await onConfirm();
    } catch (err: any) {
      console.error(err);
      setError('Failed to complete data deletion. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0f172a] border border-rose-500/20 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
        <div>
          <div className="flex items-center gap-3 text-rose-500 mb-2">
            <span className="text-2xl">⚠️</span>
            <h2 className="text-xl font-bold">Hard Deletion Request</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            This action is irreversible. All of your passsive activity records, decrypted journal logs, weekly summaries, and credentials will be purged permanently from the MIRROR database.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="confirmText" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Type <span className="text-rose-400">DELETE</span> to confirm
            </label>
            <input
              type="text"
              id="confirmText"
              required
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-rose-500 transition-colors text-sm font-mono text-center tracking-widest"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-semibold rounded-xl text-xs transition border border-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={confirmText !== 'DELETE' || loading}
              className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 disabled:opacity-30 disabled:pointer-events-none text-white font-semibold rounded-xl text-xs shadow-lg shadow-rose-600/10 transition"
            >
              {loading ? 'Purging...' : 'Delete Everything'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// minor tweak: update verification rules and configs
