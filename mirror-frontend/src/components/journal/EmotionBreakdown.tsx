import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import type { EmotionVector } from '../../services/journal-service';

interface EmotionBreakdownProps {
  vector: EmotionVector;
  compareVector?: EmotionVector;
}

export default function EmotionBreakdown({ vector, compareVector }: EmotionBreakdownProps) {
  const chartData = [
    {
      subject: '⚡ Energy',
      value: Math.round(vector.energy * 100),
      compareValue: compareVector ? Math.round(compareVector.energy * 100) : undefined,
    },
    {
      subject: '😰 Anxiety',
      value: Math.round(vector.anxiety * 100),
      compareValue: compareVector ? Math.round(compareVector.anxiety * 100) : undefined,
    },
    {
      subject: '🎯 Focus',
      value: Math.round(vector.focus * 100),
      compareValue: compareVector ? Math.round(compareVector.focus * 100) : undefined,
    },
    {
      subject: '💬 Social',
      value: Math.round(vector.socialEngagement * 100),
      compareValue: compareVector ? Math.round(compareVector.socialEngagement * 100) : undefined,
    },
    {
      subject: '☀️ Optimism',
      value: Math.round(vector.optimism * 100),
      compareValue: compareVector ? Math.round(compareVector.optimism * 100) : undefined,
    },
  ];

  const getDominantEmotion = () => {
    const emotions = [
      { name: 'Energy', val: vector.energy, desc: 'High mental and physical stamina.' },
      { name: 'Anxiety', val: vector.anxiety, desc: 'Elevated stress response or scanning behavior.' },
      { name: 'Focus', val: vector.focus, desc: 'Deep cognitive absorption and flow.' },
      { name: 'Social Engagement', val: vector.socialEngagement, desc: 'Desire for interpersonal recharge.' },
      { name: 'Optimism', val: vector.optimism, desc: 'Positive expectancy and cognitive framing.' },
    ];
    emotions.sort((a, b) => b.val - a.val);
    return emotions[0];
  };

  const dominant = getDominantEmotion();

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30 flex flex-col items-center">
      <h3 className="text-lg font-bold text-white mb-2 self-start">Emotion Vector Extraction</h3>
      <p className="text-xs text-slate-400 mb-6 self-start">
        5-dimensional mental telemetry parsed via Spring AI.
      </p>

      {/* Radar Chart */}
      <div className="w-full h-64 md:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
            <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fill: '#475569', fontSize: 9 }}
              axisLine={false}
            />
            
            {compareVector && (
              <Radar
                name="Reference"
                dataKey="compareValue"
                stroke="#64748b"
                fill="#64748b"
                fillOpacity={0.15}
              />
            )}

            <Radar
              name="Current Entry"
              dataKey="value"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.35}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Explanation Widget */}
      <div className="w-full mt-4 p-4 rounded-xl bg-white/5 border border-white/5 text-sm">
        <div className="flex justify-between items-center mb-1">
          <span className="font-semibold text-slate-200">Dominant Dimension:</span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400">
            {dominant.name} ({Math.round(dominant.val * 100)}%)
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mt-1">
          {dominant.desc} This indicates a strong pattern in your journal entry content.
        </p>
      </div>
    </div>
  );
}
