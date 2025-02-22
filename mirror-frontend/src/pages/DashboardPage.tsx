import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { getActiveCorrelations, getBehavioralEvents, triggerCorrelationAnalysis } from '../services/behavioral-service';
import type { Correlation, BehavioralEvent } from '../services/behavioral-service';
import { getEmotionHistory } from '../services/journal-service';
import type { EmotionVector } from '../services/journal-service';
import { getActiveInsights, markInsightAsRead, triggerInsightEvaluation } from '../services/insight-service';
import type { InsightCard } from '../services/insight-service';
import BehavioralHeatmap from '../components/dashboard/BehavioralHeatmap';

export default function DashboardPage() {
  const [correlations, setCorrelations] = useState<Correlation[]>([]);
  const [events, setEvents] = useState<BehavioralEvent[]>([]);
  const [emotionHistory, setEmotionHistory] = useState<EmotionVector[]>([]);
  const [insights, setInsights] = useState<InsightCard[]>([]);
  
  const [chartDays, setChartDays] = useState<number>(14);
  const [loading, setLoading] = useState(true);
  const [triggeringBatch, setTriggeringBatch] = useState(false);
  const [triggeringInsights, setTriggeringInsights] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = async () => {
    try {
      const [corrs, evs, emotions, activeIns] = await Promise.all([
        getActiveCorrelations(),
        getBehavioralEvents(),
        getEmotionHistory(),
        getActiveInsights(),
      ]);

      setCorrelations(corrs.filter(c => c.isSignificant && c.isActive));
      setEvents(evs);
      
      // Sort emotions ascending by date for timeline chart
      const sortedEmotions = [...emotions].sort((a, b) => a.journalDate.localeCompare(b.journalDate));
      setEmotionHistory(sortedEmotions);
      
      setInsights(activeIns);
    } catch (err) {
      console.error('Failed to load dashboard telemetry:', err);
      setError('Failed to fetch dashboard data. Please make sure the backend is active.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleTriggerAnalysis = async () => {
    setTriggeringBatch(true);
    setError(null);
    try {
      await triggerCorrelationAnalysis(14);
      await loadDashboardData();
    } catch (err: any) {
      console.error(err);
      setError('Analysis failed. Ensure at least 7 days of matching active and passive data exist.');
    } finally {
      setTriggeringBatch(false);
    }
  };

  const handleTriggerInsights = async () => {
    setTriggeringInsights(true);
    setError(null);
    try {
      await triggerInsightEvaluation();
      await loadDashboardData();
    } catch (err: any) {
      console.error(err);
      setError('Failed to evaluate proactive warnings.');
    } finally {
      setTriggeringInsights(false);
    }
  };

  const handleDismissInsight = async (id: string) => {
    try {
      await markInsightAsRead(id);
      setInsights(prev => prev.filter(ins => ins.id !== id));
    } catch (err) {
      console.error('Failed to dismiss insight:', err);
    }
  };

  // Filter and map history data for chart
  const chartData = emotionHistory
    .slice(-chartDays)
    .map((item) => ({
      date: item.journalDate.split('-').slice(1).join('/'), // format as MM/DD
      Energy: Math.round(item.energy * 100),
      Anxiety: Math.round(item.anxiety * 100),
      Focus: Math.round(item.focus * 100),
      Social: Math.round(item.socialEngagement * 100),
      Optimism: Math.round(item.optimism * 100),
    }));

  const formatSignalName = (name: string) => {
    return name
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-400">Assembling behavioral footprint...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Behavioral Dashboard</h1>
          <p className="text-slate-400 text-sm">Your digital footprints, correlated and analyzed in real time.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleTriggerInsights}
            disabled={triggeringInsights}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/5 rounded-xl text-xs font-semibold transition"
          >
            {triggeringInsights ? 'Evaluating...' : 'Check Warnings'}
          </button>
          <button
            onClick={handleTriggerAnalysis}
            disabled={triggeringBatch}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/10 transition"
          >
            {triggeringBatch ? 'Recalculating...' : 'Trigger Correlation Job'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Passive Telemetry Data</p>
          <p className="text-3xl font-bold text-indigo-400 mt-2">{events.length}</p>
          <p className="text-xs text-slate-500 mt-1">Aggregated events extracted locally</p>
        </div>

        <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Ground Truth Journal Logs</p>
          <p className="text-3xl font-bold text-cyan-400 mt-2">{emotionHistory.length}</p>
          <p className="text-xs text-slate-500 mt-1">Daily journals submitted & analyzed</p>
        </div>

        <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Significant Correlates</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2">{correlations.length}</p>
          <p className="text-xs text-slate-500 mt-1">Statistical signals with p-value &lt; 0.05</p>
        </div>
      </div>

      {/* Proactive Insights Warning Area */}
      {insights.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span>🚨</span> Active Behavioral Warnings
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className={`glass-card p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                  ins.severity === 'ALERT'
                    ? 'border-rose-500/20 bg-rose-950/5'
                    : ins.severity === 'WARNING'
                    ? 'border-amber-500/20 bg-amber-950/5'
                    : 'border-blue-500/20 bg-blue-950/5'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-white text-sm">{ins.title}</h4>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        ins.severity === 'ALERT'
                          ? 'bg-rose-500/10 text-rose-400'
                          : ins.severity === 'WARNING'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-blue-500/10 text-blue-400'
                      }`}
                    >
                      {ins.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{ins.description}</p>
                </div>
                <button
                  onClick={() => handleDismissInsight(ins.id)}
                  className="text-xs text-slate-500 hover:text-slate-300 font-semibold self-end"
                >
                  Dismiss warning
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Emotion Timeline Graph */}
      <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-white">Mood Timeline Analysis</h3>
            <p className="text-xs text-slate-400 mt-0.5">Tracking daily emotion baseline shifts.</p>
          </div>

          <div className="flex items-center bg-white/5 border border-white/5 rounded-xl p-1 text-xs">
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                onClick={() => setChartDays(days)}
                className={`px-3 py-1.5 rounded-lg transition font-medium ${
                  chartDays === days
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center text-slate-500 gap-2">
            <span className="text-4xl">✍️</span>
            <p className="text-sm font-medium">No journal baselines logged yet.</p>
            <Link to="/journal" className="text-xs text-indigo-400 hover:text-indigo-300 underline font-medium">
              Write today's entry
            </Link>
          </div>
        ) : (
          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorAnxiety" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f87171" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                  }}
                  labelStyle={{ color: '#fff', fontWeight: 600, fontSize: 11 }}
                />
                <Legend />
                <Area type="monotone" dataKey="Energy" stroke="#818cf8" fillOpacity={1} fill="url(#colorEnergy)" />
                <Area type="monotone" dataKey="Anxiety" stroke="#f87171" fillOpacity={1} fill="url(#colorAnxiety)" />
                <Area type="monotone" dataKey="Focus" stroke="#34d399" fillOpacity={1} fill="url(#colorFocus)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Heatmap Section */}
      <BehavioralHeatmap events={events} />

      {/* Correlations Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span>🔗</span> Extracted Behavioral Correlates
        </h3>

        {correlations.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 border border-white/5 bg-[#0f172a]/20 text-center text-slate-500 py-12">
            <span className="text-4xl mb-2 block">📊</span>
            <p className="text-sm font-medium">No significant mathematical correlates resolved yet.</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
              Upload at least 7 days of matching passive telemetry and write journal logs to trigger calculations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {correlations.map((corr) => {
              const isPositive = corr.pearsonR > 0;
              
              return (
                <div
                  key={corr.id}
                  className="glass-card p-6 rounded-2xl border border-white/5 bg-[#0f172a]/30 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                      <span>Window: {corr.windowDays} Days</span>
                      {corr.lagDays > 0 && <span>Lag: {corr.lagDays} Days</span>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="text-xs font-semibold text-slate-400">Signal A</div>
                      <div className="text-sm font-bold text-white font-mono bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 truncate">
                        {formatSignalName(corr.signalA)}
                      </div>
                      <div className="text-xs font-semibold text-slate-400 mt-1">Signal B</div>
                      <div className="text-sm font-bold text-indigo-400 font-mono bg-indigo-500/5 px-3 py-1.5 rounded-lg border border-indigo-500/10 truncate">
                        {formatSignalName(corr.signalB)}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-white/5 pt-4">
                    <div>
                      <p className="text-[10px] text-slate-500 font-mono">P-Value</p>
                      <p className="text-xs font-bold text-slate-300 font-mono">
                        {corr.pValue.toFixed(4)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-500 font-mono">Pearson R</p>
                      <p
                        className={`text-base font-extrabold font-mono ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {corr.pearsonR.toFixed(3)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
