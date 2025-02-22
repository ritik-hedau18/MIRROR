import api from './api';

export const getUserSettings = async (): Promise<Record<string, any>> => {
  const res = await api.get<Record<string, any>>('/user/settings');
  return res.data;
};

export const updateUserSettings = async (settings: Record<string, any>): Promise<Record<string, any>> => {
  const res = await api.put<Record<string, any>>('/user/settings', settings);
  return res.data;
};

export const hardDeleteAccount = async (): Promise<void> => {
  await api.delete('/user/data');
};
