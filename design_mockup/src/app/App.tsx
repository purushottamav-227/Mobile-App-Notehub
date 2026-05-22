import { useState } from 'react';
import { Toaster } from 'sonner';
import { NoteFeed } from './components/NoteFeed';
import { NoteUpload } from './components/NoteUpload';
import { AdminDashboard } from './components/AdminDashboard';
import { NoteDetail } from './components/NoteDetail';
import { BottomNav } from './components/BottomNav';
import { ProfileScreen } from './components/ProfileScreen';
import { GuestView } from './components/GuestView';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { SplashScreen } from './components/SplashScreen';
import { RoleSelection } from './components/RoleSelection';
import { AppProvider, useApp, Note } from './context/AppContext';

type Tab = 'home' | 'upload' | 'profile' | 'admin' | 'guest';
type AuthView = 'login' | 'register';
type UserRole = 'guest' | 'user' | 'admin' | null;

function AppContent() {
  const { user, setUser, darkMode } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [authView, setAuthView] = useState<AuthView>('login');
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  const handleRoleSelection = (role: UserRole) => {
    setUserRole(role);
    if (role === 'guest') {
      setUser({
        id: 'guest',
        name: 'Guest User',
        email: 'guest@notehub.com',
        role: 'guest'
      });
    }
  };

  const handleLoginSuccess = () => {
    // User is already set by the login function in context
  };

  const handleRegisterSuccess = () => {
    // User is already set by the register function in context
  };

  const handleLogout = () => {
    setUser(null);
    setUserRole(null);
    setAuthView('login');
    setActiveTab('home');
    setSelectedNote(null);
    setShowSplash(true);
  };

  const handleBackToRoleSelection = () => {
    setUser(null);
    setUserRole(null);
    setAuthView('login');
  };

  if (showSplash) {
    return (
      <div className={`h-screen w-full max-w-md mx-auto ${darkMode ? 'bg-gray-900' : 'bg-white'} flex flex-col overflow-hidden shadow-2xl`}>
        <SplashScreen onComplete={() => setShowSplash(false)} />
      </div>
    );
  }

  if (!userRole) {
    return (
      <div className={`h-screen w-full max-w-md mx-auto ${darkMode ? 'bg-gray-900' : 'bg-white'} flex flex-col overflow-hidden shadow-2xl`}>
        <RoleSelection onSelectRole={handleRoleSelection} />
      </div>
    );
  }

  // Show login for user and admin roles
  if (!user && userRole !== 'guest') {
    return (
      <div className={`h-screen w-full max-w-md mx-auto ${darkMode ? 'bg-gray-900' : 'bg-white'} flex flex-col overflow-hidden shadow-2xl`}>
        {/* Admin can only login, no signup */}
        {userRole === 'admin' ? (
          <Login
            onLoginSuccess={handleLoginSuccess}
            onSwitchToRegister={() => {}} // No register for admin
            onBack={handleBackToRoleSelection}
            isAdmin={true}
          />
        ) : (
          // User can login or register
          <>
            {authView === 'login' ? (
              <Login
                onLoginSuccess={handleLoginSuccess}
                onSwitchToRegister={() => setAuthView('register')}
                onBack={handleBackToRoleSelection}
                isAdmin={false}
              />
            ) : (
              <Register
                onRegisterSuccess={handleRegisterSuccess}
                onSwitchToLogin={() => setAuthView('login')}
                onBack={handleBackToRoleSelection}
              />
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className={`h-screen w-full max-w-md mx-auto ${darkMode ? 'bg-gray-900' : 'bg-white'} flex flex-col overflow-hidden shadow-2xl`}>
      {/* App Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-white">
        <h1 className="text-2xl font-bold tracking-tight">NoteHub</h1>
        <p className="text-sm text-indigo-100">Share & Discover Study Materials</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {selectedNote ? (
          <NoteDetail note={selectedNote} onBack={() => setSelectedNote(null)} />
        ) : (
          <>
            {activeTab === 'home' && (
              <NoteFeed onNoteClick={(note) => setSelectedNote(note)} />
            )}
            {activeTab === 'upload' && user?.role !== 'guest' && (
              <NoteUpload onBack={() => setActiveTab('home')} />
            )}
            {activeTab === 'admin' && user?.role === 'admin' && <AdminDashboard />}
            {activeTab === 'profile' && user?.role !== 'guest' && (
              <ProfileScreen onLogout={handleLogout} />
            )}
            {activeTab === 'guest' && user?.role === 'guest' && (
              <GuestView onLogout={handleLogout} />
            )}
          </>
        )}
      </div>

      {/* Bottom Navigation */}
      {!selectedNote && (
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isAdmin={user?.role === 'admin'}
        />
      )}

      {/* Toast Notifications */}
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
