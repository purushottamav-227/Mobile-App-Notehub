import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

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
    status: 'approved'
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
    status: 'approved'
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
    status: 'approved'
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
    status: 'approved'
  }
];

const initialUsers: User[] = [
  { id: 'user1', name: 'Alex Kumar', email: 'alex.kumar@email.com', role: 'user' },
  { id: 'user2', name: 'Sarah Chen', email: 'sarah.chen@email.com', role: 'user' },
  { id: 'user3', name: 'Michael Brown', email: 'michael.brown@email.com', role: 'user' },
  { id: 'user4', name: 'Emma Wilson', email: 'emma.wilson@email.com', role: 'user' },
  { id: 'admin1', name: 'Admin User', email: 'admin@notehub.com', role: 'admin' }
];

// Mock credentials for demo
const mockCredentials = {
  admin: { email: 'admin@notehub.com', password: 'admin123' },
  users: [
    { email: 'user@notehub.com', password: 'user123', name: 'Demo User' }
  ]
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [darkMode, setDarkMode] = useState(false);
  const [likedNotes, setLikedNotes] = useState<Set<string>>(new Set());
  const [downloadedNotes, setDownloadedNotes] = useState<Set<string>>(new Set());
  const [userActivity, setUserActivity] = useState<UserActivity>({
    uploads: 0,
    likes: 0,
    downloads: 0
  });

  // Load user activity when user changes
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
    try {
      // Check admin credentials
      if (email === mockCredentials.admin.email && password === mockCredentials.admin.password) {
        const adminUser = initialUsers.find(u => u.role === 'admin');
        if (adminUser) {
          setUser(adminUser);
          toast.success('Welcome back, Admin!');
          return true;
        }
      }

      // Check user credentials
      const mockUser = mockCredentials.users.find(u => u.email === email && u.password === password);
      if (mockUser) {
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
          setUser(existingUser);
        } else {
          const newUser: User = {
            id: 'user_' + Date.now(),
            name: mockUser.name,
            email: mockUser.email,
            role: 'user'
          };
          setUsers([...users, newUser]);
          setUser(newUser);
        }
        toast.success('Login successful!');
        return true;
      }

      toast.error('Invalid email or password');
      return false;
    } catch (error) {
      toast.error('Login failed. Please try again.');
      return false;
    }
  };

  const register = async (name: string, email: string, password: string, role: 'user' | 'admin'): Promise<boolean> => {
    try {
      // Check if email already exists
      if (users.find(u => u.email === email)) {
        toast.error('Email already registered');
        return false;
      }

      const newUser: User = {
        id: role === 'admin' ? 'admin_' + Date.now() : 'user_' + Date.now(),
        name,
        email,
        role
      };

      setUsers([...users, newUser]);
      setUser(newUser);
      toast.success('Registration successful!');
      return true;
    } catch (error) {
      toast.error('Registration failed. Please try again.');
      return false;
    }
  };

  const refreshNotes = async () => {
    // In production, this would fetch from Supabase
    // For now, we're using local state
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
    setNotes([newNote, ...notes]);
    toast.success('Note uploaded successfully!');
  };

  const updateNoteStatus = async (noteId: string, status: 'approved' | 'rejected') => {
    setNotes(notes.map(note =>
      note.id === noteId ? { ...note, status } : note
    ));
  };

  const likeNote = async (noteId: string) => {
    if (user?.role === 'guest') return;

    const isLiked = likedNotes.has(noteId);

    setNotes(notes.map(note => {
      if (note.id === noteId) {
        return { ...note, likes: isLiked ? note.likes - 1 : note.likes + 1 };
      }
      return note;
    }));

    if (isLiked) {
      setLikedNotes(prev => {
        const newSet = new Set(prev);
        newSet.delete(noteId);
        return newSet;
      });
    } else {
      setLikedNotes(prev => new Set(prev).add(noteId));
    }
  };

  const downloadNote = async (noteId: string) => {
    if (user?.role === 'guest') return;

    setNotes(notes.map(note =>
      note.id === noteId ? { ...note, downloads: note.downloads + 1 } : note
    ));

    setDownloadedNotes(prev => new Set(prev).add(noteId));
  };

  const addUser = async (userData: Omit<User, 'id'>) => {
    const newUser: User = {
      ...userData,
      id: Date.now().toString()
    };
    setUsers([...users, newUser]);
  };

  const updateUser = async (userId: string, updates: Partial<User>) => {
    setUsers(users.map(u =>
      u.id === userId ? { ...u, ...updates } : u
    ));
    if (user?.id === userId) {
      setUser({ ...user, ...updates });
    }
    toast.success('Profile updated successfully!');
  };

  const deleteUser = async (userId: string) => {
    setUsers(users.filter(u => u.id !== userId));
    toast.success('User deleted successfully');
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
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
