import bcrypt from 'bcryptjs';
import type { Role, NoteStatus } from '../utils/constants';

const defaultSubjects = ['Computer Science', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 'History', 'Literature', 'Economics'];
const demoPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

type MemoryUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: Role;
};

type MemoryNote = {
  id: string;
  title: string;
  subject: string;
  description?: string;
  pages: number;
  fileName: string;
  fileUrl?: string;
  status: NoteStatus;
  authorId: string;
  authorName: string;
  likes: number;
  downloads: number;
  createdAt: string;
  updatedAt: string;
};

const now = () => new Date().toISOString();
const id = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const seedNotes: MemoryNote[] = [
  {
    id: 'note_1',
    title: 'Data Structures Complete Notes',
    subject: 'Computer Science',
    description: 'Stacks, queues, trees, graphs, hashing, and complexity notes with exam-ready summaries.',
    pages: 45,
    fileName: 'data-structures.pdf',
    fileUrl: demoPdfUrl,
    status: 'approved',
    authorId: 'seed_user_1',
    authorName: 'Alex Kumar',
    likes: 234,
    downloads: 1200,
    createdAt: '2026-04-18T00:00:00.000Z',
    updatedAt: '2026-04-18T00:00:00.000Z'
  },
  {
    id: 'note_2',
    title: 'Organic Chemistry Chapter 5-8',
    subject: 'Chemistry',
    description: 'Reaction mechanisms, named reactions, and practice problems for quick revision.',
    pages: 32,
    fileName: 'organic-chemistry.pdf',
    fileUrl: demoPdfUrl,
    status: 'approved',
    authorId: 'seed_user_2',
    authorName: 'Sarah Chen',
    likes: 189,
    downloads: 856,
    createdAt: '2026-04-17T00:00:00.000Z',
    updatedAt: '2026-04-17T00:00:00.000Z'
  }
];

const users: MemoryUser[] = [];
const notes: MemoryNote[] = [...seedNotes];
const subjects = [...defaultSubjects];

export async function createMemoryUser(input: Omit<MemoryUser, 'id' | 'passwordHash'> & { password: string }) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user: MemoryUser = {
    id: id('user'),
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role
  };
  users.unshift(user);
  return user;
}

export function findMemoryUserByEmail(email: string, role?: Role) {
  return users.find(user => user.email === email.toLowerCase() && (!role || user.role === role));
}

export function listMemoryUsers() {
  return [...users];
}

export function deleteMemoryUser(userId: string) {
  const index = users.findIndex(user => user.id === userId);
  if (index >= 0) users.splice(index, 1);
  for (let i = notes.length - 1; i >= 0; i -= 1) {
    if (notes[i].authorId === userId) notes.splice(i, 1);
  }
}

export function createMemoryNote(input: Omit<MemoryNote, 'id' | 'likes' | 'downloads' | 'createdAt' | 'updatedAt'>) {
  const timestamp = now();
  const note: MemoryNote = {
    ...input,
    id: id('note'),
    likes: 0,
    downloads: 0,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  notes.unshift(note);
  return note;
}

export function listApprovedMemoryNotes() {
  return notes.filter(note => note.status === 'approved');
}

export function listMemoryNotes(status?: NoteStatus) {
  return status ? notes.filter(note => note.status === status) : [...notes];
}

export function listMemoryNotesByAuthor(authorId: string) {
  return notes.filter(note => note.authorId === authorId);
}

export function updateMemoryNoteStatus(noteId: string, status: NoteStatus) {
  const note = notes.find(item => item.id === noteId);
  if (!note) return null;
  note.status = status;
  note.updatedAt = now();
  return note;
}

export function incrementMemoryLike(noteId: string) {
  const note = notes.find(item => item.id === noteId);
  if (!note) return null;
  note.likes += 1;
  note.updatedAt = now();
  return note;
}

export function incrementMemoryDownload(noteId: string) {
  const note = notes.find(item => item.id === noteId);
  if (!note) return null;
  note.downloads += 1;
  note.updatedAt = now();
  return note;
}

export function listMemorySubjects() {
  return [...subjects];
}

export function createMemorySubject(name: string) {
  const value = name.trim();
  if (!value) return null;
  if (!subjects.includes(value)) subjects.push(value);
  return value;
}

export function updateMemorySubject(previousName: string, nextName: string) {
  const index = subjects.findIndex(item => item === previousName);
  const value = nextName.trim();
  if (index < 0 || !value) return null;
  subjects[index] = value;
  notes.forEach(note => {
    if (note.subject === previousName) note.subject = value;
  });
  return value;
}

export function deleteMemorySubject(name: string) {
  const index = subjects.findIndex(item => item === name);
  if (index < 0) return false;
  subjects.splice(index, 1);
  return true;
}
