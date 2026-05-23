import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { apiClient } from '../../lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'guest' | 'user' | 'admin';
  profilePicture?: string;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  author: string;
  authorId: string;
  uploadDate: string;
  likes: number;
  downloads: number;
  pages: number;
  thumbnail: string;
  status: 'approved' | 'pending' | 'rejected';
  description?: string;
  fileUrl?: string;
}

export interface UserActivity {
  uploads: number;
  likes: number;
  downloads: number;
}

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  notes: Note[];
  addNote: (note: Omit<Note, 'id' | 'uploadDate' | 'likes' | 'downloads'>) => Promise<void>;
  updateNoteStatus: (noteId: string, status: 'approved' | 'rejected') => Promise<void>;
  likeNote: (noteId: string) => Promise<void>;
  downloadNote: (noteId: string) => Promise<void>;
  users: User[];
  addUser: (user: Omit<User, 'id'>) => Promise<void>;
  updateUser: (userId: string, updates: Partial<User>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
  likedNotes: Set<string>;
  userActivity: UserActivity;
  getUserUploads: () => Note[];
  refreshNotes: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, role: 'user' | 'admin') => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const demoPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
const authStorageKey = 'notehub-auth';
const tokenStorageKey = 'authToken';
const thumbnailColors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const initialNotes: Note[] = [
  {
    id: '1',
    title: 'Data Structures Complete Notes',
    subject: 'Computer Science',
    author: 'Alex Kumar',
    authorId: 'user1',
    uploadDate: '2026-04-18',
    likes: 234,
    downloads: 1200,
    pages: 45,
    thumbnail: '#4F46E5',
    status: 'approved',
    fileUrl: demoPdfUrl
  },
  {
    id: '2',
    title: 'Organic Chemistry Chapter 5-8',
    subject: 'Chemistry',
    author: 'Sarah Chen',
    authorId: 'user2',
    uploadDate: '2026-04-17',
    likes: 189,
    downloads: 856,
    pages: 32,
    thumbnail: '#10B981',
    status: 'approved',
    fileUrl: demoPdfUrl
  },
  {
    id: '3',
    title: 'Calculus II - Integration Techniques',
    subject: 'Mathematics',
    author: 'Michael Brown',
    authorId: 'user3',
    uploadDate: '2026-04-15',
    likes: 312,
    downloads: 1450,
    pages: 28,
    thumbnail: '#F59E0B',
    status: 'approved',
    fileUrl: demoPdfUrl
  },
  {
    id: '4',
    title: 'World History - Renaissance Period',
    subject: 'History',
    author: 'Emma Wilson',
    authorId: 'user4',
    uploadDate: '2026-04-14',
    likes: 145,
    downloads: 620,
    pages: 38,
    thumbnail: '#EF4444',
    status: 'approved',
    fileUrl: demoPdfUrl
  }
];

const initialUsers: User[] = [
  { id: 'user1', name: 'Alex Kumar', email: 'alex.kumar@email.com', role: 'user' },
  { id: 'user2', name: 'Sarah Chen', email: 'sarah.chen@email.com', role: 'user' },
  { id: 'user3', name: 'Michael Brown', email: 'michael.brown@email.com', role: 'user' },
  { id: 'user4', name: 'Emma Wilson', email: 'emma.wilson@email.com', role: 'user' },
  { id: 'admin1', name: 'Admin User', email: 'admin@notehub.com', role: 'admin' }
];

const mockCredentials = {
  admin: { email: 'admin@notehub.com', password: 'admin123' },
  users: [{ email: 'user@notehub.com', password: 'user123', name: 'Demo User' }]
};

const getThumbnailColor = (key: string) => {
  const sum = key.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
  return thumbnailColors[sum % thumbnailColors.length];
};

const mapBackendUser = (backendUser: any): User => ({
  id: String(backendUser.id ?? backendUser._id ?? ''),
  name: `${backendUser.firstName ?? ''} ${backendUser.lastName ?? ''}`.trim() || backendUser.name || 'NoteHub User',
  email: backendUser.email,
  role: backendUser.role,
  profilePicture: backendUser.profilePictureUrl || backendUser.profilePicture
});

