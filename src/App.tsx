import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { notehubApi, type ApiNote, type ApiUser } from './services/notehubApi';

type Role = 'guest' | 'user' | 'admin';
type Tab = 'home' | 'upload' | 'profile' | 'admin' | 'guest';
type Status = 'approved' | 'pending' | 'rejected';
type SortBy = 'recent' | 'likes' | 'downloads';
type AuthMode = 'login' | 'register';

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Exclude<Role, 'guest'>;
};

type Note = {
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
  status: Status;
  description?: string;
  fileName?: string;
  fileUrl?: string;
};

type AuthPayload = {
  firstName?: string;
  lastName?: string;
  email: string;
  password: string;
  role: Exclude<Role, 'guest'>;
  adminCode?: string;
};

type AuthResult = {
  ok: boolean;
  message: string;
};

type AppState = {
  user: User | null;
  setUser: (user: User | null) => void;
  notes: Note[];
  users: User[];
  subjects: string[];
  darkMode: boolean;
  likedNotes: Set<string>;
  savedNotes: Set<string>;
  loading: boolean;
  userActivity: { uploads: number; likes: number; downloads: number };
  login: (payload: AuthPayload) => Promise<AuthResult>;
  register: (payload: AuthPayload) => Promise<AuthResult>;
  addNote: (note: Omit<Note, 'id' | 'uploadDate' | 'likes' | 'downloads' | 'status'>) => Promise<void>;
  updateNoteStatus: (id: string, status: Status) => Promise<void>;
  likeNote: (id: string) => Promise<void>;
  downloadNote: (id: string) => Promise<void>;
  toggleSaveNote: (id: string) => void;
  updateUser: (id: string, update: Partial<User>) => void;
  deleteUser: (id: string) => Promise<void>;
  createSubject: (name: string) => Promise<AuthResult>;
  renameSubject: (currentName: string, nextName: string) => Promise<AuthResult>;
  removeSubject: (name: string) => Promise<AuthResult>;
  signOut: () => void;
  toggleDarkMode: () => void;
  getRoleUsers: (role: Exclude<Role, 'guest'>) => User[];
};

type Theme = ReturnType<typeof makeTheme>;

const defaultSubjects = ['Computer Science', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 'History', 'Literature', 'Economics'];
const colors = ['#5b4cf5', '#18c08f', '#ffad14', '#f8474f', '#8b5cf6', '#ff5cb8'];
const demoPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
const SESSION_KEY = 'notehub_session_v1';

const AppContext = createContext<AppState | null>(null);

function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

function fullName(user: Pick<User, 'firstName' | 'lastName'>) {
  return `${user.firstName} ${user.lastName}`.trim();
}

function isValidEmail(email: string) {
  return /\S+@\S+\.\S+/.test(email.trim());
}

function mapApiUser(user: ApiUser): User {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role
  };
}

function pickColor(seed: string) {
  const value = seed.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return colors[value % colors.length];
}

function hasWebStorage() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && !!window.localStorage;
}

