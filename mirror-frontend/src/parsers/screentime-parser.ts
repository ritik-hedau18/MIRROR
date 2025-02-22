import type { BehavioralEvent, DataSourceParser } from './types';

export class ScreenTimeParser implements DataSourceParser {
  getSupportedFormat(): string {
    return '.csv';
  }

  validate(fileContent: string): boolean {
    const lowerContent = fileContent.toLowerCase();
    return lowerContent.includes('date') && 
           (lowerContent.includes('category') || lowerContent.includes('app') || lowerContent.includes('minutes') || lowerContent.includes('duration'));
  }

  parse(fileContent: string): BehavioralEvent[] {
    const events: BehavioralEvent[] = [];
    const lines = fileContent.split('\n');
    if (lines.length <= 1) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const dateIdx = headers.findIndex(h => h.includes('date'));
    const categoryIdx = headers.findIndex(h => h.includes('category') || h.includes('app'));
    const minutesIdx = headers.findIndex(h => h.includes('minutes') || h.includes('duration') || h.includes('time'));

    if (dateIdx === -1 || minutesIdx === -1) return [];

    const dailyData: Record<string, Record<string, number>> = {};

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = line.split(',').map(c => c.trim());
      if (cols.length <= Math.max(dateIdx, minutesIdx)) continue;

      const dateStr = cols[dateIdx];
      const minutesVal = parseFloat(cols[minutesIdx]);
      let category = categoryIdx !== -1 ? cols[categoryIdx].toLowerCase() : 'social';

      let normalizedDate = dateStr;
      try {
        const dateObj = new Date(dateStr);
        if (isNaN(dateObj.getTime())) continue;
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        normalizedDate = `${year}-${month}-${day}`;
      } catch {
        continue;
      }

      if (isNaN(minutesVal)) continue;

      if (!dailyData[normalizedDate]) {
        dailyData[normalizedDate] = {};
      }

      let targetMetric = 'social_minutes';
      if (category.includes('prod') || category.includes('work') || category.includes('office') || category.includes('educ')) {
        targetMetric = 'productivity_minutes';
      } else if (category.includes('entertain') || category.includes('game') || category.includes('video') || category.includes('movie') || category.includes('stream')) {
        targetMetric = 'entertainment_minutes';
      } else if (category.includes('health') || category.includes('fit') || category.includes('sport') || category.includes('well')) {
        targetMetric = 'health_minutes';
      } else if (category.includes('social') || category.includes('chat') || category.includes('messag') || category.includes('network')) {
        targetMetric = 'social_minutes';
      }

      dailyData[normalizedDate][targetMetric] = (dailyData[normalizedDate][targetMetric] || 0) + minutesVal;
    }

    for (const [date, metrics] of Object.entries(dailyData)) {
      for (const [metricKey, val] of Object.entries(metrics)) {
        events.push({
          date,
          hour: 12,
          metricKey,
          metricValue: Math.round(val),
          sourceType: 'SCREEN_TIME'
        });
      }
    }

    return events;
  }
}
