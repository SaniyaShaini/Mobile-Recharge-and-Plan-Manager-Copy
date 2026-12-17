import apiClient from './apiClient';
import { DashboardStats, Recharge, Subscriber } from '../types';

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const { data } = await apiClient.get<DashboardStats>('/admin/dashboard');
    return data;
  },

  async getAdminSubscribers(search?: string): Promise<Subscriber[]> {
    const { data } = await apiClient.get<Subscriber[]>('/admin/subscribers', {
      params: search ? { search } : undefined,
    });
    return data;
  },

  async getAdminRecharges(search?: string): Promise<Recharge[]> {
    const { data } = await apiClient.get<Recharge[]>('/admin/recharges', {
      params: search ? { search } : undefined,
    });
    return data;
  },
};