function persistSession(session: { token: string; user: User } | null) {
  if (!hasWebStorage()) return;
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function restoreSession() {
  if (!hasWebStorage()) return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { token: string; user: User };
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function mapApiNote(note: ApiNote): Note {
  const populatedAuthor = typeof note.authorId === 'object' ? note.authorId : undefined;
  const authorName = populatedAuthor?.firstName
    ? `${populatedAuthor.firstName ?? ''} ${populatedAuthor.lastName ?? ''}`.trim()
    : 'NoteHub User';
  const id = note.id ?? note._id ?? String(Date.now());

  return {
    id,
    title: note.title,
    subject: note.subject,
    author: authorName,
    authorId: typeof note.authorId === 'string' ? note.authorId : populatedAuthor?._id ?? '',
    uploadDate: (note.createdAt ?? new Date().toISOString()).slice(0, 10),
    likes: note.likes,
    downloads: note.downloads,
    pages: note.pages,
    thumbnail: pickColor(id),
    status: note.status,
    description: note.description,
    fileName: note.fileName,
    fileUrl: note.fileUrl
  };
}

function dedupeNotes(items: Note[]) {
  const map = new Map<string, Note>();
  items.forEach(item => map.set(item.id, item));
  return Array.from(map.values()).sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
}

function AppProvider({ children }: { children: React.ReactNode }) {
  const restoredSession = restoreSession();
  const [user, setUser] = useState<User | null>(restoredSession?.user ?? null);
  const [token, setToken] = useState<string | null>(restoredSession?.token ?? null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [subjects, setSubjects] = useState<string[]>(defaultSubjects);
  const [darkMode, setDarkMode] = useState(false);
  const [likedNotes, setLikedNotes] = useState(new Set<string>());
  const [savedNotes, setSavedNotes] = useState(new Set<string>());
  const [downloadedNotes, setDownloadedNotes] = useState(new Set<string>());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const bootstrapData = async () => {
      try {
        const [approved, availableSubjects] = await Promise.all([
          notehubApi.listApprovedNotes(),
          notehubApi.listSubjects()
        ]);
        setNotes(approved.map(mapApiNote));
        setSubjects(availableSubjects.length ? availableSubjects : defaultSubjects);
      } catch {
        setNotes([]);
        setSubjects(defaultSubjects);
      }
    };

    void bootstrapData();
  }, []);

  useEffect(() => {
    persistSession(token && user ? { token, user } : null);
  }, [token, user]);

  useEffect(() => {
    const syncData = async () => {
      setLoading(true);
      if (!user || !token) {
        try {
          const [approved, availableSubjects] = await Promise.all([
            notehubApi.listApprovedNotes(),
            notehubApi.listSubjects()
          ]);
          setNotes(approved.map(mapApiNote));
          setSubjects(availableSubjects.length ? availableSubjects : defaultSubjects);
        } catch {
          setNotes([]);
        }
        setUsers([]);
        setLoading(false);
        return;
      }

      try {
        if (user.role === 'admin') {
          const [adminNotes, adminUsers, availableSubjects] = await Promise.all([
            notehubApi.listAdminNotes(token),
            notehubApi.listUsers(token),
            notehubApi.listSubjects()
          ]);
          setNotes(adminNotes.map(mapApiNote));
          setUsers(adminUsers.map(mapApiUser));
          setSubjects(availableSubjects.length ? availableSubjects : defaultSubjects);
          setLoading(false);
          return;
        }

        const [approvedNotes, myNotes, availableSubjects] = await Promise.all([
          notehubApi.listApprovedNotes(),
          notehubApi.listMyNotes(token),
          notehubApi.listSubjects()
        ]);
        setNotes(dedupeNotes([...approvedNotes.map(mapApiNote), ...myNotes.map(mapApiNote)]));
        setSubjects(availableSubjects.length ? availableSubjects : defaultSubjects);
        setUsers([]);
      } catch (error) {
        console.warn('Failed to sync data', error);
      } finally {
        setLoading(false);
      }
    };

    void syncData();
  }, [token, user]);

  const userActivity = useMemo(() => ({
    uploads: user ? notes.filter(note => note.authorId === user.id).length : 0,
    likes: likedNotes.size,
    downloads: downloadedNotes.size
  }), [downloadedNotes, likedNotes, notes, user]);

  const value = useMemo<AppState>(() => ({
    user,
    setUser,
    notes,
    users,
    subjects,
    darkMode,
    likedNotes,
    savedNotes,
    loading,
    userActivity,
    async login(payload) {
      if (user && token) {
        return { ok: false, message: `Already signed in as ${user.email}. Please log out first if you want to switch accounts.` };
      }
      try {
        const response = await notehubApi.login(payload);
        setToken(response.token);
        setUser(mapApiUser(response.user));
        return { ok: true, message: 'Signed in successfully.' };
      } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Login failed.' };
      }
    },
    async register(payload) {
      if (user && token) {
        return { ok: false, message: `Already signed in as ${user.email}. Please log out first if you want to create another account.` };
      }
      const firstName = payload.firstName?.trim() ?? '';
      const lastName = payload.lastName?.trim() ?? '';
      const email = payload.email.trim().toLowerCase();
      const password = payload.password.trim();

      if (!firstName || !lastName) {
        return { ok: false, message: 'First name and last name are required.' };
      }
      if (!isValidEmail(email)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (password.length < 8) {
        return { ok: false, message: 'Password must be at least 8 characters.' };
      }

      try {
        const response = await notehubApi.register({ ...payload, firstName, lastName, email, password });
        setToken(response.token);
        setUser(mapApiUser(response.user));
        return { ok: true, message: 'Account created successfully.' };
      } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Registration failed.' };
      }
    },
    async addNote(note) {
      if (!token) return;
      const created = await notehubApi.createNote(token, {
        title: note.title,
        subject: note.subject,
        description: note.description,
        pages: note.pages,
        fileName: note.fileName ?? 'Uploaded note'
      });
      setNotes(prev => dedupeNotes([mapApiNote(created), ...prev]));
    },
    async updateNoteStatus(id, status) {
      if (!token) return;
      try {
        const updated = await notehubApi.updateNoteStatus(token, id, status);
        setNotes(prev => prev.map(note => note.id === id ? mapApiNote(updated) : note));
      } catch (error) {
        Alert.alert('Update failed', error instanceof Error ? error.message : 'Unable to update note status.');
      }
    },
    async likeNote(id) {
      if (!user || !token) return;
      const alreadyLiked = likedNotes.has(id);
      setLikedNotes(prev => {
        const next = new Set(prev);
        alreadyLiked ? next.delete(id) : next.add(id);
        return next;
      });
      if (!alreadyLiked) {
        try {
          const updated = await notehubApi.likeNote(token, id);
          setNotes(prev => prev.map(note => note.id === id ? mapApiNote(updated) : note));
        } catch (error) {
          setLikedNotes(prev => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          Alert.alert('Like failed', error instanceof Error ? error.message : 'Unable to like this note.');
        }
      }
    },
    async downloadNote(id) {
      if (!user || !token) return;
      setDownloadedNotes(prev => new Set(prev).add(id));
      try {
        const updated = await notehubApi.downloadNote(token, id);
        setNotes(prev => prev.map(note => note.id === id ? mapApiNote(updated) : note));
      } catch (error) {
        Alert.alert('Download failed', error instanceof Error ? error.message : 'Unable to download this note.');
      }
    },
    toggleSaveNote(id) {
      if (!user) return;
      setSavedNotes(prev => {
        const next = new Set(prev);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
      });
    },
    updateUser(id, update) {
      setUsers(prev => prev.map(item => item.id === id ? { ...item, ...update } : item));
      if (user?.id === id) setUser({ ...user, ...update });
    },
    async deleteUser(id) {
      if (!token) return;
      try {
        await notehubApi.deleteUser(token, id);
        setUsers(prev => prev.filter(item => item.id !== id));
        setNotes(prev => prev.filter(note => note.authorId !== id));
      } catch (error) {
        Alert.alert('Delete failed', error instanceof Error ? error.message : 'Unable to delete this user.');
      }
    },
    async createSubject(name) {
      if (!token) return { ok: false, message: 'You must be signed in as admin.' };
      try {
        const created = await notehubApi.createSubject(token, name.trim());
        setSubjects(prev => Array.from(new Set([...prev, created])).sort((a, b) => a.localeCompare(b)));
        return { ok: true, message: 'Filter option added.' };
      } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Unable to add filter option.' };
      }
    },
    async renameSubject(currentName, nextName) {
      if (!token) return { ok: false, message: 'You must be signed in as admin.' };
      try {
        const updated = await notehubApi.updateSubject(token, currentName, nextName.trim());
        setSubjects(prev => prev.map(item => item === currentName ? updated : item).sort((a, b) => a.localeCompare(b)));
        setNotes(prev => prev.map(note => note.subject === currentName ? { ...note, subject: updated } : note));
        return { ok: true, message: 'Filter option updated.' };
      } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Unable to update filter option.' };
      }
    },
    async removeSubject(name) {
      if (!token) return { ok: false, message: 'You must be signed in as admin.' };
      try {
        await notehubApi.deleteSubject(token, name);
        setSubjects(prev => prev.filter(item => item !== name));
        return { ok: true, message: 'Filter option removed.' };
      } catch (error) {
        return { ok: false, message: error instanceof Error ? error.message : 'Unable to remove filter option.' };
      }
    },
    signOut() {
      setToken(null);
      setUser(null);
      setLikedNotes(new Set());
      setSavedNotes(new Set());
      setDownloadedNotes(new Set());
      persistSession(null);
    },
    toggleDarkMode() {
      setDarkMode(prev => !prev);
    },
    getRoleUsers(role) {
      return users.filter(item => item.role === role);
    }
  }), [darkMode, downloadedNotes, likedNotes, loading, notes, savedNotes, subjects, token, user, userActivity, users]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export default function App() {
  return (
    <AppProvider>
      <NoteHub />
    </AppProvider>
  );
}

function NoteHub() {
  const { user, darkMode, signOut } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [selectedRole, setSelectedRole] = useState<Role | null>(user?.role ?? null);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [tab, setTab] = useState<Tab>('home');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const logout = () => {
    signOut();
    setSelectedRole(null);
    setAuthMode('login');
    setTab('home');
    setSelectedNote(null);
    setShowSplash(false);
  };

  const theme = makeTheme(darkMode);

  if (showSplash) return <Splash theme={theme} />;

  if (!selectedRole) {
    return (
      <RoleSelection
        theme={theme}
        onSelect={role => {
          setSelectedRole(role);
          setAuthMode('login');
          if (role === 'guest') {
            signOut();
            setTab('home');
          }
        }}
      />
    );
  }

  if (!user && selectedRole !== 'guest') {
    return (
      <AuthScreen
        theme={theme}
        mode={authMode}
        role={selectedRole}
        onBack={() => setSelectedRole(null)}
        onSwitchMode={setAuthMode}
      />
    );
  }

  const activeRole: Role = user?.role ?? selectedRole;
  const activeTab: Tab = activeRole === 'guest' ? (tab === 'guest' ? 'guest' : 'home') : tab;

  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.bg }]}>
      <ExpoStatusBar style={darkMode ? 'light' : 'dark'} />
      <AppHeader role={activeRole} theme={theme} />
      <View style={styles.content}>
        {selectedNote ? <NoteDetail note={selectedNote} onBack={() => setSelectedNote(null)} /> : null}
        {!selectedNote && activeTab === 'home' ? <NoteFeed onOpen={setSelectedNote} /> : null}
        {!selectedNote && activeTab === 'upload' ? <UploadScreen onDone={() => setTab(activeRole === 'admin' ? 'admin' : 'home')} /> : null}
        {!selectedNote && activeTab === 'profile' ? <ProfileScreen onLogout={logout} /> : null}
        {!selectedNote && activeTab === 'guest' ? <GuestScreen onCreateAccount={() => { setSelectedRole('user'); setTab('home'); }} onLogout={logout} /> : null}
        {!selectedNote && activeTab === 'admin' ? <AdminDashboard /> : null}
      </View>
      {!selectedNote ? <BottomNav tab={activeTab} onChange={setTab} /> : null}
    </SafeAreaView>
  );
}

