import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Files, FolderOpen, FolderPlus, GraduationCap, LayoutDashboard, LogOut, Search } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import CreateFolderModal from '@/components/CreateFolderModal';

// Shared dashboard shell: top bar, sidebar navigation, and main content area.
export default function DashboardLayout({ children, onOpenFolder, onCreateFolder }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const fullName = user?.user_metadata?.full_name || 'Student';
  const initials = fullName
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'S';

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // ignore errors — session will be cleared either way
    }
    navigate('/login', { replace: true });
  }

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/dashboard/files', label: 'My Files', icon: Files },
    { to: '/dashboard/folders', label: 'Folders', icon: FolderOpen },
  ];

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          onClick={() => setMobileNavOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </NavLink>
      ))}

      <div className="my-3 border-t border-slate-700/60" />

      <button
        onClick={() => {
          setMobileNavOpen(false);
          onOpenFolder?.();
        }}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white"
      >
        <Search className="h-[18px] w-[18px]" />
        Search Files
      </button>
      <button
        onClick={() => {
          setMobileNavOpen(false);
          setShowFolderModal(true);
        }}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white"
      >
        <FolderPlus className="h-[18px] w-[18px]" />
        New Folder
      </button>

      <div className="mt-auto px-3 pb-2 pt-6">
        <div className="rounded-lg bg-slate-800/60 p-3.5">
          <p className="text-xs leading-relaxed text-slate-400">
            Files upload to your own private storage - only you can see them.
          </p>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f6f5f2]">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <LayoutDashboard className="h-5 w-5" />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="hidden font-display text-base font-bold tracking-tight text-slate-800 sm:block">
                StudyVault
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:block">
              {fullName}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-800">
              {initials}
            </span>
            <button
              onClick={handleLogout}
              title="Log out"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:block">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar - desktop */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col bg-slate-900 py-4 md:flex">
          {nav}
        </aside>

        {/* Sidebar - mobile */}
        {mobileNavOpen && (
          <div className="fixed inset-0 top-16 z-20 bg-slate-900 md:hidden">
            <div className="flex h-full flex-col pt-4">{nav}</div>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      <CreateFolderModal
        open={showFolderModal}
        onClose={() => setShowFolderModal(false)}
        onCreate={onCreateFolder}
      />
    </div>
  );
}
