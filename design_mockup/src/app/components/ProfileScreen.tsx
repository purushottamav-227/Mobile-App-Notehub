import { User, FileText, Heart, Download, Settings, LogOut, Shield, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../../lib/api';
import { AccountSettings } from './AccountSettings';
import { MyUploads } from './MyUploads';
import { ProfilePictureUpload } from './ProfilePictureUpload';

export function ProfileScreen({ onLogout }: { onLogout: () => void }) {
  const { user, darkMode, toggleDarkMode, userActivity, updateUser } = useApp();
  const [showSettings, setShowSettings] = useState(false);
  const [showMyUploads, setShowMyUploads] = useState(false);

  const handleProfilePictureUpload = async (file: File) => {
    if (!user) {
      throw new Error('Please sign in to update your profile picture.');
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('Authentication token is missing.');
    }

    const updatedProfile = await apiClient.uploadProfilePicture(user.id, file, token);
    updateUser(user.id, { profilePicture: updatedProfile.profilePictureUrl });
  };

  if (showSettings) {
    return <AccountSettings onBack={() => setShowSettings(false)} />;
  }

  if (showMyUploads) {
    return <MyUploads onBack={() => setShowMyUploads(false)} />;
  }

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Profile</h1>
        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-1`}>Manage your account</p>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {/* Profile Info */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} px-6 py-8 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex flex-col items-center">
            <ProfilePictureUpload
              onUpload={handleProfilePictureUpload}
              currentImage={user?.profilePicture}
              userName={user?.name || 'User'}
              darkMode={darkMode}
            />
            <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{user?.name}</h2>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{user?.email}</p>
            {user?.role === 'admin' && (
              <div className={`flex items-center gap-1 mt-2 px-3 py-1 ${darkMode ? 'bg-indigo-900/30 text-indigo-300' : 'bg-indigo-100 text-indigo-700'} rounded-full`}>
                <Shield className="w-3.5 h-3.5" />
                <span className="text-sm font-medium">Admin</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} px-6 py-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-sm font-semibold ${darkMode ? 'text-gray-500' : 'text-gray-500'} uppercase tracking-wide mb-4`}>
            Your Activity
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className={`text-center p-4 ${darkMode ? 'bg-indigo-900/20' : 'bg-indigo-50'} rounded-xl`}>
              <FileText className={`w-6 h-6 ${darkMode ? 'text-indigo-400' : 'text-indigo-600'} mx-auto mb-2`} />
              <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{userActivity.uploads}</p>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Uploaded</p>
            </div>
            <div className={`text-center p-4 ${darkMode ? 'bg-pink-900/20' : 'bg-pink-50'} rounded-xl`}>
              <Heart className={`w-6 h-6 ${darkMode ? 'text-pink-400' : 'text-pink-600'} mx-auto mb-2`} />
              <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{userActivity.likes}</p>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Liked</p>
            </div>
            <div className={`text-center p-4 ${darkMode ? 'bg-blue-900/20' : 'bg-blue-50'} rounded-xl`}>
              <Download className={`w-6 h-6 ${darkMode ? 'text-blue-400' : 'text-blue-600'} mx-auto mb-2`} />
              <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{userActivity.downloads}</p>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Downloads</p>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} px-4 py-6`}>
          <h3 className={`text-sm font-semibold ${darkMode ? 'text-gray-500' : 'text-gray-500'} uppercase tracking-wide mb-3 px-2`}>
            Settings
          </h3>
          <div className="space-y-1">
            <button
              onClick={() => setShowSettings(true)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}
            >
              <Settings className={`w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`} />
              <span className={`${darkMode ? 'text-white' : 'text-gray-900'} font-medium`}>Account Settings</span>
            </button>
            <button
              onClick={toggleDarkMode}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}
            >
              <div className="flex items-center gap-3">
                {darkMode ? (
                  <Sun className="w-5 h-5 text-gray-400" />
                ) : (
                  <Moon className="w-5 h-5 text-gray-600" />
                )}
                <span className={`${darkMode ? 'text-white' : 'text-gray-900'} font-medium`}>
                  {darkMode ? 'Light Mode' : 'Dark Mode'}
                </span>
              </div>
              <div className={`w-12 h-6 rounded-full ${darkMode ? 'bg-indigo-600' : 'bg-gray-300'} relative transition-colors`}>
                <div className={`absolute top-0.5 ${darkMode ? 'right-0.5' : 'left-0.5'} w-5 h-5 bg-white rounded-full transition-all`}></div>
              </div>
            </button>
            <button
              onClick={() => setShowMyUploads(true)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}
            >
              <FileText className={`w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`} />
              <span className={`${darkMode ? 'text-white' : 'text-gray-900'} font-medium`}>My Uploads</span>
            </button>
            <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}>
              <Heart className={`w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`} />
              <span className={`${darkMode ? 'text-white' : 'text-gray-900'} font-medium`}>Saved Notes</span>
            </button>
          </div>
        </div>

        {/* Logout */}
        <div className="px-4 py-4">
          <button
            onClick={onLogout}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl ${darkMode ? 'bg-red-900/20 text-red-400 hover:bg-red-900/30' : 'bg-red-50 text-red-700 hover:bg-red-100'} font-medium transition-colors`}
          >
            <LogOut className="w-5 h-5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
