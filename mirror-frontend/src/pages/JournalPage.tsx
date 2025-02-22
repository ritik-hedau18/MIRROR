import React, { useState, useEffect } from 'react';
import { submitJournalEntry, getEmotionHistory, getJournalEntry } from '../services/journal-service';
import type { EmotionVector } from '../services/journal-service';
import EmotionBreakdown from '../components/journal/EmotionBreakdown';

export default function JournalPage() {
  const todayStr = new Date().toLocaleDateString('sv'); // YYYY-MM-DD in local time
  
  const [date, setDate] = useState(todayStr);
  const [text, setText] = useState('');
  const [history, setHistory] = useState<EmotionVector[]>([]);
  const [activeVector, setActiveVector] = useState<EmotionVector | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingEntry, setFetchingEntry] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch journal history
  const loadHistory = async () => {
    try {
      const hist = await getEmotionHistory();
      // Sort history descending by date
      hist.sort((a, b) => b.journalDate.localeCompare(a.journalDate));
      setHistory(hist);
      
      // Set active vector for the selected date if it exists
      const match = hist.find((v) => v.journalDate === date);
      if (match) {
        setActiveVector(match);
      } else {
        setActiveVector(null);
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // When date changes, load the corresponding entry and vector
  useEffect(() => {
    const fetchEntryAndVector = async () => {
      setFetchingEntry(true);
      setError(null);
      setText('');
      
      try {
        // Load the vector from history if we have it
        const matchedVector = history.find((v) => v.journalDate === date);
        if (matchedVector) {
          setActiveVector(matchedVector);
        } else {
          setActiveVector(null);
        }

        // Fetch decrypted text if it exists
        const entry = await getJournalEntry(date);
        if (entry && entry.encryptedText) {
          setText(entry.encryptedText);
        }
      } catch (err: any) {
        // 404 is normal for days with no entries
        if (err.response?.status !== 404) {
          console.error('Failed to load entry:', err);
          setError('Could not retrieve entry for this date.');
        }
      } finally {
        setFetchingEntry(false);
      }
    };

    fetchEntryAndVector();
  }, [date, history.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const vector = await submitJournalEntry(text, date);
      setActiveVector(vector);
      setSuccessMsg('Journal entry analyzed successfully.');
      
      // Reload history to update the list
      await loadHistory();
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || 
        'AI emotion extraction failed. Ensure your AI provider (Ollama/Groq) is configured and running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistoryItem = (itemDate: string) => {
    setDate(itemDate);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Daily Journal</h1>
        <p className="text-slate-400 text-sm">
          Write down your thoughts. Spring AI will extract clinical-grade emotional vectors to build your mood baseline.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Editor Area (Left 2 columns) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/40 relative">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Select Entry Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
                {fetchingEntry && (
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
                    Loading existing entry...
                  </span>
                )}
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
                  {successMsg}
                </div>
              )}

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="How did you sleep? What tasks are on your mind? Describe your focus and interpersonal dynamics today..."
                className="w-full h-80 bg-transparent border-0 resize-none outline-none text-white text-base leading-relaxed placeholder-slate-500 focus:ring-0"
                disabled={loading || fetchingEntry}
              />

              <div className="flex justify-between items-center pt-4 border-t border-white/5 text-sm">
                <span className="text-slate-500 text-xs font-mono">
                  {text.length} characters
                </span>
                <button
                  type="submit"
                  disabled={loading || fetchingEntry || !text.trim()}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/30 disabled:text-slate-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/10 transition-all hover:scale-101 active:scale-99"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Extracting Emotions...
                    </span>
                  ) : (
                    'Analyze Journal Entry'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Emotion breakdown / Radar (Right 1 column) */}
        <div className="space-y-6">
          {activeVector ? (
            <EmotionBreakdown vector={activeVector} />
          ) : (
            <div className="glass-card rounded-2xl p-8 border border-white/5 bg-[#0f172a]/20 flex flex-col items-center justify-center text-center h-[420px] text-slate-400">
              <span className="text-5xl mb-4">🔮</span>
              <h3 className="text-white font-semibold mb-2">No Mood Vector Generated</h3>
              <p className="text-xs text-slate-400 max-w-[240px] leading-relaxed">
                Write a journal entry for {date} and run analysis to map your emotional footprint.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Journal History */}
      <div className="glass-card rounded-2xl p-6 border border-white/5">
        <h3 className="text-white font-bold mb-4">Past Analysis Logs</h3>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500 font-medium py-4">No historical logs found.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {history.map((item) => {
              const isActive = item.journalDate === date;
              const values = [item.energy, item.anxiety, item.focus, item.socialEngagement, item.optimism];
              const dominantVal = Math.max(...values);
              const dominantIdx = values.indexOf(dominantVal);
              const emotes = ['⚡', '😰', '🎯', '💬', '☀️'];
              const names = ['Energy', 'Anxiety', 'Focus', 'Social', 'Optimism'];

              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectHistoryItem(item.journalDate)}
                  className={`p-4 rounded-xl border text-left transition-all hover:scale-102 flex flex-col justify-between h-32 ${
                    isActive
                      ? 'bg-indigo-600/10 border-indigo-500 text-indigo-300'
                      : 'bg-white/5 border-white/5 text-slate-300 hover:border-white/10'
                  }`}
                >
                  <div>
                    <p className="text-xs font-mono font-bold text-slate-400">{item.journalDate}</p>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      Dom: {emotes[dominantIdx]} {names[dominantIdx]}
                    </p>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    {values.map((v, i) => (
                      <div
                        key={i}
                        className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden"
                        title={`${names[i]}: ${Math.round(v * 100)}%`}
                      >
                        <div
                          className="h-full bg-indigo-500"
                          style={{ width: `${Math.round(v * 100)}%` }}
                        />
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
