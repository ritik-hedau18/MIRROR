import api from './api';

export interface WeeklyReport {
  id: string;
  userId: string;
  reportWeek: string;
  contentText: string;
  pdfPath?: string;
  generatedAt: string;
}

export const getReports = async (): Promise<WeeklyReport[]> => {
  const res = await api.get<WeeklyReport[]>('/reports');
  return res.data;
};

export const getLatestReport = async (): Promise<WeeklyReport> => {
  const res = await api.get<WeeklyReport>('/reports/latest');
  return res.data;
};

export const getReport = async (id: string): Promise<WeeklyReport> => {
  const res = await api.get<WeeklyReport>(`/reports/${id}`);
  return res.data;
};

export const downloadReportPdf = async (reportId: string, filename: string) => {
  const res = await api.get(`/reports/${reportId}/pdf`, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(link.href);
};
