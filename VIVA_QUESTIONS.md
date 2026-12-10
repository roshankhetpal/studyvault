# Viva Questions and Answers

Short, plain answers you can memorise and explain in your own words.

## React

**Q: What is React?**
A: React is a JavaScript library for building user interfaces. It breaks the
screen into small reusable pieces called components, and updates only what
changes instead of reloading the whole page.

**Q: What is a component?**
A: A component is a function that returns UI. For example, my `FileCard`
component renders one file row, and it is reused for every file in the list.

**Q: What is state in React?**
A: State is data a component remembers and can change, like the text typed in
the search box. When state changes with `useState`'s setter, React re-renders
that component with the new value.

**Q: What is props?**
A: Props are values a parent passes to a child component. My `UploadBox`
receives `folderId` as a prop so the same component works on the dashboard
(top-level upload) and inside a folder.

**Q: What is useEffect used for?**
A: `useEffect` runs code after render, such as fetching the file list from
Supabase when the dashboard page loads.

**Q: What is a custom hook / context?**
A: Context lets many components share data without passing it down manually.
My `AuthContext` holds the logged-in user so every page can read it, and
`useAuth()` is the custom hook that reads it.

## Vite

**Q: What is Vite?**
A: Vite is the build tool and development server for this project. During
development it serves files instantly; for production it bundles and optimises
the code into static files.

**Q: How is Vite different from Create React App?**
A: Vite is much faster to start because it only processes the files the browser
asks for, using native ES modules, instead of rebuilding the whole project on
every change.

**Q: What does the `@/` import mean?**
A: It is a shortcut configured in Vite that points to the `src` folder, so I
can write `@/services/fileService` instead of long relative paths.

## JavaScript

**Q: Difference between `let`, `const` and `var`?**
A: `const` is a value that cannot be reassigned, `let` can be reassigned, and
`var` is the old style with confusing scoping - modern code uses `const` by
default and `let` when needed.

**Q: What is an async/await function?**
A: It is a way to wait for a slow operation (like an upload) without freezing
the page. `await` pauses the function until the result arrives, and `try/catch`
handles failures.

**Q: What is template literal syntax?**
A: Strings written with backticks that can embed variables, e.g.
`` `Uploading ${file.name}...` ``.

**Q: What is destructuring?**
A: Pulling fields out of objects in one line, e.g. `const { data, error } = await supabase.from('folders').select('*')`.

## Tailwind CSS

**Q: What is Tailwind CSS?**
A: A utility-first CSS framework. Instead of writing custom CSS classes, I
compose the design from small utility classes like `px-4`, `rounded-lg` and
`text-slate-600` directly in the markup.

**Q: What are the benefits?**
A: Faster styling, consistent spacing and colours through its theme scale, and
no unused CSS in production because Tailwind only includes classes actually
used.

**Q: How does responsive design work in Tailwind?**
A: With breakpoint prefixes, e.g. `sm:grid-cols-2 lg:grid-cols-3` means one
column on phones, two on small tablets, three on large screens.

## Supabase

**Q: What is Supabase?**
A: Supabase is a Backend-as-a-Service platform built on PostgreSQL. It gives me
authentication, a database, file storage and security policies without writing
any backend server code.

**Q: Which Supabase services does this project use?**
A: Three: Auth for accounts and login, the Database for file/folder records,
and Storage for the actual uploaded files in a private bucket.

**Q: What is the anon key and is it safe to expose?**
A: The anon key is the public client key. It is safe in frontend code because
Row Level Security policies limit what anyone holding it can do. The
service-role key bypasses all policies and must never be exposed.

**Q: How does the React app talk to Supabase?**
A: Through the `@supabase/supabase-js` client library, initialised once in
`src/lib/supabaseClient.js` with the URL and anon key, then imported wherever
needed.

## Authentication

**Q: How does signup work in this project?**
A: The form calls `supabase.auth.signUp()` with email and password. Supabase
stores a secure hash of the password (never the plaintext) and creates the
user. I also save the student's full name in the user's metadata.

**Q: How does login work?**
A: `supabase.auth.signInWithPassword()` checks the credentials and returns a
session containing a JWT token that the client sends automatically with every
request.