function Splash({ theme }: { theme: Theme }) {
  return (
    <SafeAreaView style={[styles.centerScreen, { backgroundColor: theme.softBg }]}>
      <StatusBar barStyle={theme.statusBar} />
      <View style={[styles.logoLarge, { shadowColor: theme.primary }]}>
        <Text style={styles.logoText}>NH</Text>
      </View>
      <Text style={[styles.splashTitle, { color: theme.text }]}>NoteHub</Text>
      <Text style={[styles.muted, { color: theme.subtle }]}>Share & Discover Study Materials</Text>
    </SafeAreaView>
  );
}

function RoleSelection({ theme, onSelect }: { theme: Theme; onSelect: (role: Role) => void }) {
  const layout = useResponsiveLayout();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.softBg }]}>
      <View style={[styles.centeredShell, { maxWidth: layout.contentWidth }]}>
        <View style={styles.roleHeader}>
          <View style={[styles.logo, { shadowColor: theme.primary }]}><Text style={styles.logoText}>NH</Text></View>
          <Text style={[styles.title, { color: theme.text }]}>Welcome to NoteHub</Text>
          <Text style={[styles.muted, { color: theme.subtle }]}>Choose how you want to continue</Text>
        </View>
        <View style={styles.stack}>
          <RoleCard icon="person-circle-outline" title="Continue as Guest" subtitle="Browse notes without signing in" onPress={() => onSelect('guest')} primary={false} />
          <RoleCard icon="person-outline" title="User Login" subtitle="Upload and share your notes" onPress={() => onSelect('user')} primary={false} />
          <RoleCard icon="shield-checkmark-outline" title="Admin Login" subtitle="Manage and approve notes" onPress={() => onSelect('admin')} primary />
        </View>
        <Text style={[styles.footerText, { color: theme.subtle }]}>By continuing, you agree to our Terms & Privacy Policy</Text>
      </View>
    </SafeAreaView>
  );
}

function RoleCard({
  icon,
  title,
  subtitle,
  primary,
  onPress
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  primary?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.roleCard, primary && styles.primaryCard, pressed && styles.pressed]}>
      <View style={[styles.roleIcon, primary ? styles.roleIconPrimary : null]}>
        <Ionicons name={icon} size={28} color={primary ? '#ffffff' : '#667085'} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, primary && styles.whiteText]}>{title}</Text>
        <Text style={[styles.cardSubtitle, primary && styles.primarySubtitle]}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

function AuthScreen({
  theme,
  mode,
  role,
  onBack,
  onSwitchMode
}: {
  theme: Theme;
  mode: AuthMode;
  role: Exclude<Role, 'guest'>;
  onBack: () => void;
  onSwitchMode: (mode: AuthMode) => void;
}) {
  const { login, register } = useApp();
  const layout = useResponsiveLayout();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');

  const submit = async () => {
    const payload: AuthPayload = { firstName, lastName, email, password, role, adminCode };
    const result = mode === 'login' ? await login(payload) : await register(payload);
    if (!result.ok) {
      Alert.alert('Check details', result.message);
      return;
    }
    Alert.alert(mode === 'login' ? 'Signed in' : 'Account created', result.message);
  };

  const isAdmin = role === 'admin';

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.softBg }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 24 : 16} style={styles.flex}>
        <View style={[styles.centeredShell, styles.authShell, { maxWidth: layout.authWidth }]}>
          <Pressable onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={theme.text} />
          </Pressable>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false}>
            <View style={[styles.authBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.logo, { shadowColor: theme.primary }]}><Text style={styles.logoText}>NH</Text></View>
              <Text style={[styles.title, { color: theme.text }]}>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</Text>
              <Text style={[styles.muted, { color: theme.subtle }]}>
                {isAdmin ? 'Sign in or sign up as an administrator' : 'Sign in to continue to NoteHub'}
              </Text>

              <View style={styles.authTabs}>
                <TabSwitch label="Sign In" active={mode === 'login'} onPress={() => onSwitchMode('login')} />
                <TabSwitch label="Sign Up" active={mode === 'register'} onPress={() => onSwitchMode('register')} />
              </View>

              {mode === 'register' ? (
                <View style={layout.isCompact ? styles.nameColumn : styles.nameRow}>
                  <View style={styles.nameField}>
                    <Input label="First Name" value={firstName} onChangeText={setFirstName} icon="person-outline" theme={theme} />
                  </View>
                  <View style={styles.nameField}>
                    <Input label="Last Name" value={lastName} onChangeText={setLastName} icon="person-outline" theme={theme} />
                  </View>
                </View>
              ) : null}

              <Input label="Email Address" value={email} onChangeText={setEmail} icon="mail-outline" keyboardType="email-address" autoCapitalize="none" theme={theme} />
              <Input label="Password" value={password} onChangeText={setPassword} icon="lock-closed-outline" secureTextEntry theme={theme} />
              {isAdmin ? (
                <Input
                  label="Admin Secret Code"
                  value={adminCode}
                  onChangeText={setAdminCode}
                  icon="key-outline"
                  secureTextEntry
                  autoCapitalize="characters"
                  theme={theme}
                />
              ) : null}

              <Pressable onPress={submit} style={({ pressed }) => [styles.primaryButton, styles.fullButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>{mode === 'login' ? (isAdmin ? 'Admin Sign In' : 'Sign In') : (isAdmin ? 'Admin Sign Up' : 'Create Account')}</Text>
              </Pressable>

              <Text style={[styles.authFooter, { color: theme.subtle }]}>
                {isAdmin ? 'Use the shared admin code during sign in and sign up.' : 'Account setup is available for standard user access.'}
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AppHeader({ role, theme }: { role: Role; theme: Theme }) {
  const titles = {
    guest: 'Share & Discover Study Materials',
    user: 'Share & Discover Study Materials',
    admin: 'Review, upload, and manage notes'
  };

  return (
    <View style={[styles.header, { backgroundColor: theme.header }]}>
      <Text style={styles.headerTitle}>NoteHub</Text>
      <Text style={[styles.headerSub, { color: theme.headerTextMuted }]}>{titles[role]}</Text>
    </View>
  );
}

function NoteFeed({ onOpen }: { onOpen: (note: Note) => void }) {
  const { notes, darkMode, user, subjects, loading } = useApp();
  const theme = makeTheme(darkMode);
  const layout = useResponsiveLayout();
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('All');
  const [sort, setSort] = useState<SortBy>('recent');
  const subjectOptions = useMemo(() => ['All', ...subjects], [subjects]);

  useEffect(() => {
    if (!subjectOptions.includes(subject)) {
      setSubject('All');
    }
  }, [subject, subjectOptions]);

  const filtered = notes
    .filter(note => note.status === 'approved')
    .filter(note => [note.title, note.subject, note.author].join(' ').toLowerCase().includes(query.toLowerCase()))
    .filter(note => subject === 'All' || note.subject === subject)
    .sort((a, b) => sort === 'likes' ? b.likes - a.likes : sort === 'downloads' ? b.downloads - a.downloads : b.uploadDate.localeCompare(a.uploadDate));

  const navRole = user?.role ?? 'guest';

  return (
    <View style={[styles.flex, { backgroundColor: theme.softBg }]}>
      <SectionHeader title="Discover Notes" subtitle="Find and share study materials" theme={theme} />
      <View style={[styles.searchWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={18} color={theme.subtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, subjects, or authors..."
          placeholderTextColor={theme.subtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>
      <View style={styles.filterRow}>
        <View style={styles.filterGrow}>
          <ChipRow items={subjectOptions} active={subject} onChange={setSubject} />
        </View>
        <View style={styles.filterGrow}>
          <ChipRow items={['recent', 'likes', 'downloads']} active={sort} onChange={item => setSort(item as SortBy)} compact />
        </View>
      </View>
      <FlatList
        data={filtered}
        numColumns={layout.noteColumns}
        key={layout.noteColumns}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={layout.noteColumns > 1 ? styles.gridRow : undefined}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={loading ? <LoadingInline theme={theme} label="Refreshing notes..." /> : null}
        ListEmptyComponent={<EmptyState icon="search-outline" title="No notes found" />}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / layout.noteColumns, maxWidth: `${100 / layout.noteColumns}%` }}>
            <NoteCard note={item} onPress={() => onOpen(item)} theme={theme} compact={navRole === 'guest'} />
          </View>
        )}
      />
    </View>
  );
}

function NoteCard({ note, onPress, theme, compact }: { note: Note; onPress: () => void; theme: Theme; compact?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.noteCard, { backgroundColor: theme.card, borderColor: theme.border }, pressed && styles.pressed]}>
      <View style={[styles.noteThumb, { backgroundColor: note.thumbnail }]}>
        <Ionicons name="document-text-outline" size={38} color="rgba(255,255,255,0.72)" />
      </View>
      <View style={styles.noteBody}>
        <Text numberOfLines={2} style={[styles.noteTitle, { color: theme.text }]}>{note.title}</Text>
        <Text numberOfLines={1} style={[styles.badge, { backgroundColor: theme.badge, color: theme.badgeText }]}>{note.subject}</Text>
        {!compact ? <Text numberOfLines={1} style={[styles.noteAuthor, { color: theme.subtle }]}>{note.author}</Text> : null}
        <View style={styles.noteStats}>
          <Stat icon="heart-outline" value={note.likes} color={theme.subtle} />
          <Stat icon="download-outline" value={note.downloads} color={theme.subtle} />
        </View>
      </View>
    </Pressable>
  );
}

