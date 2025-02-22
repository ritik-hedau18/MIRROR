import { WhatsAppParser } from '../parsers/whatsapp-parser';
import { SpotifyParser } from '../parsers/spotify-parser';
import { GitHubParser } from '../parsers/github-parser';
import { CalendarParser } from '../parsers/calendar-parser';
import { ScreenTimeParser } from '../parsers/screentime-parser';
import type { DataSourceParser } from '../parsers/types';

export const useParsers = () => {
  const getParser = (sourceType: string): DataSourceParser => {
    switch (sourceType) {
      case 'WHATSAPP':
        return new WhatsAppParser();
      case 'SPOTIFY':
        return new SpotifyParser();
      case 'GITHUB':
        return new GitHubParser();
      case 'CALENDAR':
        return new CalendarParser();
      case 'SCREEN_TIME':
        return new ScreenTimeParser();
      default:
        throw new Error(`Unsupported source type: ${sourceType}`);
    }
  };

  return { getParser };
};
