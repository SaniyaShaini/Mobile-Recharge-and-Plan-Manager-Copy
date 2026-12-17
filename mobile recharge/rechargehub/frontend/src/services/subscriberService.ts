import apiClient from './apiClient';
import { Subscriber, SubscriberStatus } from '../types';

export const subscriberService = {
  async getAll(search?: string): Promise<Subscriber[]> {
    const { data } = await apiClient.get<Subscriber[]>('/subscribers', {
      params: search ? { search } : undefined,
    });
    return data;
  },

  async getById(id: number): Promise<Subscriber> {
    const { data } = await apiClient.get<Subscriber>(`/subscribers/${id}`);
    return data;
  },

  async update(
    id: number,
    payload: { fullName: string; mobileNumber: string; status: SubscriberStatus }
  ): Promise<Subscriber> {
    const { data } = await apiClient.put<Subscriber>(`/subscribers/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/subscribers/${id}`);
    return data;
  },
};
