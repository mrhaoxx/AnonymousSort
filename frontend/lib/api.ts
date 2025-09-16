import axios from 'axios';
import { SortOption, StartResponse, CurrentResponse, SubmitRequest, SubmitResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export const apiService = {
  // 开始排序 - 获取排除自己的选项列表
  async startRanking(name: string): Promise<StartResponse> {
    const response = await api.post<StartResponse>('/start', { name });
    return response.data;
  },

  // 获取当前排序结果
  async getCurrentResults(): Promise<CurrentResponse> {
    const response = await api.get<CurrentResponse>('/current');
    return response.data;
  },

  // 提交排序结果
  async submitRanking(data: SubmitRequest): Promise<SubmitResponse> {
    const response = await api.post<SubmitResponse>('/submit', data);
    return response.data;
  },

  // 健康检查
  async healthCheck(): Promise<{ success: boolean; message: string }> {
    const response = await api.get('/health');
    return response.data;
  },
};

export default apiService;
