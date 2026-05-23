import { Upload, X, Camera } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface ProfilePictureUploadProps {
  onUpload: (file: File) => Promise<void>;
  currentImage?: string;
  userName: string;
  darkMode: boolean;
}

export function ProfilePictureUpload({
  onUpload,
  currentImage,
  userName,
  darkMode
}: ProfilePictureUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // Validate file type
      if (!selectedFile.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      // Validate file size (5MB max)
      if (selectedFile.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }

      setFile(selectedFile);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);
    try {
      await onUpload(file);
      toast.success('Profile picture updated successfully!');
      setFile(null);
      setPreview(null);
      setShowUploadDialog(false);
    } catch (error) {
      toast.error('Failed to upload profile picture');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setPreview(null);
    setShowUploadDialog(false);
  };

  return (
    <>
      {/* Profile Picture Button */}
      <div className="flex justify-center mb-6">
        <div className="relative">
          <div
            className={`w-24 h-24 rounded-full ${
              darkMode ? 'bg-gray-700' : 'bg-gray-300'
            } flex items-center justify-center overflow-hidden shadow-lg`}
          >
            {preview || currentImage ? (
              <img
                src={preview || currentImage}
                alt={userName}
                className="w-full h-full object-cover"
              />
            ) : (
              <Camera className={`w-10 h-10 ${darkMode ? 'text-gray-500' : 'text-gray-600'}`} />
            )}
          </div>
          <button
            onClick={() => setShowUploadDialog(true)}
            className={`absolute bottom-0 right-0 p-2 rounded-full shadow-lg transition-colors ${
              darkMode
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
            title="Update profile picture"
          >
            <Upload className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Upload Dialog */}
      {showUploadDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-xl max-w-md w-full p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Update Profile Picture
              </h3>
              <button
                onClick={handleCancel}
                className={`p-1 rounded-lg transition-colors ${
                  darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview */}
            {preview && (
              <div className="mb-4">
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-2`}>
                  Preview:
                </p>
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
              </div>
            )}

            {/* File Input */}
            {!preview && (
              <label
                className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                  darkMode
                    ? 'border-gray-600 hover:border-indigo-500 bg-gray-700/50'
                    : 'border-gray-300 hover:border-indigo-500 bg-gray-50'
                }`}
              >
                <Upload className={`w-8 h-8 ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-2`} />
                <span className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Select an image
                </span>
                <span className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                  PNG, JPG, GIF or WebP (Max 5MB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCancel}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  darkMode
                    ? 'bg-gray-700 hover:bg-gray-600 text-white'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || uploading}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  !file || uploading
                    ? 'opacity-50 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
