import apiClient from './apiClient';
import { Recharge } from '../types';

export interface CreateRechargePayload {
  planId: number;
  mobileNumber: string;
  paymentMethod: string;
}

export const rechargeService = {
  async create(payload: CreateRechargePayload): Promise<Recharge> {
    const { data } = await apiClient.post<Recharge>('/recharge', payload);
    return data;
  },

  async getHistory(subscriberId: number): Promise<Recharge[]> {
    const { data } = await apiClient.get<Recharge[]>(`/recharge/history/${subscriberId}`);
    return data;
  },

  async getById(id: number): Promise<Recharge> {
    const { data } = await apiClient.get<Recharge>(`/recharge/${id}`);
    return data;
  },
};