**Q: What is session persistence?**
A: Supabase saves the session locally, so refreshing the page does not log the
student out. My app reads the existing session on startup before showing any
page.

**Q: What is a protected route?**
A: A route that unauthenticated users cannot open. My `ProtectedRoute`
component checks the session and redirects to the login page if there is none.

**Q: How does logout work?**
A: `supabase.auth.signOut()` destroys the session token; the app then redirects
to the login page.

## Database Records

**Q: What is PostgreSQL?**
A: The relational database engine Supabase runs. Data lives in tables with
rows and columns, and tables can reference each other with foreign keys.

**Q: Explain your two tables.**
A: `folders` stores one row per folder (id, owner, name, created date).
`user_files` stores one row per uploaded file: its name, type, size, storage
path, owner, optional folder reference and upload date. The file *contents*
are never in the database - only their metadata.

**Q: What is a foreign key?**
A: A column that references the id of another table, keeping data consistent.
`user_files.user_id` must point to a real user, and `folder_id` to a real
folder.

**Q: What is a primary key?**
A: The unique identifier of a row. Both of my tables use an auto-generated
UUID as the primary key.

## Supabase Storage

**Q: What is Supabase Storage?**
A: A cloud file store organised into buckets. I created a private bucket called
`student-files` that holds the actual uploaded documents.

**Q: What is a bucket?**
A: A top-level container for files. A private bucket means files can only be
accessed through authenticated, policy-checked requests - never via a plain
public URL.

**Q: How are files organised inside the bucket?**
A: Under a folder named after the owner's user id:
`<user_id>/<timestamp>_<file_name>`. The timestamp prefix prevents accidental
overwrites when two files share a name.

## File Uploads

**Q: Walk me through what happens when a student uploads a file.**
A: First the app validates the type and size. Then it uploads the file to the
`student-files` bucket under the user's own folder. Then it inserts a metadata
row into `user_files`. If that insert fails, the app deletes the stored object
so no orphaned file remains.

**Q: How do you validate uploads?**
A: Before uploading I check the file's MIME type and extension against an
allowed list (PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, TXT) and reject anything
above 25 MB.

**Q: Does uploading block the interface?**
A: No. The upload shows a progress bar and the UI stays responsive; the upload
happens asynchronously.

## File Downloads

**Q: How does download work if the bucket is private?**
A: The app asks Supabase for a short-lived *signed URL* (valid for 60 seconds)
that only works for the file's owner, then fetches the file and hands it to the
browser with the original file name.

**Q: Why not just use a permanent public link?**
A: Because a public link would let anyone with the URL download the file,
breaking privacy. Signed URLs expire and are scoped to the owner.

## Row Level Security

**Q: What is Row Level Security?**
A: A PostgreSQL feature that filters rows per user at the database level. Even
if the application asked for another student's rows, the database simply
returns nothing, because every policy checks `auth.uid() = user_id`.

**Q: Why is RLS important in this project?**
A: Students store private study material. RLS guarantees one student can never
read, modify or delete another student's files or folders - the rule lives in
the database, not just in my UI code.

**Q: How does the same idea apply to Storage?**
A: Storage policies check that the first folder in the object's path equals the
caller's user id, so uploads and downloads are limited to the caller's own
files.

## GitHub

**Q: What is GitHub used for in this project?**
A: Hosting the Git repository online so the code is backed up, versioned, and
can be connected to Vercel for deployment.

**Q: What are the basic Git commands you used?**
A: `git add .` to stage changes, `git commit -m "message"` to save a snapshot,
and `git push` to upload the snapshot to GitHub.

**Q: Why is `.env` in `.gitignore`?**
A: It contains my Supabase credentials. Committing it would leak them publicly;
the `.env.example` file shows the required variable names without real values.

## Vercel

**Q: What is Vercel?**
A: A hosting platform for frontend web apps. It connects to my GitHub repo,
builds the project and serves it on a public URL, redeploying automatically
on every push.

**Q: What did you configure on Vercel?**
A: The environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`,
because the production build needs them, and I added the Vercel URL to
Supabase's allowed redirect URLs so authentication works on the live site.
