import { Link } from 'react-router-dom';
import {
  FolderOpen, GraduationCap, Lock, Search, UploadCloud, Download, ArrowRight,
} from 'lucide-react';

const features = [
  {
    icon: UploadCloud,
    title: 'Upload once, keep forever',
    text: 'PDFs, slides, photos of handwritten notes - everything goes into your own private corner of the cloud.',
  },
  {
    icon: FolderOpen,
    title: 'Folders that make sense',
    text: 'Make one folder per subject or per semester. No complicated tree structures, just the way students actually organise notes.',
  },
  {
    icon: Search,
    title: 'Find that one file',
    text: 'Remember three letters of the file name? Type them in and the file shows up. No scrolling through hundreds of downloads.',
  },
  {
    icon: Download,
    title: 'Works on any device',
    text: 'Uploaded from the lab PC, needed on your phone before the exam. Log in and download - no cables, no WhatsApp forwards.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#faf9f7] text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200/70">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">StudyVault</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200/60"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              <Lock className="h-3 w-3" />
              Your files. Nobody else's.
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-[2.75rem]">
              Stop losing your notes.
              <br />
              <span className="text-blue-700">Start keeping them properly.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600">
              Every semester, the same story: notes scattered across your phone gallery,
              email attachments and a pendrive that stopped working in June. StudyVault
              gives students one private place to keep it all - upload, organise into
              folders, search in seconds and download from anywhere.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-800"
              >
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Log in
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Free to use &middot; Works in your browser &middot; Your files stay private
            </p>
          </div>

          {/* Interface preview - looks like a real working session, not a mockup */}
          <div className="relative">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.25)]">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded-md bg-white px-3 py-1 text-[11px] text-slate-400 border border-slate-200">
                  studyvault.app/dashboard
                </span>
              </div>
              <div className="p-5 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Good morning, Priya</p>
                    <p className="text-xs text-slate-400">3 files in 2 folders</p>
                  </div>
                  <span className="rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-medium text-white">
                    Upload
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  {[
                    { name: 'DBMS_Unit4_Normalization.pdf', meta: 'PDF document · 2.1 MB · Yesterday', tint: 'bg-red-100' },
                    { name: 'Operating_System_Notes.docx', meta: 'DOCX document · 860 KB · 12 Dec', tint: 'bg-blue-100' },
                    { name: 'Data_Structures_PPT_Unit2.pptx', meta: 'PPTX presentation · 5.4 MB · 9 Dec', tint: 'bg-amber-100' },
                  ].map((file) => (
                    <div
                      key={file.name}
                      className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5"
                    >
                      <span className={`h-8 w-8 shrink-0 rounded-md ${file.tint}`} />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-700">{file.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{file.meta}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Small floating note for a hand-made feel */}
            <div className="absolute -bottom-5 -left-2 hidden rotate-[-2deg] rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 shadow-sm sm:block">
              <span className="font-medium">No more "bhai notes bhej de"</span>
              <br />
              just share the folder.
            </div>
          </div>
        </div>
      </section>

      {/* Features - list style, not the usual card grid */}
      <section className="border-t border-slate-200/70 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
              Why StudyVault
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Built around how students actually work
            </h2>
          </div>
          <div className="mt-10 divide-y divide-slate-100 border-y border-slate-100">
            {features.map(({ icon: Icon, title, text }, i) => (
              <div
                key={title}
                className="group grid gap-4 py-6 sm:grid-cols-12 sm:items-center"
              >
                <span className="hidden text-sm text-slate-300 sm:col-span-1 sm:block">
                  0{i + 1}
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-100 sm:col-span-2">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-medium text-slate-900 sm:col-span-3">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 sm:col-span-6">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom call to action */}
      <section className="bg-slate-900 py-14">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 text-center sm:px-6">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            One workspace for four years of notes.
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-300">
            Set it up once in your first semester, and thank yourself in final year
            when every unit, assignment and lab record is exactly where you left it.
          </p>
          <Link
            to="/signup"
            className="rounded-lg bg-white px-6 py-3 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
          >
            Get started - it's free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-6">
        <div className="mx-auto max-w-6xl border-t border-slate-700/60 px-4 pt-6 text-center sm:px-6">
          <p className="text-xs text-slate-400">
            StudyVault - Cloud-Based Student File Management System &middot; Built with React &amp; Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
