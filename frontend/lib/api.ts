import axios from 'axios';
import { Dataset, QAHistory, QueryResponse } from './types';

const API_URL = 'http://localhost:8000';

const api = axios.create({
    baseURL: API_URL,
});

// Interceptor for auth token if we implement login
if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
}

export const datasets = {
    upload: async (file: File, name: string) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', name);
        const res = await api.post<Dataset>('/datasets/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return res.data;
    },

    get: async (id: string) => {
        const res = await api.get<Dataset>(`/datasets/${id}`);
        return res.data;
    },

    getHistory: async (id: string) => {
        const res = await api.get<QAHistory[]>(`/datasets/${id}/history`);
        return res.data;
    },

    ask: async (id: string, question: string) => {
        const res = await api.post<QueryResponse>(`/query/${id}`, { question });
        return res.data;
    },

    getAutoInsights: async (id: string) => {
        const res = await api.get<any>(`/datasets/${id}/auto-insights`);
        return res.data;
    }
};

export default api;
