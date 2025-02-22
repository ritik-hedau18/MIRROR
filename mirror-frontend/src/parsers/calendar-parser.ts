import type { BehavioralEvent, DataSourceParser } from './types';
import ICAL from 'ical.js';

export class CalendarParser implements DataSourceParser {
  getSupportedFormat(): string {
    return '.ics';
  }

  validate(fileContent: string): boolean {
    return fileContent.includes('BEGIN:VCALENDAR');
  }

  parse(fileContent: string): BehavioralEvent[] {
    const events: BehavioralEvent[] = [];
    try {
      const jcalData = ICAL.parse(fileContent);
      const comp = new ICAL.Component(jcalData);
      const vevents = comp.getAllSubcomponents('vevent');

      const dailyData: Record<string, {
        meetingCount: number;
        meetingHours: number;
        events: { start: Date; end: Date }[];
      }> = {};

      for (const vevent of vevents) {
        const event = new ICAL.Event(vevent);
        const start = event.startDate.toJSDate();
        const end = event.endDate.toJSDate();

        if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;

        const year = start.getFullYear();
        const month = String(start.getMonth() + 1).padStart(2, '0');
        const day = String(start.getDate()).padStart(2, '0');
        const dateKey = `${year}-${month}-${day}`;

        const diffMs = end.getTime() - start.getTime();
        const durationHours = diffMs / (1000 * 60 * 60);

        if (durationHours >= 24) continue;

        if (!dailyData[dateKey]) {
          dailyData[dateKey] = {
            meetingCount: 0,
            meetingHours: 0,
            events: []
          };
        }

        dailyData[dateKey].meetingCount++;
        dailyData[dateKey].meetingHours += durationHours;
        dailyData[dateKey].events.push({ start, end });
      }

      for (const [date, data] of Object.entries(dailyData)) {
        events.push({
          date,
          hour: 12,
          metricKey: 'meeting_count',
          metricValue: data.meetingCount,
          sourceType: 'CALENDAR'
        });

        events.push({
          date,
          hour: 12,
          metricKey: 'meeting_hours',
          metricValue: parseFloat(data.meetingHours.toFixed(2)),
          sourceType: 'CALENDAR'
        });

        if (data.events.length === 0) continue;

        const sorted = data.events.sort((a, b) => a.start.getTime() - b.start.getTime());
        
        let longestFreeBlock = 0;
        let lastEnd = new Date(sorted[0].start);
        lastEnd.setHours(9, 0, 0, 0);
        
        const workEnd = new Date(sorted[0].start);
        workEnd.setHours(18, 0, 0, 0);

        for (const m of sorted) {
          if (m.start.getTime() > lastEnd.getTime()) {
            const gap = (Math.min(m.start.getTime(), workEnd.getTime()) - lastEnd.getTime()) / (1000 * 60 * 60);
            if (gap > longestFreeBlock) {
              longestFreeBlock = gap;
            }
          }
          if (m.end.getTime() > lastEnd.getTime()) {
            lastEnd = m.end;
          }
        }
        
        if (workEnd.getTime() > lastEnd.getTime()) {
          const gap = (workEnd.getTime() - lastEnd.getTime()) / (1000 * 60 * 60);
          if (gap > longestFreeBlock) {
            longestFreeBlock = gap;
          }
        }

        events.push({
          date,
          hour: 12,
          metricKey: 'longest_free_block_hours',
          metricValue: parseFloat(Math.max(0, longestFreeBlock).toFixed(2)),
          sourceType: 'CALENDAR'
        });
      }

    } catch (e) {
      console.error("Failed to parse calendar .ics file:", e);
    }
    return events;
  }
}
