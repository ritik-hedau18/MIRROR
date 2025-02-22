import type { BehavioralEvent } from '../../parsers/types';

interface DataPreviewProps {
  events: BehavioralEvent[];
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

export default function DataPreview({ events, onConfirm, onCancel, loading }: DataPreviewProps) {
  const totalDays = new Set(events.map(e => e.date)).size;

  return (
    <div className="fixed inset-0 z-50 bg-[#000]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl glass-panel rounded-3xl p-6 md:p-8 border border-white/10 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">🔒</span>
            <h2 className="text-xl font-bold text-white">Privacy Preview</h2>
          </div>
          <p className="text-sm text-slate-400">
            Confirm the metadata extracted locally from your file. No raw messages, listen histories, or calendar details are sent. Only these anonymized aggregated metrics are shared with the server.
          </p>
        </div>

        {/* Counts summary */}
        <div className="mb-6 grid grid-cols-2 gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
          <div>
            <p className="text-xs text-slate-400">Total Extracted Events</p>
            <p className="text-2xl font-bold text-indigo-400">{events.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Active Days Range</p>
            <p className="text-2xl font-bold text-cyan-400">{totalDays} days</p>
          </div>
        </div>

        {/* Scrollable Events Table */}
        <div className="flex-1 overflow-auto border border-white/5 rounded-2xl mb-6 bg-slate-950/40">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-slate-900/90 backdrop-blur border-b border-white/10 text-slate-300 font-semibold">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Hour</th>
                <th className="p-3">Source</th>
                <th className="p-3">Metric Key</th>
                <th className="p-3 text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-400">
              {events.slice(0, 100).map((event, idx) => (
                <tr key={idx} className="hover:bg-white/5 transition-colors">
                  <td className="p-3 font-mono">{event.date}</td>
                  <td className="p-3 font-mono">{event.hour}:00</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      event.sourceType === 'SPOTIFY' ? 'bg-emerald-500/10 text-emerald-400' :
                      event.sourceType === 'GITHUB' ? 'bg-indigo-500/10 text-indigo-400' :
                      event.sourceType === 'WHATSAPP' ? 'bg-cyan-500/10 text-cyan-400' :
                      event.sourceType === 'CALENDAR' ? 'bg-blue-500/10 text-blue-400' :
                      'bg-rose-500/10 text-rose-400'
                    }`}>
                      {event.sourceType}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs">{event.metricKey}</td>
                  <td className="p-3 text-right font-mono font-semibold text-slate-200">{event.metricValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {events.length > 100 && (
            <div className="p-3 text-center text-xs text-slate-500 border-t border-white/5 bg-slate-900/20">
              ...and {events.length - 100} more events
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-end">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 font-medium rounded-xl transition border border-white/5 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Uploading...
              </>
            ) : (
              'Send to MIRROR'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
