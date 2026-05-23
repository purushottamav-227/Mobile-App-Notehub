import multer, { StorageEngine } from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure upload directories exist
const pdfDir = path.join(__dirname, '../../uploads/pdfs');
const profileDir = path.join(__dirname, '../../uploads/profiles');

if (!fs.existsSync(pdfDir)) {
  fs.mkdirSync(pdfDir, { recursive: true });
}

if (!fs.existsSync(profileDir)) {
  fs.mkdirSync(profileDir, { recursive: true });
}

// PDF Upload Storage
const pdfStorage: StorageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, pdfDir);
  },
  filename: (_req, _file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'pdf-' + uniqueSuffix + '.pdf');
  }
});

// Profile Picture Upload Storage
const profileStorage: StorageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, profileDir);
  },
  filename: (_req, _file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(_file.originalname);
    cb(null, 'profile-' + uniqueSuffix + ext);
  }
});

// PDF Upload Middleware
export const uploadPDF = multer({
  storage: pdfStorage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// Profile Picture Upload Middleware
export const uploadProfilePicture = multer({
  storage: profileStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'));
    }
  }
});