function NoteDetail({ note, onBack }: { note: Note; onBack: () => void }) {
  const { likeNote, downloadNote, toggleSaveNote, likedNotes, savedNotes, user, darkMode } = useApp();
  const theme = makeTheme(darkMode);
  const guest = !user;
  const viewPdf = async () => {
    const pdfUrl = note.fileUrl ?? demoPdfUrl;
    try {
      await Linking.openURL(pdfUrl);
    } catch {
      Alert.alert('Preview unavailable', 'Unable to open this PDF preview right now.');
    }
  };

  return (
    <ScrollView style={[styles.flex, { backgroundColor: theme.softBg }]} contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
      <Pressable onPress={onBack} style={styles.rowButton}>
        <Ionicons name="arrow-back" size={20} color={theme.text} />
        <Text style={[styles.rowButtonText, { color: theme.text }]}>Back</Text>
      </Pressable>
      <View style={[styles.detailHero, { backgroundColor: note.thumbnail }]}>
        <Ionicons name="document-text-outline" size={74} color="rgba(255,255,255,0.76)" />
      </View>
      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.detailTitle, { color: theme.text }]}>{note.title}</Text>
        <Text style={[styles.badge, { backgroundColor: theme.badge, color: theme.badgeText }]}>{note.subject}</Text>
        <Text style={[styles.description, { color: theme.subtle }]}>{note.description}</Text>
        <View style={styles.metaGrid}>
          <Info label="Author" value={note.author} icon="person-outline" theme={theme} />
          <Info label="Pages" value={`${note.pages}`} icon="albums-outline" theme={theme} />
          <Info label="Likes" value={`${note.likes}`} icon="heart-outline" theme={theme} />
          <Info label="Downloads" value={`${note.downloads}`} icon="download-outline" theme={theme} />
        </View>
        {guest ? <Text style={[styles.notice, { color: theme.infoText, backgroundColor: theme.infoBg }]}>Guest mode can only preview PDFs. Sign in as a user or admin to like, save, and download notes.</Text> : null}
        <Pressable onPress={() => void viewPdf()} style={[styles.primaryButton, styles.fullButton]}>
          <Ionicons name="eye-outline" size={18} color="#ffffff" />
          <Text style={styles.primaryButtonText}>View PDF</Text>
        </Pressable>
        {!guest ? (
          <>
            <View style={styles.actions}>
              <Pressable onPress={() => void likeNote(note.id)} style={styles.secondaryButton}>
                <Ionicons name={likedNotes.has(note.id) ? 'heart' : 'heart-outline'} size={18} color="#5b4cf5" />
                <Text style={styles.secondaryButtonText}>{likedNotes.has(note.id) ? 'Liked' : 'Like'}</Text>
              </Pressable>
              <Pressable onPress={() => toggleSaveNote(note.id)} style={styles.secondaryButton}>
                <Ionicons name={savedNotes.has(note.id) ? 'bookmark' : 'bookmark-outline'} size={18} color="#5b4cf5" />
                <Text style={styles.secondaryButtonText}>{savedNotes.has(note.id) ? 'Saved' : 'Save'}</Text>
              </Pressable>
            </View>
            <Pressable onPress={() => void downloadNote(note.id)} style={[styles.primaryButton, styles.fullButton]}>
              <Ionicons name="download-outline" size={18} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Download Note</Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

function UploadScreen({ onDone }: { onDone: () => void }) {
  const { addNote, user, darkMode, subjects } = useApp();
  const theme = makeTheme(darkMode);
  const layout = useResponsiveLayout();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0] ?? defaultSubjects[0]);
  const [pages, setPages] = useState('');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (subjects.length && !subjects.includes(subject)) {
      setSubject(subjects[0]);
    }
  }, [subject, subjects]);

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (!result.canceled) setFileName(result.assets[0]?.name ?? 'Selected PDF');
  };

  const submit = async () => {
    if (!title.trim() || !subject || !pages.trim() || !fileName) {
      Alert.alert('Missing details', 'Please add a PDF, title, subject, and page count.');
      return;
    }
    try {
      await addNote({
        title: title.trim(),
        subject,
        author: user ? fullName(user) : 'Unknown',
        authorId: user?.id ?? '',
        pages: Number(pages) || 1,
        thumbnail: colors[Math.floor(Math.random() * colors.length)],
        description: description.trim() || 'No description added yet.',
        fileName
      });
      Alert.alert('Uploaded', 'Your note was submitted for admin review.');
      onDone();
    } catch (error) {
      Alert.alert('Upload failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 24 : 16} style={[styles.flex, { backgroundColor: theme.softBg }]}>
      <SectionHeader title="Upload Notes" subtitle="Share your study materials" theme={theme} />
      <ScrollView
        contentContainerStyle={[styles.form, styles.formContent, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={pickFile} style={[styles.uploadBox, { backgroundColor: theme.card, borderColor: fileName ? theme.primary : theme.border }]}>
          <Ionicons name={fileName ? 'document-attach-outline' : 'cloud-upload-outline'} size={34} color={theme.primary} />
          <Text style={[styles.uploadText, { color: theme.text }]}>{fileName || 'Tap to upload PDF'}</Text>
          <Text style={[styles.smallText, { color: theme.subtle }]}>Max size: 50MB</Text>
        </Pressable>
        <Input label="Title" value={title} onChangeText={setTitle} icon="document-text-outline" theme={theme} />
        <Text style={[styles.label, { color: theme.text }]}>Subject</Text>
        <ChipRow items={subjects} active={subject} onChange={setSubject} />
        <Input label="Number of Pages" value={pages} onChangeText={setPages} icon="albums-outline" keyboardType="number-pad" theme={theme} />
        <Input label="Description" value={description} onChangeText={setDescription} icon="create-outline" multiline theme={theme} />
        <Text style={[styles.notice, { color: theme.infoText, backgroundColor: theme.infoBg }]}>Uploaded notes stay pending until an admin approves them.</Text>
      </ScrollView>
      <View style={[styles.bottomBar, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Pressable onPress={submit} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Upload Notes</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ProfileScreen({ onLogout }: { onLogout: () => void }) {
  const { user, updateUser, darkMode, toggleDarkMode, userActivity, savedNotes } = useApp();
  const theme = makeTheme(darkMode);
  const layout = useResponsiveLayout();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');

  if (!user) return null;

  const isAdmin = user.role === 'admin';

  return (
    <ScrollView style={[styles.flex, { backgroundColor: theme.softBg }]} contentContainerStyle={[styles.profileContent, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]} showsVerticalScrollIndicator={false}>
      <SectionHeader title="Profile" subtitle="Manage your account" theme={theme} />
      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.avatar, { backgroundColor: theme.avatarBg }]}>
          <Text style={styles.avatarText}>{user.firstName.slice(0, 1).toUpperCase()}</Text>
        </View>
        {editing ? (
          <>
            <Input label="First Name" value={firstName} onChangeText={setFirstName} icon="person-outline" theme={theme} />
            <Input label="Last Name" value={lastName} onChangeText={setLastName} icon="person-outline" theme={theme} />
          </>
        ) : (
          <Text style={[styles.title, { color: theme.text }]}>{fullName(user)}</Text>
        )}
        <Text style={[styles.muted, { color: theme.subtle }]}>{user.email}</Text>
        <Text style={[styles.roleBadge, { color: theme.primary, backgroundColor: theme.badge }]}>{labelize(user.role)}</Text>

        <Text style={[styles.sectionLabel, { color: theme.subtle }]}>YOUR ACTIVITY</Text>
        <View style={styles.statsRow}>
          <MiniStat label="Uploaded" value={userActivity.uploads} theme={theme} />
          {!isAdmin ? <MiniStat label="Liked" value={userActivity.likes} theme={theme} /> : null}
          {!isAdmin ? <MiniStat label="Downloads" value={userActivity.downloads} theme={theme} /> : null}
        </View>

        <Text style={[styles.sectionLabel, { color: theme.subtle }]}>SETTINGS</Text>
        <SettingItem icon="settings-outline" label="Account Settings" theme={theme} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name={darkMode ? 'sunny-outline' : 'moon-outline'} size={18} color={theme.text} />
            <Text style={[styles.settingText, { color: theme.text }]}>{darkMode ? 'Light Mode' : 'Dark Mode'}</Text>
          </View>
          <Switch value={darkMode} onValueChange={toggleDarkMode} trackColor={{ false: '#d1d5db', true: '#8b5cf6' }} thumbColor="#ffffff" />
        </View>
        <SettingItem icon="document-text-outline" label="My Uploads" value={`${userActivity.uploads}`} theme={theme} />
        {!isAdmin ? <SettingItem icon="heart-outline" label="Saved Notes" value={`${savedNotes.size}`} theme={theme} /> : null}

        <Pressable
          onPress={() => {
            if (editing) updateUser(user.id, { firstName: firstName.trim() || user.firstName, lastName: lastName.trim() || user.lastName });
            setEditing(!editing);
          }}
          style={styles.secondaryButton}
        >
          <Ionicons name={editing ? 'checkmark-outline' : 'create-outline'} size={18} color="#5b4cf5" />
          <Text style={styles.secondaryButtonText}>{editing ? 'Save Profile' : 'Edit Profile'}</Text>
        </Pressable>
        <Pressable onPress={onLogout} style={[styles.dangerButton, { backgroundColor: theme.dangerBg }]}>
          <Ionicons name="log-out-outline" size={18} color="#ef4444" />
          <Text style={styles.dangerText}>Log Out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function GuestScreen({ onCreateAccount, onLogout }: { onCreateAccount: () => void; onLogout: () => void }) {
  const { darkMode } = useApp();
  const theme = makeTheme(darkMode);
  const layout = useResponsiveLayout();

  return (
    <ScrollView style={[styles.flex, { backgroundColor: theme.softBg }]} contentContainerStyle={[styles.profileContent, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]} showsVerticalScrollIndicator={false}>
      <SectionHeader title="Guest Mode" subtitle="Browse notes without an account" theme={theme} />
      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.guestTitleRow}>
          <View style={[styles.guestInfoIcon, { backgroundColor: theme.badge }]}>
            <Ionicons name="information-circle-outline" size={24} color={theme.primary} />
          </View>
          <Text style={[styles.panelTitle, { color: theme.text }]}>Guest Limitations</Text>
        </View>
        <FeatureRow allowed={false} text="Cannot upload notes" textColor={theme.text} />
        <FeatureRow allowed={false} text="Cannot download notes" textColor={theme.text} />
        <FeatureRow allowed={false} text="Cannot like or save notes" textColor={theme.text} />
        <FeatureRow allowed text="Can browse all approved notes" textColor={theme.text} />
        <FeatureRow allowed text="Can search and filter notes" textColor={theme.text} />
      </View>

      <View style={[styles.panel, styles.guestPrompt, { backgroundColor: theme.infoBg, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.primary }]}>Want to do more?</Text>
        <Text style={[styles.centerCopy, styles.guestPromptCopy, { color: theme.primary }]}>Create an account to upload, download, and interact with notes from the community.</Text>
        <Pressable onPress={onCreateAccount} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Create Account</Text>
        </Pressable>
      </View>

      <Pressable onPress={onLogout} style={[styles.guestExit, { backgroundColor: theme.dangerBg }]}>
        <Ionicons name="log-out-outline" size={18} color="#ef4444" />
        <Text style={styles.dangerText}>Exit Guest Mode</Text>
      </Pressable>
    </ScrollView>
  );
}

function AdminDashboard() {
  const { notes, updateNoteStatus, users, deleteUser, darkMode, getRoleUsers, subjects, createSubject, renameSubject, removeSubject, loading } = useApp();
  const theme = makeTheme(darkMode);
  const layout = useResponsiveLayout();
  const [view, setView] = useState<'notes' | 'users' | 'filters'>('notes');
  const [filter, setFilter] = useState<Status | 'all'>('pending');
  const filtered = filter === 'all' ? notes : notes.filter(note => note.status === filter);
  const adminUsers = getRoleUsers('admin');
  const regularUsers = getRoleUsers('user');
  const stats = {
    pending: notes.filter(note => note.status === 'pending').length,
    approved: notes.filter(note => note.status === 'approved').length,
    rejected: notes.filter(note => note.status === 'rejected').length
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.softBg }]}>
      <SectionHeader
        title={view === 'notes' ? 'Admin Dashboard' : view === 'users' ? 'User Management' : 'Filter Options'}
        subtitle={view === 'notes' ? 'Review and approve notes' : view === 'users' ? 'Manage platform users' : 'Add, edit, and remove subject filters'}
        theme={theme}
      />
      <View style={[styles.segment, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]}>
        <SegmentButton label="Notes" active={view === 'notes'} onPress={() => setView('notes')} />
        <SegmentButton label="Users" active={view === 'users'} onPress={() => setView('users')} />
        <SegmentButton label="Filters" active={view === 'filters'} onPress={() => setView('filters')} />
      </View>
      {view === 'notes' ? (
        <>
          <View style={[styles.statsRow, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]}>
            <AdminStat label="Pending" value={stats.pending} color="#ffad14" theme={theme} />
            <AdminStat label="Approved" value={stats.approved} color="#18c08f" theme={theme} />
            <AdminStat label="Rejected" value={stats.rejected} color="#f8474f" theme={theme} />
          </View>
          <ChipRow items={['pending', 'approved', 'rejected', 'all']} active={filter} onChange={item => setFilter(item as Status | 'all')} compact />
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            contentContainerStyle={[styles.list, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={loading ? <LoadingInline theme={theme} label="Refreshing admin data..." /> : null}
            ListEmptyComponent={<EmptyState icon="document-text-outline" title="No notes found" />}
            renderItem={({ item }) => (
              <View style={[styles.adminCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.between}>
                  <Text style={[styles.adminTitle, { color: theme.text }]}>{item.title}</Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={[styles.cardSubtitle, { color: theme.subtle }]}>{item.subject} | {item.pages} pages | {item.author}</Text>
                {item.status === 'pending' ? (
                  <View style={styles.actions}>
                    <Pressable onPress={() => void updateNoteStatus(item.id, 'rejected')} style={styles.rejectAction}>
                      <Text style={styles.rejectText}>Reject</Text>
                    </Pressable>
                    <Pressable onPress={() => void updateNoteStatus(item.id, 'approved')} style={styles.approveAction}>
                      <Text style={styles.approveText}>Approve</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            )}
          />
        </>
      ) : view === 'users' ? (
        <ScrollView contentContainerStyle={[styles.list, { alignSelf: 'center', width: '100%', maxWidth: layout.contentWidth }]} showsVerticalScrollIndicator={false}>
          {loading ? <LoadingInline theme={theme} label="Refreshing admin data..." /> : null}
          <View style={styles.statsRow}>
            <AdminStat label="Users" value={regularUsers.length} color="#5b4cf5" theme={theme} />
            <AdminStat label="Admins" value={adminUsers.length} color="#b347ff" theme={theme} />
          </View>

          <Text style={[styles.sectionLabel, { color: theme.subtle }]}>ADMINISTRATORS</Text>
          {adminUsers.map(item => (
            <View key={item.id} style={[styles.userRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.userAvatar, { backgroundColor: '#8b5cf633' }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#8b5cf6" />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.adminTitle, { color: theme.text }]}>{fullName(item)}</Text>
                <Text style={[styles.cardSubtitle, { color: theme.subtle }]}>{item.email}</Text>
              </View>
              <Text style={[styles.userPill, { color: '#8b5cf6', backgroundColor: '#8b5cf622' }]}>Admin</Text>
            </View>
          ))}

          <Text style={[styles.sectionLabel, { color: theme.subtle }]}>REGULAR USERS</Text>
          {regularUsers.map(item => (
            <View key={item.id} style={[styles.userRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.userAvatar, { backgroundColor: '#5b4cf522' }]}>
                <Ionicons name="person-outline" size={18} color="#5b4cf5" />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.adminTitle, { color: theme.text }]}>{fullName(item)}</Text>
                <Text style={[styles.cardSubtitle, { color: theme.subtle }]}>{item.email}</Text>
              </View>
              <Pressable onPress={() => void deleteUser(item.id)}>
                <Ionicons name="trash-outline" size={21} color="#ef4444" />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : (
        <SubjectManager
          theme={theme}
          subjects={subjects}
          onCreate={createSubject}
          onRename={renameSubject}
          onDelete={removeSubject}
          maxWidth={layout.contentWidth}
        />
      )}
    </View>
  );
}

function SubjectManager({
  theme,
  subjects,
  onCreate,
  onRename,
  onDelete,
  maxWidth
}: {
  theme: Theme;
  subjects: string[];
  onCreate: (name: string) => Promise<AuthResult>;
  onRename: (currentName: string, nextName: string) => Promise<AuthResult>;
  onDelete: (name: string) => Promise<AuthResult>;
  maxWidth: number;
}) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const handleCreate = async () => {
    const result = await onCreate(draft);
    Alert.alert(result.ok ? 'Updated' : 'Unable to add', result.message);
    if (result.ok) setDraft('');
  };

  const handleRename = async () => {
    if (!editing) return;
    const result = await onRename(editing, editingValue);
    Alert.alert(result.ok ? 'Updated' : 'Unable to update', result.message);
    if (result.ok) {
      setEditing(null);
      setEditingValue('');
    }
  };

  const handleDelete = async (name: string) => {
    const result = await onDelete(name);
    Alert.alert(result.ok ? 'Removed' : 'Unable to remove', result.message);
  };

  return (
    <ScrollView contentContainerStyle={[styles.list, { alignSelf: 'center', width: '100%', maxWidth }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text }]}>Manage Subjects</Text>
        <Input label="New Filter Name" value={draft} onChangeText={setDraft} icon="pricetag-outline" theme={theme} />
        <Pressable onPress={() => void handleCreate()} style={[styles.primaryButton, styles.fullButton]}>
          <Ionicons name="add-outline" size={18} color="#ffffff" />
          <Text style={styles.primaryButtonText}>Add Filter Option</Text>
        </Pressable>
      </View>

      {subjects.map(subject => {
        const isEditing = editing === subject;
        return (
          <View key={subject} style={[styles.subjectRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {isEditing ? (
              <View style={styles.flex}>
                <Input label="Edit Filter Name" value={editingValue} onChangeText={setEditingValue} icon="create-outline" theme={theme} />
              </View>
            ) : (
              <Text style={[styles.adminTitle, { color: theme.text }]}>{subject}</Text>
            )}
            <View style={styles.subjectActions}>
              {isEditing ? (
                <Pressable onPress={() => void handleRename()} style={styles.iconAction}>
                  <Ionicons name="checkmark-circle-outline" size={22} color={theme.primary} />
                </Pressable>
              ) : (
                <Pressable onPress={() => { setEditing(subject); setEditingValue(subject); }} style={styles.iconAction}>
                  <Ionicons name="create-outline" size={22} color={theme.primary} />
                </Pressable>
              )}
              <Pressable onPress={() => void handleDelete(subject)} style={styles.iconAction}>
                <Ionicons name="trash-outline" size={22} color="#ef4444" />
              </Pressable>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const { user, darkMode } = useApp();
  const theme = makeTheme(darkMode);
  const role: Role = user?.role ?? 'guest';
  const items: Array<{ key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; show: boolean }> = [
    { key: 'home', label: 'Home', icon: 'home-outline', show: true },
    { key: 'upload', label: 'Upload', icon: 'add-circle-outline', show: role === 'user' || role === 'admin' },
    { key: 'admin', label: 'Admin', icon: 'shield-outline', show: role === 'admin' },
    { key: role === 'guest' ? 'guest' : 'profile', label: role === 'guest' ? 'Info' : 'Profile', icon: 'person-outline', show: true }
  ];

  return (
    <View style={[styles.nav, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {items.filter(item => item.show).map(item => {
        const active = tab === item.key;
        return (
          <Pressable key={item.key} onPress={() => onChange(item.key)} style={styles.navItem}>
            <Ionicons
              name={active ? toFilledIcon(item.icon) : item.icon}
              size={22}
              color={active ? theme.primary : theme.subtle}
            />
            <Text style={[styles.navText, { color: active ? theme.primary : theme.subtle }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Input({
  label,
  icon,
  theme,
  multiline,
  ...props
}: React.ComponentProps<typeof TextInput> & { label: string; icon: keyof typeof Ionicons.glyphMap; theme: Theme }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={[styles.inputWrap, multiline && styles.textAreaWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
        <Ionicons name={icon} size={18} color={theme.subtle} />
        <TextInput
          {...props}
          placeholderTextColor={theme.subtle}
          multiline={multiline}
          style={[styles.input, multiline && styles.textArea, { color: theme.text }]}
        />
      </View>
    </View>
  );
}

function ChipRow({ items, active, onChange, compact }: { items: string[]; active: string; onChange: (item: string) => void; compact?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipRow, compact && styles.chipRowCompact]}>
      {items.map(item => {
        const selected = active === item;
        return (
          <Pressable key={item} onPress={() => onChange(item)} style={[styles.chip, selected && styles.chipActive]}>
            <Text style={[styles.chipText, selected && styles.chipTextActive]}>{labelize(item)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function SectionHeader({ title, subtitle, theme }: { title: string; subtitle: string; theme: Theme }) {
  const layout = useResponsiveLayout();
  return (
    <View style={[styles.sectionHeader, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={{ width: '100%', alignSelf: 'center', maxWidth: layout.contentWidth }}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.sectionSub, { color: theme.subtle }]}>{subtitle}</Text>
      </View>
    </View>
  );
}

function EmptyState({ icon, title }: { icon: keyof typeof Ionicons.glyphMap; title: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={46} color="#98a2b3" />
      <Text style={styles.emptyText}>{title}</Text>
    </View>
  );
}

function LoadingInline({ theme, label }: { theme: Theme; label: string }) {
  return (
    <View style={styles.loadingInline}>
      <ActivityIndicator color={theme.primary} />
      <Text style={[styles.smallText, { color: theme.subtle }]}>{label}</Text>
    </View>
  );
}

function Stat({ icon, value, color }: { icon: keyof typeof Ionicons.glyphMap; value: number; color: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={13} color={color} />
      <Text style={[styles.statText, { color }]}>{value}</Text>
    </View>
  );
}

function Info({ label, value, icon, theme }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; theme: Theme }) {
  return (
    <View style={[styles.infoBox, { backgroundColor: theme.surfaceAlt }]}>
      <Ionicons name={icon} size={18} color={theme.primary} />
      <Text style={[styles.infoLabel, { color: theme.subtle }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function MiniStat({ label, value, theme }: { label: string; value: number; theme: Theme }) {
  return (
    <View style={[styles.miniStat, { backgroundColor: theme.surfaceAlt }]}>
      <Text style={[styles.miniValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.miniLabel, { color: theme.subtle }]}>{label}</Text>
    </View>
  );
}

function AdminStat({ label, value, color, theme }: { label: string; value: number; color: string; theme: Theme }) {
  return (
    <View style={[styles.adminStat, { borderColor: color, backgroundColor: theme.card }]}>
      <Text style={[styles.adminStatLabel, { color }]}>{label}</Text>
      <Text style={[styles.adminStatValue, { color }]}>{value}</Text>
    </View>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segmentButton, active && styles.segmentButtonActive]}>
      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
    </Pressable>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const color = status === 'approved' ? '#18c08f' : status === 'rejected' ? '#f8474f' : '#ffad14';
  return <Text style={[styles.statusBadge, { color, backgroundColor: `${color}1a` }]}>{labelize(status)}</Text>;
}

function TabSwitch({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tabSwitch, active && styles.tabSwitchActive]}>
      <Text style={[styles.tabSwitchText, active && styles.tabSwitchTextActive]}>{label}</Text>
    </Pressable>
  );
}

function SettingItem({ icon, label, value, theme }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string; theme: Theme }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingLeft}>
        <Ionicons name={icon} size={18} color={theme.text} />
        <Text style={[styles.settingText, { color: theme.text }]}>{label}</Text>
      </View>
      {value ? <Text style={[styles.settingValue, { color: theme.subtle }]}>{value}</Text> : null}
    </View>
  );
}

function FeatureRow({ allowed, text, textColor }: { allowed: boolean; text: string; textColor: string }) {
  return (
    <View style={styles.featureRow}>
      <Text style={[styles.featureIcon, { color: allowed ? '#16a34a' : '#ef4444' }]}>{allowed ? '✓' : '✕'}</Text>
      <Text style={[styles.featureText, { color: textColor }]}>{text}</Text>
    </View>
  );
}

function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  const isCompact = width < 420;
  const noteColumns = width >= 1080 ? 4 : width >= 760 ? 3 : width >= 480 ? 2 : 1;
  return {
    isCompact,
    noteColumns,
    contentWidth: Math.min(width - 24, 980),
    authWidth: Math.min(width - 24, 460)
  };
}

function makeTheme(darkMode: boolean) {
  return {
    primary: '#5b4cf5',
    bg: darkMode ? '#101828' : '#ffffff',
    softBg: darkMode ? '#1d2939' : '#f8f5ff',
    card: darkMode ? '#243041' : '#ffffff',
    inputBg: darkMode ? '#344054' : '#ffffff',
    surfaceAlt: darkMode ? '#2d3b50' : '#eef2ff',
    text: darkMode ? '#f8fafc' : '#101828',
    subtle: darkMode ? '#98a2b3' : '#667085',
    border: darkMode ? '#344054' : '#d0d5dd',
    badge: darkMode ? '#3b4760' : '#eef2ff',
    badgeText: darkMode ? '#d6bbfb' : '#4f46e5',
    avatarBg: darkMode ? '#8b5cf6' : '#a78bfa',
    header: darkMode ? '#8b1cf6' : '#8b1cf6',
    headerTextMuted: '#f3e8ff',
    dangerBg: darkMode ? '#3b1725' : '#fff1f2',
    infoBg: darkMode ? '#233049' : '#eef4ff',
    infoText: darkMode ? '#c7d7fe' : '#3555d1',
    statusBar: darkMode ? 'light-content' : 'dark-content'
  } as const;
}

function labelize(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function toFilledIcon(icon: keyof typeof Ionicons.glyphMap) {
  const map: Partial<Record<keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap>> = {
    'home-outline': 'home',
    'add-circle-outline': 'add-circle',
    'shield-outline': 'shield',
    'person-outline': 'person',
    'information-circle-outline': 'information-circle'
  };
  return map[icon] ?? icon;
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  flex: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  centerScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  centeredShell: { width: '100%', alignSelf: 'center' },
  authShell: { flex: 1, justifyContent: 'center' },
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingTop: 8, paddingBottom: 32 },
  logoLarge: { width: 110, height: 110, borderRadius: 28, backgroundColor: '#5b4cf5', alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.34, shadowRadius: 18, elevation: 8 },
  logo: { width: 76, height: 76, borderRadius: 22, backgroundColor: '#5b4cf5', alignItems: 'center', justifyContent: 'center', marginBottom: 18, shadowOpacity: 0.25, shadowRadius: 16, elevation: 6 },
  logoText: { color: '#ffffff', fontSize: 30, fontWeight: '900' },
  splashTitle: { fontSize: 36, fontWeight: '900', marginTop: 22 },
  title: { fontSize: 25, fontWeight: '900', textAlign: 'center' },
  muted: { fontSize: 15, textAlign: 'center', marginTop: 6 },
  roleHeader: { alignItems: 'center', marginTop: 40, marginBottom: 34 },
  stack: { gap: 14 },
  roleCard: { minHeight: 94, borderRadius: 20, padding: 18, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#eaecf0', flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#101828', shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 },
  primaryCard: { backgroundColor: '#8b1cf6', borderColor: '#8b1cf6' },
  roleIcon: { width: 54, height: 54, borderRadius: 16, backgroundColor: '#f2f4f7', alignItems: 'center', justifyContent: 'center' },
  roleIconPrimary: { backgroundColor: 'rgba(255,255,255,0.16)' },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#101828' },
  cardSubtitle: { fontSize: 13, color: '#667085', marginTop: 4 },
  whiteText: { color: '#ffffff' },
  primarySubtitle: { color: '#f3e8ff' },
  footerText: { marginTop: 34, textAlign: 'center', fontSize: 12, paddingHorizontal: 18 },
  pressed: { transform: [{ scale: 0.985 }], opacity: 0.95 },
  authBox: { borderRadius: 28, borderWidth: 1, padding: 22, width: '100%', alignSelf: 'center' },
  backBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center' },
  authTabs: { flexDirection: 'row', backgroundColor: '#eef2ff', borderRadius: 16, padding: 4, marginTop: 20, marginBottom: 8 },
  tabSwitch: { flex: 1, minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabSwitchActive: { backgroundColor: '#5b4cf5' },
  tabSwitchText: { color: '#5b4cf5', fontWeight: '800' },
  tabSwitchTextActive: { color: '#ffffff' },
  authFooter: { fontSize: 13, textAlign: 'center', marginTop: 14, lineHeight: 20 },
  nameRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  nameColumn: { gap: 0 },
  nameField: { flex: 1, minWidth: 0 },
  header: { paddingHorizontal: 20, paddingVertical: 16, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  headerTitle: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  headerSub: { marginTop: 2, fontSize: 12, fontWeight: '500' },
  content: { flex: 1 },
  sectionHeader: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '900' },
  sectionSub: { fontSize: 13, marginTop: 2 },
  searchWrap: { alignSelf: 'center', width: '100%', maxWidth: 980, marginTop: 14, marginBottom: 4, borderWidth: 1, borderRadius: 15, minHeight: 48, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14 },
  filterRow: { width: '100%', alignSelf: 'center', maxWidth: 980 },
  filterGrow: { width: '100%' },
  chipRow: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  chipRowCompact: { paddingVertical: 6 },
  chip: { borderRadius: 999, backgroundColor: '#eef2ff', paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: '#5b4cf5' },
  chipText: { color: '#4338ca', fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#ffffff' },
  grid: { padding: 12, paddingBottom: 24, width: '100%', alignSelf: 'center', maxWidth: 980 },
  gridRow: { gap: 12 },
  noteCard: { flex: 1, borderWidth: 1, borderRadius: 16, overflow: 'hidden', marginBottom: 12, minHeight: 214, marginHorizontal: 0 },
  noteThumb: { height: 104, alignItems: 'center', justifyContent: 'center' },
  noteBody: { padding: 12, flex: 1 },
  noteTitle: { fontSize: 15, fontWeight: '800', minHeight: 40 },
  noteAuthor: { fontSize: 12, marginTop: 8 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4, fontSize: 12, fontWeight: '700', marginTop: 9 },
  noteStats: { flexDirection: 'row', gap: 14, marginTop: 'auto' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  statText: { fontSize: 12, fontWeight: '700' },
  detailContent: { padding: 16, paddingBottom: 28, alignSelf: 'center', width: '100%', maxWidth: 980 },
  rowButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  rowButtonText: { fontWeight: '800', fontSize: 15 },
  detailHero: { height: 190, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  panel: { borderWidth: 1, borderRadius: 20, padding: 18, marginTop: 12 },
  panelTitle: { fontSize: 22, fontWeight: '900' },
  detailTitle: { fontSize: 24, fontWeight: '900', lineHeight: 31 },
  description: { fontSize: 15, lineHeight: 22, marginTop: 14 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  infoBox: { width: '48%', borderRadius: 14, padding: 12 },
  infoLabel: { fontSize: 12, marginTop: 7 },
  infoValue: { fontSize: 16, fontWeight: '900', marginTop: 2 },
  notice: { borderRadius: 13, padding: 12, overflow: 'hidden', marginTop: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  primaryButton: { minHeight: 50, borderRadius: 15, backgroundColor: '#5b4cf5', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  fullButton: { width: '100%', marginTop: 12 },
  primaryButtonText: { color: '#ffffff', fontWeight: '900', fontSize: 15 },
  secondaryButton: { minHeight: 50, borderRadius: 15, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16, flex: 1, marginTop: 12 },
  secondaryButtonText: { color: '#5b4cf5', fontWeight: '900', fontSize: 15 },
  disabledButton: { opacity: 0.45 },
  form: { padding: 16, paddingBottom: 26 },
  formContent: { flexGrow: 1 },
  uploadBox: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 20, minHeight: 150, alignItems: 'center', justifyContent: 'center', marginBottom: 16, padding: 16 },
  uploadText: { marginTop: 9, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  smallText: { fontSize: 12, marginTop: 4 },
  inputGroup: { marginTop: 14, width: '100%' },
  label: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  inputWrap: { borderWidth: 1, borderRadius: 15, minHeight: 52, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 8 },
  textAreaWrap: { alignItems: 'flex-start', paddingTop: 13, minHeight: 104 },
  input: { flex: 1, fontSize: 15 },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  bottomBar: { borderTopWidth: 1, padding: 14 },
  profileContent: { paddingBottom: 28, paddingHorizontal: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  avatarText: { color: '#ffffff', fontSize: 38, fontWeight: '900' },
  roleBadge: { alignSelf: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, fontSize: 12, fontWeight: '800', marginTop: 10 },
  sectionLabel: { fontSize: 13, fontWeight: '800', marginTop: 24, marginBottom: 10 },
  statsRow: { flexDirection: 'row', gap: 10, paddingVertical: 10 },
  miniStat: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center' },
  miniValue: { fontSize: 22, fontWeight: '900' },
  miniLabel: { fontSize: 11, fontWeight: '800', marginTop: 4 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, gap: 12 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  settingText: { fontWeight: '800', fontSize: 16 },
  settingValue: { fontSize: 13, fontWeight: '700' },
  dangerButton: { minHeight: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 12, flexDirection: 'row', gap: 8 },
  dangerText: { color: '#ef4444', fontWeight: '900' },
  centerCopy: { textAlign: 'center', lineHeight: 22 },
  guestTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  guestInfoIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  featureIcon: { fontSize: 16, fontWeight: '900', width: 16, textAlign: 'center' },
  featureText: { fontSize: 15 },
  guestPrompt: { marginTop: 16 },
  guestPromptCopy: { textAlign: 'left', marginVertical: 12 },
  guestExit: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 22, flexDirection: 'row', gap: 8 },
  segment: { flexDirection: 'row', gap: 10, padding: 14 },
  segmentButton: { flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: '#344054', alignItems: 'center', justifyContent: 'center' },
  segmentButtonActive: { backgroundColor: '#5b4cf5' },
  segmentText: { color: '#e4e7ec', fontWeight: '900' },
  segmentTextActive: { color: '#ffffff' },
  adminStat: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 12 },
  adminStatValue: { fontSize: 28, fontWeight: '900', marginTop: 6 },
  adminStatLabel: { fontSize: 12, fontWeight: '800' },
  list: { padding: 14, paddingBottom: 22, width: '100%' },
  adminCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  adminTitle: { fontSize: 15, fontWeight: '900', flex: 1 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', fontSize: 11, fontWeight: '900' },
  rejectAction: { flex: 1, backgroundColor: '#fee2e2', minHeight: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  approveAction: { flex: 1, backgroundColor: '#5b4cf5', minHeight: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rejectText: { color: '#dc2626', fontWeight: '900' },
  approveText: { color: '#ffffff', fontWeight: '900' },
  userRow: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  userAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  userPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, fontSize: 11, fontWeight: '900' },
  nav: { borderTopWidth: 1, flexDirection: 'row', minHeight: 72, paddingTop: 8, paddingBottom: 10 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navText: { fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText: { color: '#98a2b3', marginTop: 10, fontWeight: '800' },
  loadingInline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  subjectRow: { borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 12, gap: 12 },
  subjectActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  iconAction: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }
});
