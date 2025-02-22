import { useState } from 'react';
import type { BehavioralEvent } from '../../services/behavioral-service';

interface BehavioralHeatmapProps {
  events: BehavioralEvent[];
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function BehavioralHeatmap({ events }: BehavioralHeatmapProps) {
  const [selectedSource, setSelectedSource] = useState<string>('ALL');

  // Filter events by source if selected
  const filteredEvents = events.filter((e) => 
    selectedSource === 'ALL' || e.sourceType === selectedSource
  );

  // Initialize a 7x24 grid of counts
  const gridData = Array.from({ length: 7 }, () => Array(24).fill(0));

  // Populate grid data
  filteredEvents.forEach((event) => {
    try {
      const dateObj = new Date(event.eventDate);
      if (isNaN(dateObj.getTime())) return;
      const day = dateObj.getDay(); // 0-6
      const hour = event.eventHour; // 0-23
      
      if (day >= 0 && day < 7 && hour >= 0 && hour < 24) {
        // Accumulate based on metricValue
        gridData[day][hour] += event.metricValue;
      }
    } catch (e) {
      // Ignore parsing anomalies
    }
  });

  // Find max value in the grid for color scaling
  let maxValue = 0;
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      if (gridData[d][h] > maxValue) {
        maxValue = gridData[d][h];
      }
    }
  }

  // Get color intensity class based on cell value
  const getCellBg = (value: number) => {
    if (value === 0) return 'bg-[#1e293b]/40 hover:bg-slate-700/60';
    if (maxValue === 0) return 'bg-[#1e293b]/40';

    const ratio = value / maxValue;
    if (ratio < 0.25) return 'bg-indigo-900/40 hover:bg-indigo-900/60 border-indigo-700/20';
    if (ratio < 0.5) return 'bg-indigo-700/50 hover:bg-indigo-700/70 border-indigo-500/30';
    if (ratio < 0.75) return 'bg-indigo-600/70 hover:bg-indigo-600/90 border-indigo-400/40';
    return 'bg-indigo-500 hover:bg-indigo-400 border-indigo-300/40 text-black';
  };

  const sourceTypes = ['ALL', 'WHATSAPP', 'SPOTIFY', 'GITHUB', 'CALENDAR', 'SCREEN_TIME'];

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#0f172a]/30 space-y-4">
      {/* Title & Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">Digital Density Grid</h3>
          <p className="text-xs text-slate-400 mt-0.5">Heatmap mapping hours of the day (0-23) vs day of the week.</p>
        </div>

        <select
          value={selectedSource}
          onChange={(e) => setSelectedSource(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition"
        >
          {sourceTypes.map((t) => (
            <option key={t} value={t} className="bg-[#0f172a] text-slate-300">
              {t === 'ALL' ? 'All Sources' : t}
            </option>
          ))}
        </select>
      </div>

      {/* Heatmap Grid Wrapper */}
      <div className="overflow-x-auto pt-2">
        <div className="min-w-[640px] space-y-2">
          {/* Hours Header */}
          <div className="flex text-[10px] text-slate-500 font-mono pl-10">
            {HOURS.map((h) => (
              <div key={h} className="w-full text-center">
                {h === 0 ? '12a' : h === 12 ? '12p' : h % 6 === 0 ? `${h % 12}` : ''}
              </div>
            ))}
          </div>

          {/* Grid Rows */}
          <div className="space-y-1.5">
            {DAYS.map((dayName, dayIdx) => (
              <div key={dayName} className="flex items-center">
                {/* Day label */}
                <div className="w-10 text-xs font-semibold text-slate-400 text-left font-mono">
                  {dayName}
                </div>
                
                {/* Cells */}
                <div className="flex-1 flex gap-1">
                  {HOURS.map((hour) => {
                    const value = gridData[dayIdx][hour];
                    return (
                      <div
                        key={hour}
                        className={`w-full aspect-square rounded-[3px] border border-white/5 transition-colors cursor-help ${getCellBg(value)}`}
                        title={`${dayName} at ${hour}:00 - Intensity: ${Math.round(value)}`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex justify-between items-center text-[10px] text-slate-500 pt-2 border-t border-white/5">
        <span>00:00 (Midnight) to 23:00 (11 PM)</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <div className="w-2.5 h-2.5 rounded-[2px] bg-[#1e293b]/40 border border-white/5" />
          <div className="w-2.5 h-2.5 rounded-[2px] bg-indigo-900/40" />
          <div className="w-2.5 h-2.5 rounded-[2px] bg-indigo-700/50" />
          <div className="w-2.5 h-2.5 rounded-[2px] bg-indigo-600/70" />
          <div className="w-2.5 h-2.5 rounded-[2px] bg-indigo-500" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
