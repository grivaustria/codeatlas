import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { HealthStatus } from './health.types';

export async function getHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return (await apiRequest<HealthStatus>(ENDPOINTS.health, { signal })).data;
}
