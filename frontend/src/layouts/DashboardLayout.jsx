import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { BriefcaseBusiness, LogOut, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { auth } from '../services/firebase.js';

const navigation = [
  { label: 'Find Jobs', to: '/' },
  { label: 'CV Builder', to: '/cv-builder' },
  { label: 'Saved Jobs', to: '/saved-jobs' }
];

export const DashboardLayout = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const handleSignOut = async () => {
    setSignOutError('');
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      setSignOutError(error?.message || 'Unable to sign out. Please try again.');
    }
  };

  const displayName = currentUser?.displayName || currentUser?.email || 'Your account';
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const navLinks = navigation.map(({ label, to }) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      onClick={() => setIsMobileMenuOpen(false)}
      className={({ isActive }) => (
        `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-indigo-500/10 text-indigo-300'
            : 'text-gray-400 hover:bg-white/5 hover:text-gray-100'
        }`
      )}
    >
      {label}
    </NavLink>
  ));

  return (
    <div className="min-h-screen bg-[#09090b] text-gray-200">
      <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#09090b]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 text-base font-bold tracking-tight text-gray-100">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <BriefcaseBusiness className="h-5 w-5" />
            </span>
            <span>ProTech Jobs</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navLinks}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {currentUser ? (
              <>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200">
                  {initials || 'U'}
                </span>
                <span className="max-w-40 truncate text-sm text-gray-300">{displayName}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
              >
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            className="rounded-lg p-2 text-gray-300 hover:bg-white/5 md:hidden"
            aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isMobileMenuOpen && (
          <div className="border-b border-white/10 bg-[#09090b] px-4 py-4 shadow-xl md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navLinks}
            </nav>
            <div className="mt-4 border-t border-white/10 pt-4">
              {currentUser ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200">
                      {initials || 'U'}
                    </span>
                    <span className="truncate text-sm text-gray-300">{displayName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-indigo-500"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="min-h-[calc(100vh-4rem)]">
        {signOutError && (
          <div role="alert" className="mx-auto mt-4 max-w-5xl px-4 text-sm text-rose-300 sm:px-6">
            {signOutError}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
