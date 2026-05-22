import { Home, PlusCircle, User, Shield, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

type Tab = 'home' | 'upload' | 'profile' | 'admin' | 'guest';

export function BottomNav({
  activeTab,
  onTabChange,
  isAdmin = false
}: {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  isAdmin?: boolean;
}) {
  const { user, darkMode } = useApp();
  const isGuest = user?.role === 'guest';

  return (
    <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-t px-4 py-2 safe-area-inset-bottom`}>
      <div className="flex items-center justify-around max-w-md mx-auto">
        <button
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
            activeTab === 'home'
              ? 'text-indigo-600'
              : darkMode ? 'text-gray-400' : 'text-gray-500'
          }`}
        >
          <Home className={`w-6 h-6 ${activeTab === 'home' ? 'fill-indigo-600' : ''}`} />
          <span className="text-xs font-medium">Home</span>
        </button>

        {!isGuest && (
          <button
            onClick={() => onTabChange('upload')}
            className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
              activeTab === 'upload'
                ? 'text-indigo-600'
                : darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}
          >
            <PlusCircle className={`w-6 h-6 ${activeTab === 'upload' ? 'fill-indigo-600' : ''}`} />
            <span className="text-xs font-medium">Upload</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => onTabChange('admin')}
            className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
              activeTab === 'admin'
                ? 'text-indigo-600'
                : darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}
          >
            <Shield className={`w-6 h-6 ${activeTab === 'admin' ? 'fill-indigo-600' : ''}`} />
            <span className="text-xs font-medium">Admin</span>
          </button>
        )}

        {isGuest ? (
          <button
            onClick={() => onTabChange('guest')}
            className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
              activeTab === 'guest'
                ? 'text-indigo-600'
                : darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}
          >
            <Info className={`w-6 h-6 ${activeTab === 'guest' ? 'fill-indigo-600' : ''}`} />
            <span className="text-xs font-medium">Info</span>
          </button>
        ) : (
          <button
            onClick={() => onTabChange('profile')}
            className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
              activeTab === 'profile'
                ? 'text-indigo-600'
                : darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}
          >
            <User className={`w-6 h-6 ${activeTab === 'profile' ? 'fill-indigo-600' : ''}`} />
            <span className="text-xs font-medium">Profile</span>
          </button>
        )}
      </div>
    </div>
  );
}
