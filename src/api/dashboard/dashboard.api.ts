import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { DashboardSummary } from './dashboard.types';

export const getDashboardSummary = async (signal?: AbortSignal): Promise<DashboardSummary> => {
  return (await apiRequest<DashboardSummary>(ENDPOINTS.dashboard.summary, { auth: true, signal }))
    .data;
};
