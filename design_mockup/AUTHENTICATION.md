# Authentication Guide

## Demo Credentials

The application currently uses mock authentication for demonstration purposes.

### Admin Login
- **Email:** admin@notehub.com
- **Password:** admin123

### User Login
- **Email:** user@notehub.com
- **Password:** user123

### Guest Access
- No login required
- Browse-only access to approved notes

## User Roles

### 1. Guest
- Can browse all approved notes
- Can search and filter notes
- **Cannot** upload, download, or like notes
- **No** profile or personal data
- Can exit guest mode anytime

### 2. User
- Full access to browse notes
- Can upload notes (requires admin approval)
- Can download and like notes
- Personal profile with activity tracking
- Can change account settings

### 3. Admin
- All user permissions
- Can approve/reject pending notes
- Can manage users (view and delete)
- Access to admin dashboard
- **Note:** Admin accounts can only login, not register (security feature)

## Authentication Flow

1. **Splash Screen** → Animated app intro
2. **Role Selection** → Choose Guest, User, or Admin
3. **Authentication**
   - Guest: Direct access
   - User: Login or Register
   - Admin: Login only (no registration)
4. **Main App** → Access based on role permissions

## Real-Time Activity Tracking

User profiles display real-time statistics:
- **Uploads:** Number of notes uploaded
- **Likes:** Number of notes liked
- **Downloads:** Number of notes downloaded

Activity updates automatically as users interact with the platform.

## Integrating Supabase (Production)

To use real database authentication:

1. Create a Supabase project at [supabase.com](https://supabase.com)

2. Run the SQL schema from `.env.example` in your Supabase SQL editor

3. Create `.env` file with your credentials:
   ```
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

4. Update `src/app/context/AppContext.tsx` to use Supabase functions instead of mock data

5. Enable Supabase Auth in your project dashboard

6. Configure email templates and authentication providers

## Security Features

- Password minimum length: 6 characters
- Admin role cannot self-register (must be created in database)
- Guest sessions have restricted permissions
- All passwords are hashed (when using Supabase)
- Email validation on registration
- Duplicate email prevention
- Session management with automatic logout

## Future Enhancements

- Email verification
- Password reset functionality
- OAuth providers (Google, GitHub)
- Two-factor authentication
- Session timeout
- Remember me functionality
- Profile picture upload to Supabase Storage
