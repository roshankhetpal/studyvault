# StudyVault - Cloud-Based Student File Management System

A web application that lets students store, organise, search and download their
study materials from one private place. Built as a BCA minor project.

## Objectives

- Let students create an account and log in securely.
- Upload study materials (PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, TXT).
- Organise files into simple folders.
- Search files by name.
- Download files from any device.
- Guarantee that each student can access only their own files.

## Features

- Landing page introducing the application.
- Email/password signup and login with form validation and clear error messages.
- Session persistence: refreshing the page keeps you logged in.
- Protected routes: the dashboard can only be opened when logged in.
- File upload with drag-and-drop, type/size validation and progress feedback.
- Folder creation and per-folder file views (single level, no nesting).
- File search by name across the whole library.
- Authenticated downloads using short-lived signed URLs.
- File and folder deletion.
- Every record is private to the logged-in student, enforced by Row Level Security.

## Technologies Used

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18, Vite, JavaScript, Tailwind CSS, React Router |
| Auth       | Supabase Authentication (email/password) |
| Database   | Supabase Database (PostgreSQL) with Row Level Security |
| Storage    | Supabase Storage (private `student-files` bucket) |
| Deployment | GitHub + Vercel |

There is no separate backend server: the React app talks directly to Supabase
using the `@supabase/supabase-js` client.

## Project Structure

```
|-- src/
|   |-- components/    Reusable pieces (Alert, FileCard, UploadBox, ...)
|   |-- context/       AuthContext - shared login state
|   |-- lib/           Supabase client + shared constants/helpers
|   |-- pages/         Landing, Login, Signup, Dashboard, MyFiles, Folders, FolderView
|   |-- services/      fileService.js - all database and storage calls
|   |-- App.jsx        Routes (public vs protected)
|   |-- main.jsx       Entry point
|-- supabase/
|   |-- schema.sql             Table definitions + RLS policies
|   |-- storage-policies.sql   Storage bucket + policies
|-- .env.example
|-- index.html
|-- package.json
|-- vite.config.js
```

## The Three Supabase Services (in simple terms)

1. **Supabase Auth** - the gatekeeper. It creates student accounts, checks
   email/password at login and issues a session token the app sends with every
   request. It never stores plaintext passwords, only secure hashes.
2. **Supabase Database** - the record book. Two tables, `folders` and
   `user_files`, store *metadata* (name, type, size, path, dates) - never the
   file contents themselves.
3. **Supabase Storage** - the warehouse. A private bucket named `student-files`
   holds the actual uploaded documents, each inside the owner's own folder
   (`<user_id>/<unique_name>`), so one student can never open another's files.

## Database and Storage Setup

### Tables

**folders** - one row per folder a student creates.

| Column     | Type        | Notes                              |
|------------|-------------|------------------------------------|
| id         | uuid (PK)   | Auto-generated identifier          |
| user_id    | uuid        | Owner; references `auth.users`     |
| name       | text        | Folder name shown in the app       |
| created_at | timestamptz | When the folder was created        |

**user_files** - one row per uploaded file.

| Column       | Type        | Notes                                        |
|--------------|-------------|----------------------------------------------|
| id           | uuid (PK)   | Auto-generated identifier                    |
| user_id      | uuid        | Owner; references `auth.users`               |
| folder_id    | uuid        | Nullable link to `folders` (null = top level)|
| file_name    | text        | Original file name                           |
| storage_path | text        | Path inside the `student-files` bucket       |
| mime_type    | text        | e.g. `application/pdf`                       |
| file_size    | bigint      | Size in bytes                                |
| created_at   | timestamptz | Upload time                                  |

### Row Level Security (the heart of the security model)

RLS makes the database itself enforce ownership. Both tables have four
owner-scoped policies - every policy checks `auth.uid() = user_id`. Even if
someone modified the app to request another student's records, the database
would return nothing. The same model applies to the storage bucket: policies
check that the object path starts with the caller's own user id.

### Applying the SQL in the Supabase Dashboard

The SQL scripts live in `supabase/schema.sql` and
`supabase/storage-policies.sql`. In a fresh Supabase project:

