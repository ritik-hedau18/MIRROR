import React, { useState, useEffect, useRef } from 'react';
import { useParsers } from '../hooks/useParsers';
import DataPreview from '../components/upload/DataPreview';
import { getBehavioralEvents, uploadBehavioralEvents, type BehavioralEvent as ServiceBehavioralEvent } from '../services/behavioral-service';
import type { BehavioralEvent } from '../parsers/types';

interface SourceConfig {
  type: 'SPOTIFY' | 'GITHUB' | 'WHATSAPP' | 'CALENDAR' | 'SCREEN_TIME';
  title: string;
  description: string;
  icon: string;
  format: string;
  instructions: string;
}

const SOURCES: SourceConfig[] = [
  {
    type: 'SPOTIFY',
    title: 'Spotify Listening History',
    description: 'Track acoustic patterns, focus tracks, and session timings.',
    icon: '🎵',
    format: '.json',
    instructions: 'Upload StreamingHistory_music_0.json from your Spotify Account Data export.',
  },
  {
    type: 'GITHUB',
    title: 'GitHub Developer Activity',
    description: 'Understand focus flow, chronotype shifts, and dev velocity.',
    icon: '💻',
    format: '.json',
    instructions: 'Upload your GitHub public events / commit log JSON export.',
  },
  {
    type: 'WHATSAPP',
    title: 'WhatsApp Chat Export',
    description: 'Analyze communication latency and messaging velocity.',
    icon: '💬',
    format: '.txt',
    instructions: 'Upload your exported chat _chat.txt file (without media).',
  },
  {
    type: 'CALENDAR',
    title: 'Google / iCal Calendar',
    description: 'Correlate meeting load and focus blocks with mental energy.',
    icon: '📅',
    format: '.ics',
    instructions: 'Upload your calendar .ics export file.',
  },
  {
    type: 'SCREEN_TIME',
    title: 'Screen Time Telemetry',
    description: 'Monitor application categories, entertainment, and focus hours.',
    icon: '📱',
    format: '.csv',
    instructions: 'Upload your screen time category report CSV file.',
  },
];

export default function UploadPage() {
  const { getParser } = useParsers();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [activeSourceType, setActiveSourceType] = useState<SourceConfig['type'] | null>(null);
  const [uploadedCounts, setUploadedCounts] = useState<Record<string, number>>({});
  const [previewEvents, setPreviewEvents] = useState<BehavioralEvent[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  // Load existing telemetry data status
  const fetchTelemetryStatus = async () => {
    try {
      const events = await getBehavioralEvents();
      const counts: Record<string, number> = {};
      events.forEach((ev) => {
        counts[ev.sourceType] = (counts[ev.sourceType] || 0) + 1;
      });
      setUploadedCounts(counts);
    } catch (err) {
      console.error('Failed to load existing events status:', err);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    fetchTelemetryStatus();
  }, []);

  const handleSelectSource = (type: SourceConfig['type']) => {
    setActiveSourceType(type);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !activeSourceType) return;
    
    const file = e.target.files[0];
    setError(null);
    setLoading(true);

    try {
      const content = await readFileAsText(file);
      const parser = getParser(activeSourceType);

      if (!parser.validate(content)) {
        throw new Error(`File validation failed. Please upload a valid ${activeSourceType} ${parser.getSupportedFormat()} file.`);
      }

      const parsed = await parser.parse(content);
      if (parsed.length === 0) {
        throw new Error('No valid events could be parsed from the uploaded file.');
      }

      setPreviewEvents(parsed);
      setShowPreview(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to parse file. Verify format and try again.');
    } finally {
      setLoading(false);
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          resolve(event.target.result as string);
        } else {
          reject(new Error('Failed to read file contents.'));
        }
      };
      reader.onerror = () => reject(new Error('File reader error.'));
      reader.readAsText(file);
    });
  };

  const handleConfirmUpload = async () => {
    if (previewEvents.length === 0) return;
    setLoading(true);
    setError(null);

    try {
      const formattedEvents: ServiceBehavioralEvent[] = previewEvents.map((e) => ({
        sourceType: e.sourceType,
        eventDate: e.date,
        eventHour: e.hour,
        metricKey: e.metricKey,
        metricValue: e.metricValue,
      }));
      await uploadBehavioralEvents(formattedEvents);
      setShowPreview(false);
      setPreviewEvents([]);
      // Refresh count badges
      await fetchTelemetryStatus();
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to submit telemetry events to the server.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPreview = () => {
    setShowPreview(false);
    setPreviewEvents([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Telemetry Integration</h1>
        <p className="text-slate-400 text-sm">
          Select data sources to upload. All file parsing occurs locally in your browser. 
          Only aggregated hourly metrics are uploaded to MIRROR database.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex justify-between items-start gap-4">
          <div>{error}</div>
          <button onClick={() => setError(null)} className="text-rose-400 hover:text-white transition">✕</button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={activeSourceType ? SOURCES.find((s) => s.type === activeSourceType)?.format : '*/*'}
        className="hidden"
      />

      {pageLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400">Loading status...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SOURCES.map((source) => {
            const hasData = uploadedCounts[source.type] > 0;
            const count = uploadedCounts[source.type];

            return (
              <div
                key={source.type}
                className={`glass-card rounded-2xl p-6 border flex flex-col justify-between h-64 transition-all duration-300 relative overflow-hidden group ${
                  hasData 
                    ? 'border-indigo-500/20 bg-indigo-950/5' 
                    : 'border-white/5 hover:border-indigo-500/20'
                }`}
              >
                {/* Background glow on hover */}
                <div className="absolute -inset-px bg-gradient-to-r from-indigo-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                <div className="space-y-3 relative z-10">
                  <div className="flex justify-between items-start">
                    <span className="text-3xl">{source.icon}</span>
                    {hasData && (
                      <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <span>✓</span> Connected
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors">
                      {source.title}
                    </h3>
                    <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                      {source.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 relative z-10 flex flex-col gap-2">
                  <p className="text-[11px] text-slate-500 font-mono truncate">
                    {hasData ? `${count} events stored` : `Requires: ${source.format}`}
                  </p>
                  <button
                    onClick={() => handleSelectSource(source.type)}
                    disabled={loading}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold tracking-wide transition border ${
                      hasData
                        ? 'bg-white/5 hover:bg-white/10 text-white border-white/5'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-lg shadow-indigo-600/10'
                    }`}
                  >
                    {hasData ? 'Update Data File' : 'Connect Telemetry Source'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <DataPreview
          events={previewEvents}
          onConfirm={handleConfirmUpload}
          onCancel={handleCancelPreview}
          loading={loading}
        />
      )}
    </div>
  );
}
