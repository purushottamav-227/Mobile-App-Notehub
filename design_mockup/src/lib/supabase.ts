import { createClient } from '@supabase/supabase-js';

// For demo purposes, we'll use a mock Supabase client
// In production, you would use real Supabase credentials
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Database schema types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: 'user' | 'admin' | 'guest';
          profile_picture?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          role?: 'user' | 'admin' | 'guest';
          profile_picture?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          role?: 'user' | 'admin' | 'guest';
          profile_picture?: string;
        };
      };
      notes: {
        Row: {
          id: string;
          title: string;
          subject: string;
          description?: string;
          author: string;
          author_id: string;
          pages: number;
          thumbnail: string;
          status: 'pending' | 'approved' | 'rejected';
          likes: number;
          downloads: number;
          file_url?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          subject: string;
          description?: string;
          author: string;
          author_id: string;
          pages: number;
          thumbnail: string;
          status?: 'pending' | 'approved' | 'rejected';
          likes?: number;
          downloads?: number;
          file_url?: string;
          created_at?: string;
        };
        Update: {
          title?: string;
          subject?: string;
          description?: string;
          pages?: number;
          status?: 'pending' | 'approved' | 'rejected';
          likes?: number;
          downloads?: number;
        };
      };
      user_likes: {
        Row: {
          id: string;
          user_id: string;
          note_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          note_id: string;
          created_at?: string;
        };
      };
      user_downloads: {
        Row: {
          id: string;
          user_id: string;
          note_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          note_id: string;
          created_at?: string;
        };
      };
    };
  };
}
