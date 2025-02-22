import type { BehavioralEvent, DataSourceParser } from './types';

export class WhatsAppParser implements DataSourceParser {
  private selfName: string;

  constructor(selfName: string = "Ritik") {
    this.selfName = selfName;
  }

  getSupportedFormat(): string {
    return '.txt';
  }

  validate(fileContent: string): boolean {
    const regex = /\d{1,2}\/\d{1,2}\/\d{2,4}/;
    return regex.test(fileContent.substring(0, 1000));
  }

  parse(fileContent: string): BehavioralEvent[] {
    const events: BehavioralEvent[] = [];
    const lines = fileContent.split('\n');
    
    const dailyData: Record<string, {
      msgSent: number;
      msgReceived: number;
      charLengthSum: number;
      charLengthCount: number;
      timestamps: Date[];
      directions: string[];
    }> = {};

    const regex = /(\d{1,2})\/(\d{1,2})\/(\d{2,4}),\s(\d{1,2}):(\d{2})\s?(AM|PM|am|pm)?\s-\s([^:]+):\s(.+)/;

    for (const line of lines) {
      const match = line.match(regex);
      if (match) {
        let [_, day, month, year, hourStr, minuteStr, ampm, sender, message] = match;
        
        if (year.length === 2) {
          year = '20' + year;
        }
        
        let hour = parseInt(hourStr, 10);
        const minute = parseInt(minuteStr, 10);
        if (ampm) {
          if (ampm.toLowerCase() === 'pm' && hour < 12) hour += 12;
          if (ampm.toLowerCase() === 'am' && hour === 12) hour = 0;
        }

        const dateKey = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        
        if (!dailyData[dateKey]) {
          dailyData[dateKey] = {
            msgSent: 0,
            msgReceived: 0,
            charLengthSum: 0,
            charLengthCount: 0,
            timestamps: [],
            directions: []
          };
        }

        const isSelf = sender.toLowerCase().includes(this.selfName.toLowerCase());
        if (isSelf) {
          dailyData[dateKey].msgSent++;
        } else {
          dailyData[dateKey].msgReceived++;
        }

        dailyData[dateKey].charLengthSum += message.length;
        dailyData[dateKey].charLengthCount++;

        const dateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), hour, minute);
        dailyData[dateKey].timestamps.push(dateObj);
        dailyData[dateKey].directions.push(isSelf ? 'SELF' : 'OTHER');
      }
    }

    for (const [date, data] of Object.entries(dailyData)) {
      if (data.msgSent > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'msg_sent',
          metricValue: data.msgSent,
          sourceType: 'WHATSAPP'
        });
      }

      if (data.msgReceived > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'msg_received',
          metricValue: data.msgReceived,
          sourceType: 'WHATSAPP'
        });
      }

      if (data.charLengthCount > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'msg_char_length_avg',
          metricValue: Math.round(data.charLengthSum / data.charLengthCount),
          sourceType: 'WHATSAPP'
        });
      }

      let latencySum = 0;
      let latencyCount = 0;
      for (let i = 1; i < data.timestamps.length; i++) {
        if (data.directions[i - 1] === 'OTHER' && data.directions[i] === 'SELF') {
          const diffMs = data.timestamps[i].getTime() - data.timestamps[i - 1].getTime();
          const diffMin = diffMs / (1000 * 60);
          if (diffMin >= 0 && diffMin <= 120) {
            latencySum += diffMin;
            latencyCount++;
          }
        }
      }

      if (latencyCount > 0) {
        events.push({
          date,
          hour: 12,
          metricKey: 'avg_response_latency_min',
          metricValue: Math.round(latencySum / latencyCount),
          sourceType: 'WHATSAPP'
        });
      }
    }

    return events;
  }
}
