import { useState, useEffect, useRef } from 'react';
import { getReports, downloadReportPdf } from '../services/report-service';
import type { WeeklyReport } from '../services/report-service';
import { useAuth } from '../context/AuthContext';
import { fetchEventSource } from '@microsoft/fetch-event-source';

export default function ReportsPage() {
  const { token } = useAuth();
  
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<WeeklyReport | null>(null);
  
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toLocaleDateString('sv') // YYYY-MM-DD
  );
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Buffer and timer refs for high performance debounced updates
  const contentBufferRef = useRef('');
  const debounceTimerRef = useRef<any>(null);

  const loadReports = async () => {
    try {
      const list = await getReports();
      // Sort descending by reportWeek
      list.sort((a, b) => b.reportWeek.localeCompare(a.reportWeek));
      setReports(list);
      
      // Default to latest report if none selected
      if (list.length > 0 && !selectedReport) {
        setSelectedReport(list[0]);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleGenerateReport = async () => {
    if (isStreaming) return;
    
    setIsStreaming(true);
    setStreamedContent('');
    setError(null);
    contentBufferRef.current = '';
    
    const ctrl = new AbortController();

    try {
      await fetchEventSource('/api/reports/generate/stream?date=' + selectedDate, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'text/event-stream',
        },
        signal: ctrl.signal,
        onmessage(msg) {
          // Spring AI SSE can stream token chunks
          const chunk = msg.data;
          if (chunk) {
            contentBufferRef.current += chunk;
            
            // 50ms debouncing for UI responsiveness
            if (!debounceTimerRef.current) {
              debounceTimerRef.current = setTimeout(() => {
                setStreamedContent(contentBufferRef.current);
                debounceTimerRef.current = null;
              }, 50);
            }
          }
        },
        onclose() {
          // Flush final buffer
          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
          }
          setStreamedContent(contentBufferRef.current);
          setIsStreaming(false);
          loadReports();
        },
        onerror(err) {
          console.error(err);
          setError('Failed to complete stream. Ensure you have enough activity and journal data for this week.');
          setIsStreaming(false);
          ctrl.abort();
        }
      });
    } catch (err: any) {
      console.error(err);
      setError('Connection failed. Verify server status.');
      setIsStreaming(false);
    }
  };

  const handleDownloadPdf = async (report: WeeklyReport) => {
    try {
      await downloadReportPdf(report.id, `mirror-report-${report.reportWeek}.pdf`);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      alert('Error fetching generated PDF. Check server logs.');
    }
  };

  // Custom regex markdown parser for premium rendering without external dependency
  const renderMarkdown = (text: string) => {
    return text.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="text-sm font-bold text-indigo-400 mt-4 mb-2 tracking-wide font-display">
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h3 key={idx} className="text-base font-bold text-white mt-5 mb-3 border-b border-white/5 pb-1 font-display">
            {line.replace('## ', '')}
          </h3>
        );
      }
      if (line.startsWith('# ')) {
        return (
          <h2 key={idx} className="text-lg font-extrabold text-white mt-6 mb-4 font-display">
            {line.replace('# ', '')}
          </h2>
        );
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const itemText = line.substring(2);
        return (
          <li key={idx} className="text-xs text-slate-300 ml-5 list-disc mb-1.5 leading-relaxed">
            {parseBoldText(itemText)}
          </li>
        );
      }
      if (!line.trim()) return <div key={idx} className="h-3" />;
      
      return (
        <p key={idx} className="text-xs text-slate-300 leading-relaxed mb-3">
          {parseBoldText(line)}
        </p>
      );
    });
  };

  const parseBoldText = (text: string) => {
    if (!text.includes('**')) return text;
    const parts = text.split('**');
    return parts.map((part, i) => 
      i % 2 === 1 ? <strong key={i} className="text-white font-semibold">{part}</strong> : part
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Weekly Reports</h1>
        <p className="text-slate-400 text-sm">
          A dynamic AI digest cross-referencing your digital footprint with emotional trends.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar list (1 column) */}
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/30 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">Generate Digest</h3>
              <p className="text-[11px] text-slate-500 mt-1">
                Select a Sunday/day to compile intelligence report.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                disabled={isStreaming}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition"
              />
              <button
                onClick={handleGenerateReport}
                disabled={isStreaming}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/10 transition"
              >
                {isStreaming ? 'Streaming...' : 'Compile Weekly Report'}
              </button>
            </div>
          </div>

          {/* Past Reports List */}
          <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/30">
            <h3 className="text-sm font-bold text-white mb-3">Report History</h3>
            {loading ? (
              <div className="text-xs text-slate-500 py-2">Loading logs...</div>
            ) : reports.length === 0 ? (
              <div className="text-xs text-slate-500 py-2">No reports compiled yet.</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {reports.map((rep) => {
                  const isSelected = selectedReport?.id === rep.id && !isStreaming;
                  return (
                    <button
                      key={rep.id}
                      onClick={() => {
                        setSelectedReport(rep);
                        setIsStreaming(false);
                      }}
                      className={`w-full p-3 rounded-xl text-left transition border text-xs font-semibold ${
                        isSelected
                          ? 'bg-indigo-600/10 border-indigo-500 text-indigo-300'
                          : 'bg-white/5 border-white/5 text-slate-300 hover:border-white/10'
                      }`}
                    >
                      📅 Week of {rep.reportWeek}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Report Content View (3 columns) */}
        <div className="lg:col-span-3">
          {error && (
            <div className="mb-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
              {error}
            </div>
          )}

          {isStreaming ? (
            /* SSE Streaming View */
            <div className="glass-card rounded-2xl p-6 md:p-8 border border-indigo-500/30 bg-[#0f172a]/40 shadow-xl space-y-6 relative overflow-hidden min-h-[500px]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse" />
              
              <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-bold text-white">Generating Intelligence Report</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">SSE compilation stream active...</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold">
                  <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-ping" />
                  Streaming
                </div>
              </div>

              <div className="prose prose-invert max-w-none text-slate-300 font-mono text-xs select-all whitespace-pre-wrap leading-relaxed">
                {renderMarkdown(streamedContent || 'Waking up memory systems...')}
              </div>
            </div>
          ) : selectedReport ? (
            /* Selected Report Display */
            <div className="glass-card rounded-2xl p-6 md:p-8 border border-white/5 bg-[#0f172a]/40 shadow-xl space-y-6 min-h-[500px]">
              <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-bold text-white">Behavioral Digest</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Week of {selectedReport.reportWeek}</p>
                </div>
                
                <button
                  onClick={() => handleDownloadPdf(selectedReport)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/10 transition flex items-center gap-1.5"
                >
                  📥 Download PDF
                </button>
              </div>

              <div className="prose prose-invert max-w-none text-slate-300">
                {renderMarkdown(selectedReport.contentText)}
              </div>
            </div>
          ) : (
            /* Default Empty State */
            <div className="glass-card rounded-2xl p-8 border border-white/5 bg-[#0f172a]/20 text-center text-slate-500 min-h-[500px] flex flex-col items-center justify-center">
              <span className="text-6xl mb-4">📋</span>
              <h3 className="text-white font-semibold text-lg mb-2">No Reports Available</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Compile a report for the current week to synthesize passive data metrics and daily journal emotions.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
