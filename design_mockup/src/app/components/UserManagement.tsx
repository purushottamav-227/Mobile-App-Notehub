import { User, Trash2, Shield, UserCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';

export function UserManagement() {
  const { users, deleteUser, darkMode } = useApp();

  const handleDeleteUser = (userId: string, userName: string) => {
    if (confirm(`Are you sure you want to delete ${userName}?`)) {
      deleteUser(userId);
      toast.success(`User ${userName} deleted successfully`);
    }
  };

  const regularUsers = users.filter(u => u.role === 'user');
  const adminUsers = users.filter(u => u.role === 'admin');

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>User Management</h1>
        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-1`}>Manage platform users</p>
      </div>

      {/* Stats */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4`}>
        <div className="grid grid-cols-2 gap-3">
          <div className={`${darkMode ? 'bg-indigo-900/20 border-indigo-700' : 'bg-indigo-50 border-indigo-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <UserCircle className={`w-4 h-4 ${darkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-indigo-300' : 'text-indigo-900'}`}>Users</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-indigo-300' : 'text-indigo-900'}`}>{regularUsers.length}</p>
          </div>
          <div className={`${darkMode ? 'bg-purple-900/20 border-purple-700' : 'bg-purple-50 border-purple-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <Shield className={`w-4 h-4 ${darkMode ? 'text-purple-400' : 'text-purple-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-purple-300' : 'text-purple-900'}`}>Admins</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-purple-300' : 'text-purple-900'}`}>{adminUsers.length}</p>
          </div>
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
        {/* Admins */}
        <div>
          <h3 className={`text-sm font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-500'} uppercase tracking-wide mb-3 px-2`}>
            Administrators
          </h3>
          <div className="space-y-2">
            {adminUsers.map((user) => (
              <div
                key={user.id}
                className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-4`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center flex-shrink-0">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{user.name}</h4>
                      <span className={`px-2 py-0.5 ${darkMode ? 'bg-purple-900/30 text-purple-300' : 'bg-purple-100 text-purple-700'} rounded-full text-xs font-medium`}>
                        Admin
                      </span>
                    </div>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate`}>{user.email}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Regular Users */}
        <div>
          <h3 className={`text-sm font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-500'} uppercase tracking-wide mb-3 px-2`}>
            Regular Users
          </h3>
          <div className="space-y-2">
            {regularUsers.map((user) => (
              <div
                key={user.id}
                className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-4`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center flex-shrink-0">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{user.name}</h4>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate`}>{user.email}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteUser(user.id, user.name)}
                    className={`p-2 ${darkMode ? 'hover:bg-red-900/20 text-red-400' : 'hover:bg-red-50 text-red-600'} rounded-lg transition-colors flex-shrink-0`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
