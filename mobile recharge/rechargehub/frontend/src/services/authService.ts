import apiClient from './apiClient';
import { AuthResponse } from '../types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  mobileNumber: string;
  password: string;
  confirmPassword: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
  mobileNumber: string;
  newPassword: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/auth/forgot-password', payload);
    return data;
  },

  async me(): Promise<Omit<AuthResponse, 'token'>> {
    const { data } = await apiClient.get<Omit<AuthResponse, 'token'>>('/auth/me');
    return data;
  },

  async getAdminStatus(): Promise<{ requiresInitialSetup: boolean }> {
    const { data } = await apiClient.get<{ requiresInitialSetup: boolean }>('/admin/status');
    return data;
  },

  async setupAdmin(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/admin/setup', payload);
    return data;
  },

  async loginAdmin(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/admin/login', payload);
    return data;
  },
};
