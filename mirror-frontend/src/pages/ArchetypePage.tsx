import { useState, useEffect } from 'react';
import { getArchetype, calculateArchetype } from '../services/archetype-service';
import type { BehavioralArchetype } from '../services/archetype-service';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';

export default function ArchetypePage() {
  const [archetype, setArchetype] = useState<BehavioralArchetype | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadArchetype = async () => {
    try {
      const arch = await getArchetype();
      setArchetype(arch);
    } catch (err: any) {
      // 404 means it's not generated yet
      if (err.response?.status !== 404) {
        console.error('Failed to load archetype:', err);
        setError('Error fetching your behavioral archetype.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArchetype();
  }, []);

  const handleCalculate = async () => {
    setCalculating(true);
    setError(null);
    try {
      const res = await calculateArchetype();
      setArchetype(res);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message ||
        'Calculations failed. MIRROR requires at least 30 days of logged data to map your long-term cognitive archetype.'
      );
    } finally {
      setCalculating(false);
    }
  };

  const getChronotypeLabel = (score: number) => {
    if (score < 0.3) return 'Early Lark (Morning Peak)';
    if (score < 0.7) return 'Third Bird (Mid-Day Peak)';
    return 'Night Owl (Evening/Late Night Peak)';
  };

  const getSocialRechargeLabel = (score: number) => {
    if (score < 0.4) return 'Introverted Recharge (Social drain)';
    if (score < 0.7) return 'Ambiverted Balance';
    return 'Extroverted Recharge (Social boost)';
  };

  const chartData = archetype
    ? [
        { subject: '🐦 Chronotype', value: Math.round(archetype.chronotypeScore * 100) },
        { subject: '🔋 Social Recharge', value: Math.round(archetype.socialRechargeScore * 100) },
        { subject: '🔄 Work Cycle (x10)', value: Math.round((archetype.workIntensityCycleDays / 10) * 100) },
        {
          subject: '⚡ Stress Sensitivity',
          value: Math.round(
            (archetype.stressSignatureJson?.indicators?.length 
              ? Math.min(archetype.stressSignatureJson.indicators.length * 20, 100) 
              : 50)
          ),
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-400">Profiling cognitive archetype...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Cognitive Archetype</h1>
          <p className="text-slate-400 text-sm">
            Long-term behavioral profiling extracted from 30+ days of matching telemetry.
          </p>
        </div>

        <button
          onClick={handleCalculate}
          disabled={calculating}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/10 transition disabled:opacity-50"
        >
          {calculating ? 'Analyzing Signals...' : 'Force Recalculate Profile'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {archetype ? (
        /* Render Computed Archetype Profile */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Radar Chart Visual (1 column) */}
          <div className="glass-card p-6 rounded-2xl border border-white/5 bg-[#0f172a]/30 flex flex-col items-center justify-center min-h-[380px]">
            <h3 className="text-sm font-bold text-white mb-6 self-start">Archetype Signature</h3>
            
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
                  <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: '#475569', fontSize: 8 }}
                    axisLine={false}
                  />
                  <Radar
                    name="Archetype Dimensions"
                    dataKey="value"
                    stroke="#818cf8"
                    fill="#818cf8"
                    fillOpacity={0.3}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Details breakdown (2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Chronotype detail */}
              <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🐦</span>
                  <h4 className="font-bold text-white text-sm">Chronotype Peak</h4>
                </div>
                <p className="text-xs text-indigo-400 font-mono font-bold">
                  {getChronotypeLabel(archetype.chronotypeScore)}
                </p>
                <p className="text-slate-400 text-xs mt-2 leading-relaxed">
                  Extracted by matching your GitHub commits and Spotify late-night activity. Shows your primary focus peak.
                </p>
              </div>

              {/* Social Recharge detail */}
              <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🔋</span>
                  <h4 className="font-bold text-white text-sm">Social Recharge Pattern</h4>
                </div>
                <p className="text-xs text-indigo-400 font-mono font-bold">
                  {getSocialRechargeLabel(archetype.socialRechargeScore)}
                </p>
                <p className="text-slate-400 text-xs mt-2 leading-relaxed">
                  Determined by correlating daily WhatsApp message count against your optimization and energy baseline logs.
                </p>
              </div>

              {/* Work Cycle detail */}
              <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🔄</span>
                  <h4 className="font-bold text-white text-sm">Work Intensity Cycle</h4>
                </div>
                <p className="text-xs text-indigo-400 font-mono font-bold">
                  {archetype.workIntensityCycleDays} Day Peak Focus Duration
                </p>
                <p className="text-slate-400 text-xs mt-2 leading-relaxed">
                  Calculates consecutive high productivity/commit days logged prior to a statistical energy rebound day.
                </p>
              </div>

              {/* Stress signature indicators */}
              <div className="glass-card p-5 rounded-2xl border border-white/5 bg-[#0f172a]/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">⚡</span>
                  <h4 className="font-bold text-white text-sm">Stress Pattern Indicators</h4>
                </div>
                {archetype.stressSignatureJson?.indicators?.length > 0 ? (
                  <div className="space-y-1.5 mt-2">
                    {archetype.stressSignatureJson.indicators.slice(0, 3).map((ind, i) => (
                      <div key={i} className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                        <span className="truncate max-w-[120px]">{ind.metric}</span>
                        <span className="font-bold text-rose-400">
                          r = {ind.correlation.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs mt-2">No active stress correlations found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Render Locked State */
        <div className="glass-card rounded-2xl p-10 border border-white/5 bg-[#0f172a]/20 text-center py-20 max-w-xl mx-auto flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center text-3xl mb-4 border border-indigo-500/20">
            🔒
          </div>
          <h3 className="text-white font-bold text-lg mb-2">Profile Locked</h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Your behavioral archetype is computed based on a 30-day moving window of passive telemetry and daily emotional logs. 
            Keep uploading files and writing entries to build your profile.
          </p>

          <button
            onClick={handleCalculate}
            disabled={calculating}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold border border-white/10 transition"
          >
            {calculating ? 'Analyzing...' : 'Attempt Profile Generation'}
          </button>
        </div>
      )}
    </div>
  );
}