1. Open **SQL Editor** in the Supabase Dashboard.
2. Paste the contents of `schema.sql` and click **Run**.
3. Paste the contents of `storage-policies.sql` and click **Run**.

This project's database was set up already, so these scripts are provided for
reference, re-creation and your viva explanation.

## Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

Both values come from **Supabase Dashboard > Settings > API**. The anon key is
safe to use in frontend code because Row Level Security restricts what it can
access. The service-role key must never be placed in any frontend file. `.env`
is listed in `.gitignore` so credentials are never committed.

## Installation and Running Locally

1. Install Node.js (v18 or later).
2. `npm install` - download the dependencies.
3. Fill in `.env` as described above.
4. `npm run dev` - start the development server, usually at http://localhost:5173.

## Deployment (GitHub + Vercel)

1. **Create a Git repository** - `git init`, commit the code
   (`git add .`, `git commit -m "Initial commit"`).
2. **Push to GitHub** - create an empty repository on GitHub, then
   `git remote add origin <url>` and `git push -u origin main`.
3. **Connect to Vercel** - on vercel.com, import the GitHub repository.
4. **Add environment variables** - in the Vercel project settings, add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the same values as
   your local `.env`.
5. **Configure Supabase redirect URLs** - in Supabase Dashboard >
   Authentication > URL Configuration, add your Vercel URL
   (e.g. `https://your-app.vercel.app`) to the allowed redirect list.
6. **Deploy** - Vercel builds and hosts the site; every future push to `main`
   redeploys automatically.
7. **Test the deployed site** - sign up, upload a file, log out, log back in,
   and confirm your files are still there.

## Testing Checklist

Perform these checks after running the app:

1. **Signup** - create an account with a valid name, email and 6+ character
   password; mismatched passwords must show an error.
2. **Login/Logout** - log in with the new account, then log out from the top bar.
3. **Session persistence** - log in, refresh the page; you should stay logged in.
4. **Protected routes** - while logged out, open `/dashboard` directly; you
   should be redirected to the login page.
5. **File upload** - upload a PDF via click and via drag-and-drop; watch the
   progress bar and success message. The file should appear in the list
   immediately with its name, type, size, date and folder.
6. **File metadata** - after upload, the file row shows name, size and date;
   verify the row exists in the Supabase Dashboard (`user_files` table).
7. **Folder creation** - create a folder from the Folders page.
8. **File organisation** - open the folder, upload a file into it, confirm it
   appears inside the folder and under My Files.
9. **File search** - type part of a file name in the search bar; results filter
   immediately. Search for nonsense text to see the "no results" message.
10. **File download** - click the download icon; the original file should download.
11. **Invalid file type** - try uploading e.g. a `.zip` or `.exe`; a clear
    error must appear and nothing should upload.
12. **File size validation** - try a file larger than 25 MB; it must be rejected.
13. **Cross-account isolation** - create a second account, upload a file with
    it, then log in as the first account: the second student's file must not
    appear anywhere. (Optionally open the browser network tab and confirm the
    API returns only your own rows.)
14. **Persistence across sessions** - upload a file, log out, log back in;
    the file must still be listed (it is loaded from the `user_files` table,
    not from memory).

## Manually Verifying Files in Supabase Storage

To confirm that an uploaded file really exists in cloud storage (useful during
your demo or viva):

1. Log in to the [Supabase Dashboard](https://supabase.com/dashboard) and open your project.
2. In the left sidebar, click **Storage**.
3. Open the **student-files** bucket. It is private, so files are only visible
   here and through authenticated app requests - not via public URLs.
4. Inside it you will see one folder per student, named after that student's
   user id (a UUID). Open your own user-id folder.
5. You should see the uploaded object, e.g. `1759..._DBMS_Notes.pdf`. The
   numeric prefix is a timestamp that prevents two files with the same name
   from overwriting each other.
6. Cross-check the database side: open **Table Editor > user_files** and find
   the row whose `storage_path` matches that object's path. The dashboard list
   and the storage bucket must always agree - one row per uploaded object.

This maps directly to the storage layout in the proposal:

```
student-files/
  <user_id>/
    <timestamp>_<filename>.pdf
```

Items 1-14 above map directly to the test plan in the project proposal.
