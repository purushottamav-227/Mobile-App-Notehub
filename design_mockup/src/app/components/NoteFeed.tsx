import { FileText, Clock, User, Heart, Download, Search, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useApp, Note } from '../context/AppContext';

type SortBy = 'recent' | 'likes' | 'downloads';

export function NoteFeed({ onNoteClick }: { onNoteClick: (note: Note) => void }) {
  const { notes, darkMode } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [sortBy, setSortBy] = useState<SortBy>('recent');
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const subjects = ['All', 'Computer Science', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 'History', 'Literature', 'Economics'];

  const approvedNotes = notes.filter(note => note.status === 'approved');

  let filteredNotes = approvedNotes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === 'All' || note.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  // Sort notes
  filteredNotes = [...filteredNotes].sort((a, b) => {
    if (sortBy === 'likes') return b.likes - a.likes;
    if (sortBy === 'downloads') return b.downloads - a.downloads;
    return new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime();
  });

  return (
    <div className={`flex flex-col h-full ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-4 sticky top-0 z-10`}>
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Discover Notes</h1>
        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-1`}>Find and share study materials</p>

        {/* Search Bar */}
        <div className="relative mt-3">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className={`w-5 h-5 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, subjects, or authors..."
            className={`w-full pl-10 pr-4 py-2.5 ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-300 text-gray-900'} border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-sm`}
          />
        </div>
      </div>

      {/* Filters */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-4 py-3 flex gap-2`}>
        {/* Subject Dropdown */}
        <div className="relative flex-1">
          <button
            onClick={() => {
              setShowSubjectDropdown(!showSubjectDropdown);
              setShowSortDropdown(false);
            }}
            className={`w-full px-4 py-2 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'} border rounded-xl text-sm font-medium flex items-center justify-between`}
          >
            <span>{selectedSubject}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          {showSubjectDropdown && (
            <div className={`absolute top-full mt-1 left-0 right-0 ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'} border rounded-xl shadow-lg max-h-60 overflow-y-auto z-20`}>
              {subjects.map((subject) => (
                <button
                  key={subject}
                  onClick={() => {
                    setSelectedSubject(subject);
                    setShowSubjectDropdown(false);
                  }}
                  className={`w-full px-4 py-2.5 text-left text-sm ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-50'} ${selectedSubject === subject ? (darkMode ? 'bg-gray-600 text-indigo-400' : 'bg-indigo-50 text-indigo-600') : (darkMode ? 'text-gray-200' : 'text-gray-900')}`}
                >
                  {subject}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sort Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowSortDropdown(!showSortDropdown);
              setShowSubjectDropdown(false);
            }}
            className={`px-4 py-2 ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-300'} border rounded-xl flex items-center gap-2`}
          >
            <SlidersHorizontal className={`w-4 h-4 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`} />
          </button>
          {showSortDropdown && (
            <div className={`absolute top-full mt-1 right-0 ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'} border rounded-xl shadow-lg w-48 z-20`}>
              <button
                onClick={() => {
                  setSortBy('recent');
                  setShowSortDropdown(false);
                }}
                className={`w-full px-4 py-2.5 text-left text-sm ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-50'} ${sortBy === 'recent' ? (darkMode ? 'bg-gray-600 text-indigo-400' : 'bg-indigo-50 text-indigo-600') : (darkMode ? 'text-gray-200' : 'text-gray-900')}`}
              >
                Most Recent
              </button>
              <button
                onClick={() => {
                  setSortBy('likes');
                  setShowSortDropdown(false);
                }}
                className={`w-full px-4 py-2.5 text-left text-sm ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-50'} ${sortBy === 'likes' ? (darkMode ? 'bg-gray-600 text-indigo-400' : 'bg-indigo-50 text-indigo-600') : (darkMode ? 'text-gray-200' : 'text-gray-900')}`}
              >
                Most Liked
              </button>
              <button
                onClick={() => {
                  setSortBy('downloads');
                  setShowSortDropdown(false);
                }}
                className={`w-full px-4 py-2.5 text-left text-sm ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-50'} ${sortBy === 'downloads' ? (darkMode ? 'bg-gray-600 text-indigo-400' : 'bg-indigo-50 text-indigo-600') : (darkMode ? 'text-gray-200' : 'text-gray-900')}`}
              >
                Most Downloaded
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notes Grid */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-12">
            <Search className={`w-12 h-12 ${darkMode ? 'text-gray-700' : 'text-gray-300'} mx-auto mb-3`} />
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>No notes found</p>
            <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'} mt-1`}>Try a different search term</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => onNoteClick(note)}
                className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl shadow-sm border overflow-hidden active:scale-95 transition-transform cursor-pointer`}
              >
                {/* Thumbnail */}
                <div
                  className="h-24 flex items-center justify-center"
                  style={{ backgroundColor: note.thumbnail }}
                >
                  <FileText className="w-10 h-10 text-white opacity-60" />
                </div>

                {/* Content */}
                <div className="p-3">
                  <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} text-sm line-clamp-2 mb-2`}>
                    {note.title}
                  </h3>

                  <div className="flex items-center gap-1.5 mb-2">
                    <span className={`px-2 py-0.5 ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'} rounded-full text-xs truncate`}>
                      {note.subject}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Heart className="w-3 h-3" />
                        <span>{note.likes}</span>
                      </div>
                      <div className={`flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Download className="w-3 h-3" />
                        <span>{note.downloads}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
