import { LogOut, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function GuestView({ onLogout }: { onLogout: () => void }) {
  const { darkMode } = useApp();

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Guest Mode</h1>
        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-1`}>Browse notes without an account</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide flex flex-col items-center justify-center">
        {/* Info Section */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-2xl p-6 w-full max-w-sm mb-6`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-12 h-12 rounded-full ${darkMode ? 'bg-blue-900/30' : 'bg-blue-100'} flex items-center justify-center`}>
              <Info className={`w-6 h-6 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
            </div>
            <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Guest Limitations</h3>
          </div>

          <ul className={`space-y-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
            <li className="flex items-start gap-2">
              <span className="text-red-500 mt-0.5">✗</span>
              <span>Cannot upload notes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500 mt-0.5">✗</span>
              <span>Cannot download notes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500 mt-0.5">✗</span>
              <span>Cannot like or save notes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✓</span>
              <span>Can browse all approved notes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✓</span>
              <span>Can search and filter notes</span>
            </li>
          </ul>
        </div>

        {/* Upgrade Suggestion */}
        <div className={`${darkMode ? 'bg-indigo-900/20 border-indigo-700' : 'bg-indigo-50 border-indigo-200'} border rounded-2xl p-6 w-full max-w-sm mb-6`}>
          <h3 className={`font-semibold ${darkMode ? 'text-indigo-300' : 'text-indigo-900'} mb-2`}>Want to do more?</h3>
          <p className={`text-sm ${darkMode ? 'text-indigo-400' : 'text-indigo-700'} mb-4`}>
            Create an account to upload, download, and interact with notes from the community.
          </p>
          <button
            onClick={onLogout}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
          >
            Create Account
          </button>
        </div>

        {/* Logout Button */}
        <button
          onClick={onLogout}
          className={`w-full max-w-sm flex items-center justify-center gap-2 px-4 py-3 rounded-xl ${darkMode ? 'bg-red-900/20 text-red-400 hover:bg-red-900/30' : 'bg-red-50 text-red-700 hover:bg-red-100'} font-medium transition-colors`}
        >
          <LogOut className="w-5 h-5" />
          <span>Exit Guest Mode</span>
        </button>
      </div>
    </div>
  );
}
