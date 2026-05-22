import { NativeModules, Platform } from 'react-native';

export type ApiRole = 'user' | 'admin';
export type ApiNoteStatus = 'pending' | 'approved' | 'rejected';

export type ApiUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: ApiRole;
};

export type ApiNote = {
  _id?: string;
  id?: string;
  title: string;
  subject: string;
  description?: string;
  pages: number;
  fileName: string;
  fileUrl?: string;
  status: ApiNoteStatus;
  likes: number;
  downloads: number;
  createdAt?: string;
  updatedAt?: string;
  authorId?:
    | string
    | {
        _id?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
      };
};

export type AuthRequest = {
  firstName?: string;
  lastName?: string;
  email: string;
  password: string;
  role: ApiRole;
  adminCode?: string;
};

export type AuthResponse = {
  token: string;
  user: ApiUser;
};

function getApiBaseUrls() {
  const urls = new Set<string>();

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    urls.add(`http://${window.location.hostname}:4000/api`);
    urls.add('http://localhost:4000/api');
  } else {
    const scriptURL = NativeModules.SourceCode?.scriptURL as string | undefined;
    const matchedHost = scriptURL?.match(/https?:\/\/([^/:]+)/)?.[1];
    if (matchedHost) {
      urls.add(`http://${matchedHost}:4000/api`);
    }
    if (Platform.OS === 'android') {
      urls.add('http://10.0.2.2:4000/api');
    }
    urls.add('http://localhost:4000/api');
    urls.add('http://127.0.0.1:4000/api');
  }

  return Array.from(urls);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const candidates = getApiBaseUrls();
  let lastError: Error | null = null;

  for (const baseUrl of candidates) {
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(init?.headers ?? {})
        }
      });

      const body = await response.json();

      if (!response.ok || !body.success) {
        throw new Error(body.message ?? 'Request failed');
      }

      return body.data as T;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Network request failed');
    }
  }

  throw lastError ?? new Error('Network request failed');
}

function authHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`
  };
}

export const notehubApi = {
  login(payload: AuthRequest) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  register(payload: AuthRequest) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  listApprovedNotes() {
    return request<ApiNote[]>('/notes');
  },
  listSubjects() {
    return request<string[]>('/notes/subjects');
  },
  listMyNotes(token: string) {
    return request<ApiNote[]>('/notes/me', {
      headers: authHeaders(token)
    });
  },
  createNote(
    token: string,
    payload: {
      title: string;
      subject: string;
      description?: string;
      pages: number;
      fileName: string;
      fileUrl?: string;
    }
  ) {
    return request<ApiNote>('/notes', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    });
  },
  likeNote(token: string, noteId: string) {
    return request<ApiNote>(`/notes/${noteId}/like`, {
      method: 'PATCH',
      headers: authHeaders(token)
    });
  },
  downloadNote(token: string, noteId: string) {
    return request<ApiNote>(`/notes/${noteId}/download`, {
      method: 'PATCH',
      headers: authHeaders(token)
    });
  },
  listAdminNotes(token: string, status?: ApiNoteStatus) {
    const query = status ? `?status=${status}` : '';
    return request<ApiNote[]>(`/admin/notes${query}`, {
      headers: authHeaders(token)
    });
  },
  updateNoteStatus(token: string, noteId: string, status: ApiNoteStatus) {
    return request<ApiNote>(`/admin/notes/${noteId}/status`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status })
    });
  },
  listUsers(token: string) {
    return request<ApiUser[]>('/admin/users', {
      headers: authHeaders(token)
    });
  },
  deleteUser(token: string, userId: string) {
    return request<{ id: string }>(`/admin/users/${userId}`, {
      method: 'DELETE',
      headers: authHeaders(token)
    });
  },
  createSubject(token: string, name: string) {
    return request<string>('/admin/subjects', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ name })
    });
  },
  updateSubject(token: string, currentName: string, nextName: string) {
    return request<string>(`/admin/subjects/${encodeURIComponent(currentName)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ name: nextName })
    });
  },
  deleteSubject(token: string, name: string) {
    return request<{ name: string }>(`/admin/subjects/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: authHeaders(token)
    });
  }
};
