import api from './api';

export interface EmotionVector {
  id: string;
  userId: string;
  journalEntryId?: string;
  journalDate: string;
  energy: number;
  anxiety: number;
  focus: number;
  socialEngagement: number;
  optimism: number;
  createdAt: string;
}

export const submitJournalEntry = async (text: string, date: string): Promise<EmotionVector> => {
  const res = await api.post<EmotionVector>('/journal', { text, date });
  return res.data;
};

export const getEmotionHistory = async (): Promise<EmotionVector[]> => {
  const res = await api.get<EmotionVector[]>('/journal/history');
  return res.data;
};

export const getJournalEntry = async (date: string) => {
  const res = await api.get(`/journal`, { params: { date } });
  return res.data;
};
