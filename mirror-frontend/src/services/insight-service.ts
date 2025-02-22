import api from './api';

export interface InsightCard {
  id: string;
  userId: string;
  correlationId?: string;
  title: string;
  description: string;
  severity: 'INFO' | 'WARNING' | 'ALERT';
  isRead: boolean;
  createdAt: string;
  expiresAt?: string;
}

export const getActiveInsights = async (): Promise<InsightCard[]> => {
  const res = await api.get<InsightCard[]>('/insights');
  return res.data;
};

export const getInsightHistory = async (): Promise<InsightCard[]> => {
  const res = await api.get<InsightCard[]>('/insights/history');
  return res.data;
};

export const markInsightAsRead = async (id: string): Promise<void> => {
  await api.put(`/insights/${id}/read`);
};

export const triggerInsightEvaluation = async (): Promise<void> => {
  await api.post('/insights/evaluate');
};
