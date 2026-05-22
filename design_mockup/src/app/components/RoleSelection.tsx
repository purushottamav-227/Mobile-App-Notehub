import { User, Shield, UserCircle } from 'lucide-react';
import { motion } from 'motion/react';

type Role = 'guest' | 'user' | 'admin';

export function RoleSelection({ onSelectRole }: { onSelectRole: (role: Role) => void }) {
  return (
    <div className="h-full w-full bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex flex-col items-center justify-center px-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12"
      >
        <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg">
          <span className="text-3xl font-bold text-white">NH</span>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to NoteHub</h1>
        <p className="text-gray-600">Choose how you want to continue</p>
      </motion.div>

      {/* Role Cards */}
      <div className="w-full max-w-sm space-y-4">
        {/* Guest */}
        <motion.button
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          onClick={() => onSelectRole('guest')}
          className="w-full p-6 bg-white rounded-2xl shadow-lg border-2 border-gray-200 hover:border-indigo-400 active:scale-98 transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
              <UserCircle className="w-8 h-8 text-gray-600 group-hover:text-indigo-600 transition-colors" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="text-xl font-bold text-gray-900 mb-1">Continue as Guest</h3>
              <p className="text-sm text-gray-600">Browse notes without signing in</p>
            </div>
          </div>
        </motion.button>

        {/* User */}
        <motion.button
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          onClick={() => onSelectRole('user')}
          className="w-full p-6 bg-white rounded-2xl shadow-lg border-2 border-gray-200 hover:border-indigo-400 active:scale-98 transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
              <User className="w-8 h-8 text-indigo-600 transition-colors" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="text-xl font-bold text-gray-900 mb-1">User Login</h3>
              <p className="text-sm text-gray-600">Upload and share your notes</p>
            </div>
          </div>
        </motion.button>

        {/* Admin */}
        <motion.button
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          onClick={() => onSelectRole('admin')}
          className="w-full p-6 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-lg border-2 border-transparent hover:shadow-xl active:scale-98 transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center group-hover:bg-white/30 transition-colors">
              <Shield className="w-8 h-8 text-white transition-colors" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="text-xl font-bold text-white mb-1">Admin Login</h3>
              <p className="text-sm text-indigo-100">Manage and approve notes</p>
            </div>
          </div>
        </motion.button>
      </div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-center text-gray-500 text-sm mt-12"
      >
        By continuing, you agree to our Terms & Privacy Policy
      </motion.p>
    </div>
  );
}
