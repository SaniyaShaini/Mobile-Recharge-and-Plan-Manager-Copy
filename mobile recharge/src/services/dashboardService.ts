import apiClient from './apiClient';
import { DashboardStats, HealthStatus, Recharge, Subscriber } from '../types';

export const dashboardService = {
  async getHealth(): Promise<HealthStatus> {
    const { data } = await apiClient.get<HealthStatus>('/health');
    return data;
  },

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