const mapBackendNote = (backendNote: any): Note => {
  const author = backendNote.authorId;
  const authorName = typeof author === 'object' && author
    ? `${author.firstName ?? ''} ${author.lastName ?? ''}`.trim()
    : backendNote.authorName || 'NoteHub User';

  return {
    id: String(backendNote._id ?? backendNote.id),
    title: backendNote.title || 'Untitled Note',
    subject: backendNote.subject || 'General',
    author: authorName || 'NoteHub User',
    authorId: String(author?._id ?? backendNote.authorId ?? 'unknown'),
    uploadDate: backendNote.createdAt
      ? new Date(backendNote.createdAt).toISOString().split('T')[0]
      : backendNote.uploadDate ?? new Date().toISOString().split('T')[0],
    likes: Number(backendNote.likes ?? 0),
    downloads: Number(backendNote.downloads ?? 0),
    pages: Number(backendNote.pages ?? 1),
    thumbnail: backendNote.thumbnail ?? getThumbnailColor(String(backendNote._id ?? backendNote.id ?? backendNote.title)),
    status: backendNote.status === 'approved' || backendNote.status === 'pending' || backendNote.status === 'rejected'
      ? backendNote.status
      : 'approved',
    description: backendNote.description,
    fileUrl: backendNote.fileUrl || `/api/files/pdf/${backendNote._id ?? backendNote.id}/view`
  };
};

