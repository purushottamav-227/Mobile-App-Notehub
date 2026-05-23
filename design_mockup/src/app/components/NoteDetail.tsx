import { ArrowLeft, Heart, Share2, Download, User, Clock, FileText, BookOpen } from 'lucide-react';
import { useApp, Note } from '../context/AppContext';
import { apiClient } from '../../lib/api';
import { toast } from 'sonner';

export function NoteDetail({ note, onBack }: { note: Note; onBack: () => void }) {
  const { user, likeNote, downloadNote, likedNotes, darkMode } = useApp();
  const isLiked = likedNotes.has(note.id);
  const isGuest = user?.role === 'guest';

  const handleLike = () => {
    if (isGuest) {
      toast.error('Please login to like notes');
      return;
    }
    likeNote(note.id);
    toast.success(isLiked ? 'Removed from favorites' : 'Added to favorites');
  };

  const handleViewPdf = () => {
    if (!note.fileUrl) {
      toast.error('This note does not have a PDF link yet.');
      return;
    }

    const viewUrl = note.fileUrl.startsWith('http') ? note.fileUrl : apiClient.viewPDF(note.id);
    window.open(viewUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownload = async () => {
    if (isGuest) {
      toast.error('Please login to download notes');
      return;
    }

    try {
      if (note.fileUrl?.startsWith('http')) {
        window.open(note.fileUrl, '_blank', 'noopener,noreferrer');
      } else {
        const blob = await apiClient.downloadPDF(note.id);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${note.title || 'note'}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      await downloadNote(note.id);
      toast.success('Download started!');
    } catch {
      toast.error('Unable to download this PDF right now.');
    }
  };

  const handleShare = () => {
    toast.success('Share link copied to clipboard!');
  };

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
          <h1 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Note Details</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {/* Thumbnail */}
        <div
          className="h-48 flex items-center justify-center"
          style={{ backgroundColor: note.thumbnail }}
        >
          <FileText className="w-20 h-20 text-white opacity-60" />
        </div>

        {/* Content */}
        <div className={`${darkMode ? 'bg-gray-900' : 'bg-white'} rounded-t-3xl -mt-6 relative z-10`}>
          <div className="p-6 space-y-6">
            {/* Title and Subject */}
            <div>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                {note.title}
              </h2>
              <span className={`inline-block px-3 py-1 ${darkMode ? 'bg-indigo-900/30 text-indigo-300' : 'bg-indigo-100 text-indigo-700'} rounded-full text-sm font-medium`}>
                {note.subject}
              </span>
            </div>

            {/* Author Info */}
            <div className={`flex items-center gap-3 pb-6 ${darkMode ? 'border-gray-800' : 'border-gray-100'} border-b`}>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{note.author}</p>
                <div className={`flex items-center gap-1 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>Uploaded {note.uploadDate}</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className={`w-12 h-12 mx-auto mb-2 rounded-full ${darkMode ? 'bg-pink-900/30' : 'bg-pink-100'} flex items-center justify-center`}>
                  <Heart className={`w-6 h-6 ${darkMode ? 'text-pink-400' : 'text-pink-600'}`} />
                </div>
                <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{note.likes}</p>
                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>Likes</p>
              </div>
              <div className="text-center">
                <div className={`w-12 h-12 mx-auto mb-2 rounded-full ${darkMode ? 'bg-blue-900/30' : 'bg-blue-100'} flex items-center justify-center`}>
                  <Download className={`w-6 h-6 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                </div>
                <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{note.downloads}</p>
                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>Downloads</p>
              </div>
              <div className="text-center">
                <div className={`w-12 h-12 mx-auto mb-2 rounded-full ${darkMode ? 'bg-green-900/30' : 'bg-green-100'} flex items-center justify-center`}>
                  <BookOpen className={`w-6 h-6 ${darkMode ? 'text-green-400' : 'text-green-600'}`} />
                </div>
                <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{note.pages}</p>
                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>Pages</p>
              </div>
            </div>

            {/* Description */}
            <div className={`pt-6 ${darkMode ? 'border-gray-800' : 'border-gray-100'} border-t`}>
              <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>About these notes</h3>
              <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'} leading-relaxed`}>
                {note.description || 'Comprehensive study materials covering all key topics and concepts. These notes include detailed explanations, examples, and practice problems to help you master the subject matter.'}
              </p>
            </div>

            {/* Tags */}
            <div>
              <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>Topics covered</h3>
              <div className="flex flex-wrap gap-2">
                <span className={`px-3 py-1 ${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'} rounded-full text-sm`}>
                  Fundamentals
                </span>
                <span className={`px-3 py-1 ${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'} rounded-full text-sm`}>
                  Advanced Concepts
                </span>
                <span className={`px-3 py-1 ${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'} rounded-full text-sm`}>
                  Examples
                </span>
                <span className={`px-3 py-1 ${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'} rounded-full text-sm`}>
                  Practice Problems
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-t p-4`}>
        <div className="flex gap-3">
          {!isGuest && (
            <>
              <button
                onClick={handleLike}
                className={`p-3 rounded-xl border-2 transition-colors ${
                  isLiked
                    ? darkMode
                      ? 'bg-pink-900/20 border-pink-700'
                      : 'bg-pink-50 border-pink-200'
                    : darkMode
                    ? 'bg-gray-700 border-gray-600'
                    : 'bg-white border-gray-200'
                }`}
              >
                <Heart
                  className={`w-6 h-6 ${
                    isLiked
                      ? 'fill-pink-600 text-pink-600'
                      : darkMode
                      ? 'text-gray-400'
                      : 'text-gray-600'
                  }`}
                />
              </button>
              <button
                onClick={handleShare}
                className={`p-3 rounded-xl ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'} border-2`}
              >
                <Share2 className={`w-6 h-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`} />
              </button>
              <button
                onClick={handleViewPdf}
                className={`flex-1 py-3 px-4 rounded-xl font-medium flex items-center justify-center gap-2 border-2 ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
              >
                <BookOpen className="w-5 h-5" />
                View PDF
              </button>
              <button
                onClick={handleDownload}
                className="flex-1 py-3 px-6 bg-indigo-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Download PDF
              </button>
            </>
          )}
          {isGuest && (
            <div className={`flex-1 text-center py-3 px-4 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'} border rounded-xl`}>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Login to download and like notes
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
