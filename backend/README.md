# NoteHub Backend

Separate Express + MongoDB backend service for:

- role-based authentication
- guest/user/admin separation
- note upload/review lifecycle
- admin moderation
- production-ready security basics
- Expo frontend API integration via `http://localhost:4000/api`

## Required environment variables

- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_SECRET_CODE`
- `CORS_ORIGIN`

## Quick start

1. Copy `.env.example` to `.env`
2. Install dependencies with `npm install`
3. Run `npm run dev`
4. Point the frontend API client to the running backend

## MongoDB string format

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-name>.mongodb.net/notehub?retryWrites=true&w=majority&appName=NoteHub
```
