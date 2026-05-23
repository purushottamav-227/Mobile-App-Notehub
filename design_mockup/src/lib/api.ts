import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000/api';

export function createApiClient(token?: string) {
  return axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    }
  });
}

const adminCode = 'Notehub_Admin@2026';

export const apiClient = {
  register: async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: 'user' | 'admin';
  }) => {
    const response = await axios.post(`${API_BASE_URL}/auth/register`, {
      ...payload,
      role: payload.role ?? 'user'
    });
    return response.data.data;
  },

  login: async (payload: {
    email: string;
    password: string;
    role: 'user' | 'admin';
  }) => {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      ...payload,
      adminCode: payload.role === 'admin' ? adminCode : undefined
    });
    return response.data.data;
  },

  getNotes: async () => {
    const response = await axios.get(`${API_BASE_URL}/notes`);
    return response.data.data;
  },

  uploadPDF: async (formData: FormData, token: string) => {
    const response = await axios.post(`${API_BASE_URL}/files/pdf/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: `Bearer ${token}`
      }
    });
    return response.data.data;
  },

  downloadPDF: async (noteId: string) => {
    const response = await axios.get(`${API_BASE_URL}/files/pdf/${noteId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  incrementDownload: async (noteId: string, token: string) => {
    const response = await axios.patch(
      `${API_BASE_URL}/notes/${noteId}/download`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
    return response.data.data ?? response.data;
  },

  incrementLike: async (noteId: string, token: string) => {
    const response = await axios.patch(
      `${API_BASE_URL}/notes/${noteId}/like`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
    return response.data.data ?? response.data;
  },

  viewPDF: (noteId: string) => {
    return `${API_BASE_URL}/files/pdf/${noteId}/view`;
  },

  uploadProfilePicture: async (userId: string, file: File, token: string) => {
    const formData = new FormData();
    formData.append('profilePicture', file);

    const response = await axios.post(
      `${API_BASE_URL}/files/profile/${userId}/upload`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      }
    );
    return response.data.data;
  },

  getProfilePicture: (userId: string) => {
    return `${API_BASE_URL}/files/profile/${userId}`;
  }
};
