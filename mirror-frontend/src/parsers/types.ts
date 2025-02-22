export interface BehavioralEvent {
  date: string;        // YYYY-MM-DD
  hour: number;        // 0-23
  metricKey: string;   // e.g. "msg_sent", "commit", "listening_minutes", etc.
  metricValue: number;
  sourceType: "WHATSAPP" | "SPOTIFY" | "GITHUB" | "CALENDAR" | "SCREEN_TIME";
}

export interface DataSourceParser {
  parse(fileContent: string): Promise<BehavioralEvent[]> | BehavioralEvent[];
  getSupportedFormat(): string;
  validate(fileContent: string): boolean;
}

// minor tweak: update verification rules and configs
