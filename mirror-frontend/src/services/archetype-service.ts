import api from './api';

export interface StressIndicator {
  metric: string;
  correlation: number;
  pValue: number;
}

export interface StressSignature {
  indicators: StressIndicator[];
}

export interface BehavioralArchetype {
  id: string;
  userId: string;
  chronotypeScore: number;
  socialRechargeScore: number;
  workIntensityCycleDays: number;
  stressSignatureJson: StressSignature;
  computedAt: string;
}

export const getArchetype = async (): Promise<BehavioralArchetype> => {
  const res = await api.get<BehavioralArchetype>('/archetype');
  return res.data;
};

export const calculateArchetype = async (): Promise<BehavioralArchetype> => {
  const res = await api.post<BehavioralArchetype>('/archetype/calculate');
  return res.data;
};
