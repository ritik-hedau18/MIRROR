import api from './api';

export interface Correlation {
  id: string;
  userId: string;
  signalA: string;
  signalB: string;
  pearsonR: number;
  pValue: number;
  windowDays: number;
  lagDays: number;
  computedAt: string;
  isSignificant: boolean;
  isActive: boolean;
}

export interface BehavioralEvent {
  id?: string;
  userId?: string;
  sourceType: 'WHATSAPP' | 'SPOTIFY' | 'GITHUB' | 'CALENDAR' | 'SCREEN_TIME';
  eventDate: string;
  eventHour: number;
  metricKey: string;
  metricValue: number;
  createdAt?: string;
}

export const getActiveCorrelations = async (): Promise<Correlation[]> => {
  const res = await api.get<Correlation[]>('/correlations');
  return res.data;
};

export const triggerCorrelationAnalysis = async (windowDays = 14): Promise<Correlation[]> => {
  const res = await api.post<Correlation[]>('/correlations/trigger', null, {
    params: { windowDays },
  });
  return res.data;
};

export const getBehavioralEvents = async (): Promise<BehavioralEvent[]> => {
  const res = await api.get<BehavioralEvent[]>('/behavioral/events');
  return res.data;
};

export const uploadBehavioralEvents = async (events: BehavioralEvent[]): Promise<void> => {
  await api.post('/behavioral/events', events);
};
