# Project memory

## Product intent & audience

- **StudyVault** — Cloud-Based Student File Management System; BCA minor project (academic viva audience).
- Core flows: student signup/login, dashboard, file upload/download, single-level folders, filename search. Supabase (Auth + Postgres + Storage) as the only backend.
- Allowed file types: PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, PNG, TXT; 25 MB limit; client-side validation before upload.
- Strictly in-scope: no nested folders, no fake/hardcoded data, no unnecessary features or dependencies.
- Upload visibility is first-class: full metadata shown immediately after upload; files persist across sessions by loading fresh from DB.

## Brand personality & voice

- Professional, student-friendly; must be demonstrable and explainable during viva.
- All error/empty states handled explicitly (invalid login, unsupported type, size exceeded, empty folders, no results, session expiry, unauthorized access).
- UI must feel **handcrafted/human, not AI-generated or template-like** — this is now an explicit design goal (user request in Hindi).

## Visual design & UX direction

- **De-AI-ified aesthetic (recent redesign):** avoid typical AI look — no blue-600 gradient hero, no generic 4-card feature grid, no default system fonts.
- Typography: **Sora** for headings, **Inter** for body (Google Fonts).
- Palette: deep blues (blue-700/800) instead of blue-600, **amber accents**, warm off-white "paper" background shared across landing/auth/dashboard.
- Landing page: editorial **numbered-list style** instead of feature-card grid; human headline ("Stop losing your notes…"); small tilted sticky-note detail; browser mockup with realistic sample filenames (DBMS notes, PPTX).
- Dashboard: **dark navy sidebar** (deliberately distinctive vs common white), time-based greeting (Good morning/afternoon/evening), personal top bar; friendly empty-state copy (e.g. "like a shelf with no books").
- Auth pages match the warm paper-toned theme with display-font headings.
- Stack: JSX + Tailwind, lucide-react icons only; avoid extra UI/icon packages.
- File rows/cards show filename, human-readable type, size, upload date, folder name ("My Files" for top-level). Drag-and-drop upload with progress bar, green success, instant list update, no refresh.
- Protected routes redirect signed-out users to login; loading/success/error states throughout.
- Redesign changed presentation only — features, security, and data untouched.

## Decisions, constraints & rationale

- Vite + React; `@/` → `src/` alias; deep relative imports avoided.
- Supabase client uses `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (anon key + RLS; no service-role key in frontend). Platform injects env at build; local dev needs `.env` (template in `.env.example`).
- DB: `folders` (id, user_id, name, created_at), `user_files` (id, user_id, folder_id, file_name, storage_path, mime_type, file_size, created_at). File contents only in Storage.
- Storage: private `student-files` bucket; per-user paths `user_id/timestamp_filename` (timestamp prevents overwrite); matching metadata row per file.
- Security: RLS on tables + storage policies scoped to owner; signed-URL downloads; ownership enforced at DB level so URL tampering can't leak files. Cross-user isolation must hold even if UI is bypassed.
- Upload failure handling: failed uploads save nothing; if storage succeeds but metadata fails, the object is cleaned up so storage and dashboard never disagree.
- After in-folder upload, folder name is fetched in-view so new card shows correct metadata immediately.
- SQL scripts in `supabase/schema.sql` and `supabase/storage-policies.sql`; backend already provisioned — user needn't run SQL manually.
- Structure: `src/{components,pages,context,services,lib}`, `supabase/`, `README.md` (with manual verification steps), `VIVA_QUESTIONS.md`, `.env.example`.
- Build verified passing after redesign. Prior incident: duplicated functions in FileCard after an edit — re-read files after edits.
- Test checklist: 14 cases (incl. persistence across sessions); cross-user isolation is priority test.

## Open questions & assumptions

- Testing (all 14 cases, especially two-account isolation and logout/login persistence) unconfirmed as performed — don't claim completeness without it.
- Deployed/production behavior (Vercel env vars, Supabase redirect URLs) not yet verified.
- Whether user needs help exporting/sharing the Supabase project when moving off the platform environment is unresolved.
- Exact scope of remaining "handcrafted" polish (other pages beyond landing/auth/dashboard) not yet confirmed.