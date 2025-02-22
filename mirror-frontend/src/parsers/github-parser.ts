import type { BehavioralEvent, DataSourceParser } from './types';

export class GitHubParser implements DataSourceParser {
  getSupportedFormat(): string {
    return '.json';
  }

  validate(fileContent: string): boolean {
    try {
      const data = JSON.parse(fileContent);
      if (Array.isArray(data)) {
        if (data.length === 0) return true;
        const item = data[0];
        return item.created_at !== undefined || item.date !== undefined || item.commitDate !== undefined;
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

    const dailyCommits: Record<string, {
      count: number;
      hourly: Record<number, number>;
    }> = {};

    for (const item of rawData) {
      const dateStr = item.created_at || item.date || item.commitDate;
      if (!dateStr) continue;

      const dateObj = new Date(dateStr);
      if (isNaN(dateObj.getTime())) continue;

      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      const hour = dateObj.getHours();

      if (!dailyCommits[dateKey]) {
        dailyCommits[dateKey] = {
          count: 0,
          hourly: {}
        };
      }

      dailyCommits[dateKey].count++;
      dailyCommits[dateKey].hourly[hour] = (dailyCommits[dateKey].hourly[hour] || 0) + 1;
    }

    for (const [date, data] of Object.entries(dailyCommits)) {
      events.push({
        date,
        hour: 12,
        metricKey: 'commits',
        metricValue: data.count,
        sourceType: 'GITHUB'
      });

      for (const [hourStr, val] of Object.entries(data.hourly)) {
        events.push({
          date,
          hour: parseInt(hourStr, 10),
          metricKey: 'commits_hourly',
          metricValue: val,
          sourceType: 'GITHUB'
        });
      }
    }

    return events;
  }
}

// minor tweak: update verification rules and configs

// minor tweak: update verification rules and configs at 9773
