import { ArrowLeft, FileText, Clock, User, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function MyUploads({ onBack }: { onBack: () => void }) {
  const { getUserUploads, darkMode } = useApp();
  const myNotes = getUserUploads();

  const pendingNotes = myNotes.filter(n => n.status === 'pending');
  const approvedNotes = myNotes.filter(n => n.status === 'approved');
  const rejectedNotes = myNotes.filter(n => n.status === 'rejected');

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className={`p-2 -ml-2 rounded-full ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition-colors`}
          >
            <ArrowLeft className={`w-5 h-5 ${darkMode ? 'text-gray-200' : 'text-gray-700'}`} />
          </button>
          <div>
            <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>My Uploads</h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Your uploaded notes</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4`}>
        <div className="grid grid-cols-3 gap-3">
          <div className={`${darkMode ? 'bg-amber-900/20 border-amber-700' : 'bg-amber-50 border-amber-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <AlertCircle className={`w-4 h-4 ${darkMode ? 'text-amber-400' : 'text-amber-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-amber-300' : 'text-amber-900'}`}>Pending</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-amber-300' : 'text-amber-900'}`}>{pendingNotes.length}</p>
          </div>
          <div className={`${darkMode ? 'bg-green-900/20 border-green-700' : 'bg-green-50 border-green-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className={`w-4 h-4 ${darkMode ? 'text-green-400' : 'text-green-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-green-300' : 'text-green-900'}`}>Approved</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-green-300' : 'text-green-900'}`}>{approvedNotes.length}</p>
          </div>
          <div className={`${darkMode ? 'bg-red-900/20 border-red-700' : 'bg-red-50 border-red-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <XCircle className={`w-4 h-4 ${darkMode ? 'text-red-400' : 'text-red-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-red-300' : 'text-red-900'}`}>Rejected</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-red-300' : 'text-red-900'}`}>{rejectedNotes.length}</p>
          </div>
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
        {myNotes.length === 0 ? (
          <div className="text-center py-12">
            <FileText className={`w-12 h-12 ${darkMode ? 'text-gray-700' : 'text-gray-300'} mx-auto mb-3`} />
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>No uploads yet</p>
            <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'} mt-1`}>Start sharing your notes!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myNotes.map((note) => (
              <div
                key={note.id}
                className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-2xl shadow-sm border overflow-hidden`}
              >
                <div className="p-4">
                  {/* Status Badge */}
                  <div className="flex items-start justify-between mb-3">
                    <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} flex-1 pr-2`}>
                      {note.title}
                    </h3>
                    {note.status === 'pending' && (
                      <span className={`px-2 py-1 ${darkMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-100 text-amber-800'} text-xs font-medium rounded-full`}>
                        Pending
                      </span>
                    )}
                    {note.status === 'approved' && (
                      <span className={`px-2 py-1 ${darkMode ? 'bg-green-900/30 text-green-300' : 'bg-green-100 text-green-800'} text-xs font-medium rounded-full`}>
                        Approved
                      </span>
                    )}
                    {note.status === 'rejected' && (
                      <span className={`px-2 py-1 ${darkMode ? 'bg-red-900/30 text-red-300' : 'bg-red-100 text-red-800'} text-xs font-medium rounded-full`}>
                        Rejected
                      </span>
                    )}
                  </div>

                  <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-3`}>
                    <span className={`px-2 py-0.5 ${darkMode ? 'bg-gray-700' : 'bg-gray-100'} rounded-full text-xs`}>
                      {note.subject}
                    </span>
                    <span className="text-xs">{note.pages} pages</span>
                  </div>

                  <div className={`flex items-center gap-1 ${darkMode ? 'text-gray-500' : 'text-gray-500'} text-xs`}>
                    <Clock className="w-3.5 h-3.5" />
                    <span>Uploaded on {note.uploadDate}</span>
                  </div>

                  {note.status === 'approved' && (
                    <div className={`flex items-center gap-4 mt-3 pt-3 ${darkMode ? 'border-gray-700' : 'border-gray-100'} border-t text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      <span>❤️ {note.likes} likes</span>
                      <span>⬇️ {note.downloads} downloads</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
