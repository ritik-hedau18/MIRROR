import type { BehavioralEvent, DataSourceParser } from './types';

export class SpotifyParser implements DataSourceParser {
  getSupportedFormat(): string {
    return '.json';
  }

  validate(fileContent: string): boolean {
    try {
      const data = JSON.parse(fileContent);
      if (Array.isArray(data)) {
        if (data.length === 0) return true;
        const item = data[0];
        return (item.endTime !== undefined && item.msPlayed !== undefined) ||
               (item.ts !== undefined && item.ms_played !== undefined);
      }
      return false;
    } catch {
      return false;
    }
  }

  parse(fileContent: string): BehavioralEvent[] {
    const events: BehavioralEvent[] = [];
    const rawData = JSON.parse(fileContent);
    if (!Array.isArray(rawData)) return [];

    const dailyMetrics: Record<string, {
      lateNightSessions: number;
      morningSessions: number;
      sessionCount: number;
      listeningMinutes: number;
      hourlyMinutes: Record<number, number>;
    }> = {};

    for (const item of rawData) {
      let endTimeStr = item.endTime || item.ts;
      let msPlayed = item.msPlayed !== undefined ? item.msPlayed : item.ms_played;

      if (!endTimeStr || msPlayed === undefined) continue;

      const dateObj = new Date(endTimeStr);
      if (isNaN(dateObj.getTime())) continue;

      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      const hour = dateObj.getHours();

      const minutesPlayed = msPlayed / (1000 * 60);

      if (minutesPlayed < 0.15) continue;

      if (!dailyMetrics[dateKey]) {
        dailyMetrics[dateKey] = {
          lateNightSessions: 0,
          morningSessions: 0,
          sessionCount: 0,
          listeningMinutes: 0,
          hourlyMinutes: {}
        };
      }

      dailyMetrics[dateKey].sessionCount++;
      dailyMetrics[dateKey].listeningMinutes += minutesPlayed;
      dailyMetrics[dateKey].hourlyMinutes[hour] = (dailyMetrics[dateKey].hourlyMinutes[hour] || 0) + minutesPlayed;

      if (hour >= 23 || hour <= 4) {
        dailyMetrics[dateKey].lateNightSessions++;
      }

      if (hour >= 6 && hour < 9) {
        dailyMetrics[dateKey].morningSessions++;
      }
    }

    for (const [date, data] of Object.entries(dailyMetrics)) {
      events.push({
        date,
        hour: 12,
        metricKey: 'listening_minutes',
        metricValue: Math.round(data.listeningMinutes),
        sourceType: 'SPOTIFY'
      });

      events.push({
        date,
        hour: 12,
        metricKey: 'session_count',
        metricValue: data.sessionCount,
        sourceType: 'SPOTIFY'
      });

      if (data.lateNightSessions > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'late_night_sessions',
          metricValue: data.lateNightSessions,
          sourceType: 'SPOTIFY'
        });
      }

      if (data.morningSessions > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'morning_sessions',
          metricValue: data.morningSessions,
          sourceType: 'SPOTIFY'
        });
      }

      for (const [hourStr, val] of Object.entries(data.hourlyMinutes)) {
        events.push({
          date,
          hour: parseInt(hourStr, 10),
          metricKey: 'listening_minutes_hourly',
          metricValue: Math.round(val),
          sourceType: 'SPOTIFY'
        });
      }
    }

    return events;
  }
}