const persistAuthState = (user: User | null) => {
  if (!user) {
    localStorage.removeItem(authStorageKey);
    localStorage.removeItem(tokenStorageKey);
    return;
  }

  localStorage.setItem(authStorageKey, JSON.stringify(user));
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const storedAuth = localStorage.getItem(authStorageKey);
      return storedAuth ? (JSON.parse(storedAuth) as User) : null;
    } catch {
      return null;
    }
  });
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [darkMode, setDarkMode] = useState(false);
  const [likedNotes, setLikedNotes] = useState<Set<string>>(new Set());
  const [downloadedNotes, setDownloadedNotes] = useState<Set<string>>(new Set());
  const [userActivity, setUserActivity] = useState<UserActivity>({ uploads: 0, likes: 0, downloads: 0 });

  useEffect(() => {
    persistAuthState(user);
  }, [user]);

  useEffect(() => {
    if (user && user.role !== 'guest') {
      calculateUserActivity();
    } else {
      setUserActivity({ uploads: 0, likes: 0, downloads: 0 });
    }
  }, [user, notes, likedNotes, downloadedNotes]);

  const calculateUserActivity = () => {
    if (!user || user.role === 'guest') return;

    const uploads = notes.filter(note => note.authorId === user.id).length;
    const likes = likedNotes.size;
    const downloads = downloadedNotes.size;

    setUserActivity({ uploads, likes, downloads });
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const role = email === mockCredentials.admin.email ? 'admin' : 'user';

    try {
      const response = await apiClient.login({ email, password, role });
      const { token, user: backendUser } = response;
      const authenticatedUser = mapBackendUser(backendUser);
      localStorage.setItem(tokenStorageKey, token);
      setUser(authenticatedUser);
      toast.success('Login successful!');
      return true;
    } catch (error) {
      if (email === mockCredentials.admin.email && password === mockCredentials.admin.password) {
        const adminUser = initialUsers.find(item => item.role === 'admin');
        if (adminUser) {
          localStorage.setItem(tokenStorageKey, 'demo-admin-token');
          setUser(adminUser);
          toast.success('Welcome back, Admin!');
          return true;
        }
      }

      const mockUser = mockCredentials.users.find(item => item.email === email && item.password === password);
      if (mockUser) {
        const existingUser = users.find(item => item.email === email);
        const fallbackUser: User = existingUser ?? {
          id: `user_${Date.now()}`,
          name: mockUser.name,
          email: mockUser.email,
          role: 'user'
        };
        localStorage.setItem(tokenStorageKey, 'demo-user-token');
        setUser(fallbackUser);
        setUsers(prev => (existingUser ? prev : [...prev, fallbackUser]));
        toast.success('Login successful!');
        return true;
      }

      const errorMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(errorMessage || 'Invalid email or password');
      return false;
    }
  };

  const register = async (name: string, email: string, password: string, role: 'user' | 'admin'): Promise<boolean> => {
    try {
      const [firstName, ...lastNameParts] = name.trim().split(/\s+/);
      const lastName = lastNameParts.join(' ') || 'User';

      const response = await apiClient.register({
        firstName,
        lastName,
        email,
        password,
        role
      });

      const { token, user: backendUser } = response;
      const authenticatedUser = mapBackendUser(backendUser);
      localStorage.setItem(tokenStorageKey, token);
      setUser(authenticatedUser);
      setUsers(prev => [...prev, authenticatedUser]);
      toast.success('Registration successful!');
      return true;
    } catch (error) {
      const existingUser = users.find(item => item.email === email);
      if (existingUser) {
        toast.error('Email already registered');
        return false;
      }

      const fallbackUser: User = {
        id: role === 'admin' ? `admin_${Date.now()}` : `user_${Date.now()}`,
        name,
        email,
        role
      };
      localStorage.setItem(tokenStorageKey, 'demo-registration-token');
      setUser(fallbackUser);
      setUsers(prev => [...prev, fallbackUser]);
      toast.success('Registration successful!');
      return true;
    }
  };

  const refreshNotes = async () => {
    try {
      const backendNotes = await apiClient.getNotes();
      if (!Array.isArray(backendNotes)) {
        return;
      }

      setNotes(backendNotes.map(mapBackendNote));
    } catch {
      // Keep existing notes if the API is unavailable.
    }
  };

  const addNote = async (note: Omit<Note, 'id' | 'uploadDate' | 'likes' | 'downloads'>) => {
    const newNote: Note = {
      ...note,
      id: Date.now().toString(),
      uploadDate: new Date().toISOString().split('T')[0],
      likes: 0,
      downloads: 0,
      status: 'pending'
    };

    setNotes(prev => [newNote, ...prev]);
    toast.success('Note uploaded successfully!');
  };

  const updateNoteStatus = async (noteId: string, status: 'approved' | 'rejected') => {
    setNotes(prev => prev.map(note => (note.id === noteId ? { ...note, status } : note)));
  };

  const likeNote = async (noteId: string) => {
    if (user?.role === 'guest') return;

    const token = localStorage.getItem(tokenStorageKey);
    const isLiked = likedNotes.has(noteId);

    setNotes(prev => prev.map(note => {
      if (note.id === noteId) {
        return { ...note, likes: isLiked ? note.likes - 1 : note.likes + 1 };
      }
      return note;
    }));

    if (token) {
      try {
        await apiClient.incrementLike(noteId, token);
      } catch {
        // keep optimistic local update
      }
    }

    setLikedNotes(prev => {
      const next = new Set(prev);
      if (isLiked) {
        next.delete(noteId);
      } else {
        next.add(noteId);
      }
      return next;
    });
  };

  const downloadNote = async (noteId: string) => {
    if (user?.role === 'guest') return;

    const token = localStorage.getItem(tokenStorageKey);

    setNotes(prev => prev.map(note =>
      note.id === noteId ? { ...note, downloads: note.downloads + 1 } : note
    ));

    if (token) {
      try {
        await apiClient.incrementDownload(noteId, token);
      } catch {
        // keep optimistic local update
      }
    }

    setDownloadedNotes(prev => new Set(prev).add(noteId));
  };

  const addUser = async (userData: Omit<User, 'id'>) => {
    const newUser: User = {
      ...userData,
      id: Date.now().toString()
    };

    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = async (userId: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(userItem =>
      userItem.id === userId ? { ...userItem, ...updates } : userItem
    ));

    if (user?.id === userId) {
      setUser({ ...user, ...updates });
    }

    toast.success('Profile updated successfully!');
  };

  const deleteUser = async (userId: string) => {
    setUsers(prev => prev.filter(userItem => userItem.id !== userId));
    toast.success('User deleted successfully');
  };

  const toggleDarkMode = () => {
    setDarkMode(prev => !prev);
  };

  const getUserUploads = (): Note[] => {
    if (!user || user.role === 'guest') return [];
    return notes.filter(note => note.authorId === user.id);
  };

  return (
    <AppContext.Provider value={{
      user,
      setUser,
      notes,
      addNote,
      updateNoteStatus,
      likeNote,
      downloadNote,
      users,
      addUser,
      updateUser,
      deleteUser,
      darkMode,
      toggleDarkMode,
      likedNotes,
      userActivity,
      getUserUploads,
      refreshNotes,
      login,
      register
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }

  return context;
}
