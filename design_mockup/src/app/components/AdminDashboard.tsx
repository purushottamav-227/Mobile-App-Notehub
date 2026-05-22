import { FileText, Clock, User, CheckCircle, XCircle, AlertCircle, Users } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';
import { UserManagement } from './UserManagement';

type AdminTab = 'notes' | 'users';

export function AdminDashboard() {
  const { notes, updateNoteStatus, darkMode } = useApp();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [activeTab, setActiveTab] = useState<AdminTab>('notes');

  const handleApprove = (id: string) => {
    updateNoteStatus(id, 'approved');
    toast.success('Note approved successfully!');
  };

  const handleReject = (id: string) => {
    updateNoteStatus(id, 'rejected');
    toast.error('Note rejected');
  };

  const filteredNotes = filter === 'all'
    ? notes
    : notes.filter(note => note.status === filter);

  const stats = {
    pending: notes.filter(n => n.status === 'pending').length,
    approved: notes.filter(n => n.status === 'approved').length,
    rejected: notes.filter(n => n.status === 'rejected').length
  };

  if (activeTab === 'users') {
    return <UserManagement />;
  }

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Admin Dashboard</h1>
        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-1`}>Review and approve notes</p>
      </div>

      {/* Tabs */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-3 flex gap-2`}>
        <button
          onClick={() => setActiveTab('notes')}
          className={`flex-1 py-2 px-4 rounded-xl font-medium transition-colors ${
            activeTab === 'notes'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          <FileText className="w-4 h-4 inline-block mr-2" />
          Notes
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-2 px-4 rounded-xl font-medium transition-colors ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          <Users className="w-4 h-4 inline-block mr-2" />
          Users
        </button>
      </div>

      {/* Stats */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4`}>
        <div className="grid grid-cols-3 gap-3">
          <div className={`${darkMode ? 'bg-amber-900/20 border-amber-700' : 'bg-amber-50 border-amber-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <AlertCircle className={`w-4 h-4 ${darkMode ? 'text-amber-400' : 'text-amber-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-amber-300' : 'text-amber-900'}`}>Pending</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-amber-300' : 'text-amber-900'}`}>{stats.pending}</p>
          </div>
          <div className={`${darkMode ? 'bg-green-900/20 border-green-700' : 'bg-green-50 border-green-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className={`w-4 h-4 ${darkMode ? 'text-green-400' : 'text-green-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-green-300' : 'text-green-900'}`}>Approved</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-green-300' : 'text-green-900'}`}>{stats.approved}</p>
          </div>
          <div className={`${darkMode ? 'bg-red-900/20 border-red-700' : 'bg-red-50 border-red-200'} border rounded-xl p-3`}>
            <div className="flex items-center gap-2 mb-1">
              <XCircle className={`w-4 h-4 ${darkMode ? 'text-red-400' : 'text-red-600'}`} />
              <span className={`text-xs font-medium ${darkMode ? 'text-red-300' : 'text-red-900'}`}>Rejected</span>
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-red-300' : 'text-red-900'}`}>{stats.rejected}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className={`flex gap-2 px-4 py-3 overflow-x-auto ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b scrollbar-hide`}>
        <button
          onClick={() => setFilter('pending')}
          className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap ${
            filter === 'pending'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          Pending ({stats.pending})
        </button>
        <button
          onClick={() => setFilter('approved')}
          className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap ${
            filter === 'approved'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          Approved ({stats.approved})
        </button>
        <button
          onClick={() => setFilter('rejected')}
          className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap ${
            filter === 'rejected'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          Rejected ({stats.rejected})
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap ${
            filter === 'all'
              ? 'bg-indigo-600 text-white'
              : darkMode
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          All
        </button>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
        <div className="space-y-3">
          {filteredNotes.map((note) => (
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

                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center">
                    <User className="w-3 h-3 text-white" />
                  </div>
                  <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{note.author}</span>
                </div>

                <div className={`flex items-center gap-1 ${darkMode ? 'text-gray-500' : 'text-gray-500'} text-xs mb-4`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>Uploaded on {note.uploadDate}</span>
                </div>

                {/* Action Buttons */}
                {note.status === 'pending' && (
                  <div className="flex gap-2 pt-3 border-t border-gray-700">
                    <button
                      onClick={() => handleReject(note.id)}
                      className={`flex-1 py-2.5 px-4 ${darkMode ? 'bg-red-900/20 text-red-400 hover:bg-red-900/30' : 'bg-red-50 text-red-700 hover:bg-red-100'} rounded-xl font-medium transition-colors`}
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(note.id)}
                      className="flex-1 py-2.5 px-4 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {filteredNotes.length === 0 && (
            <div className="text-center py-12">
              <FileText className={`w-12 h-12 ${darkMode ? 'text-gray-700' : 'text-gray-300'} mx-auto mb-3`} />
              <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>No notes found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
