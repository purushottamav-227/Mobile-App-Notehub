import { Upload, FileText, X, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../../lib/api';
import { toast } from 'sonner';

export function NoteUpload({ onBack }: { onBack: () => void }) {
  const { user, darkMode, refreshNotes } = useApp();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // Validate PDF
      if (selectedFile.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }

      setFile(selectedFile);
    }
  };

  const handleSubmit = async () => {
    if (!file || !title || !subject || !pages) {
      toast.error('Please fill all required fields');
      return;
    }


    if (!user || !localStorage.getItem('authToken')) {
      toast.error('You must be logged in to upload notes');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('pdf', file);
      formData.append('title', title);
      formData.append('subject', subject);
      formData.append('description', description);
      formData.append('pages', pages);

      const token = localStorage.getItem('authToken') || '';
      await apiClient.uploadPDF(formData, token);

      toast.success('Note uploaded successfully! It will be reviewed by admin.');
      
      // Refresh notes list
      await refreshNotes();
      
      // Reset form
    setTitle('');
    setSubject('');
    setDescription('');
    setFile(null);
    setPages('');
      
      onBack();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to upload PDF';
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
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
          <div>
            <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Upload Notes</h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Share your study materials</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
        <div className="space-y-5">
          {/* File Upload */}
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Upload PDF File *
            </label>
            {!file ? (
              <label className={`flex flex-col items-center justify-center h-40 border-2 border-dashed ${darkMode ? 'border-gray-600 bg-gray-800 hover:bg-gray-750' : 'border-gray-300 bg-white hover:bg-gray-50'} rounded-2xl cursor-pointer transition-colors`}>
                <Upload className={`w-10 h-10 ${darkMode ? 'text-gray-500' : 'text-gray-400'} mb-2`} />
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Tap to upload PDF</span>
                <span className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'} mt-1`}>Max size: 50MB</span>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                                   disabled={uploading}
                  className="hidden"
                />
              </label>
            ) : (
              <div className={`flex items-center gap-3 p-4 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-2xl`}>
                <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'} truncate`}>
                    {file.name}
                  </p>
                  <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  onClick={() => setFile(null)}
                                   disabled={uploading}
                  className={`p-1.5 rounded-full ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} flex-shrink-0`}
                >
                  <X className={`w-4 h-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                </button>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Data Structures Complete Notes"
              disabled={uploading}
              className={`w-full px-4 py-3 ${darkMode ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900'} border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none disabled:opacity-50`}
            />
          </div>

          {/* Subject */}
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Subject *
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={uploading}
              className={`w-full px-4 py-3 ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none disabled:opacity-50`}
            >
              <option value="">Select a subject</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="History">History</option>
              <option value="Literature">Literature</option>
              <option value="Economics">Economics</option>
            </select>
          </div>

          {/* Pages */}
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Number of Pages *
            </label>
            <input
              type="number"
              value={pages}
              onChange={(e) => setPages(e.target.value)}
              placeholder="e.g., 45"
              min="1"
              disabled={uploading}
              className={`w-full px-4 py-3 ${darkMode ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900'} border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none disabled:opacity-50`}
            />
          </div>

          {/* Description */}
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a brief description of your notes..."
              disabled={uploading}
              rows={4}
              className={`w-full px-4 py-3 ${darkMode ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900'} border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none disabled:opacity-50`}
            />
          </div>

          {/* Info Box */}
          <div className={`${darkMode ? 'bg-blue-900/20 border-blue-700' : 'bg-blue-50 border-blue-200'} border rounded-xl p-4`}>
            <p className={`text-sm ${darkMode ? 'text-blue-300' : 'text-blue-800'}`}>
              <strong>Note:</strong> Your uploaded notes will be reviewed by our admin team before being published. This usually takes 24-48 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className={`p-4 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-t`}>
        <button
          onClick={handleSubmit}
           disabled={!file || !title || !subject || !pages || uploading}
          className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-medium disabled:bg-gray-400 disabled:cursor-not-allowed active:scale-98 transition-transform"
        >
           {uploading ? 'Uploading...' : 'Upload Notes'}
        </button>
      </div>
    </div>
  );
}
