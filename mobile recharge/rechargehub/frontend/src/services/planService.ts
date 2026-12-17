import apiClient from './apiClient';
import { Plan } from '../types';

export type PlanPayload = Omit<Plan, 'planId'>;

export const planService = {
  async getAll(category?: string, includeInactive = false): Promise<Plan[]> {
    const { data } = await apiClient.get<Plan[]>('/plans', {
      params: {
        ...(category && category !== 'ALL' ? { category } : {}),
        ...(includeInactive ? { includeInactive: true } : {}),
      },
    });
    return data;
  },

  async getById(id: number): Promise<Plan> {
    const { data } = await apiClient.get<Plan>(`/plans/${id}`);
    return data;
  },

  async create(payload: PlanPayload): Promise<Plan> {
    const { data } = await apiClient.post<Plan>('/plans', payload);
    return data;
  },

  async update(id: number, payload: PlanPayload): Promise<Plan> {
    const { data } = await apiClient.put<Plan>(`/plans/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/plans/${id}`);
    return data;
  },
};
