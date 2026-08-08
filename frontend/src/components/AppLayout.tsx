import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, clsx } from '../utils/format';
import { Button } from './ui';
import { navigationByRole } from '../auth/navigation';

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  );
}

export default function AppLayout() {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const apply = () => setSidebarOpen(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const sections = useMemo(() => {
    if (!user) return [];
    return navigationByRole[user.role]
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => !item.permission || can(item.permission)),
      }))
      .filter((section) => section.items.length > 0);
  }, [user, can]);

  const roleBadge =
    user?.role === 'ADMIN' ? 'ADMINISTRATOR' : user ? ROLE_LABELS[user.role].toUpperCase() : '';

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-700 hover:bg-brand-50 hover:text-brand-800"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              aria-expanded={sidebarOpen}
            >
              <HamburgerIcon open={sidebarOpen} />
            </button>
            <div>
              <div className="text-sm font-bold tracking-wide text-brand-700">MINI ERP + CRM</div>
              <div className="text-xs text-ink-500">
                {user?.role === 'ADMIN'
                  ? 'Command Center'
                  : user?.role === 'SALES'
                    ? 'Sales Workspace'
                    : user?.role === 'WAREHOUSE'
                      ? 'Inventory Workspace'
                      : 'CRM Workspace'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-medium">{user?.name}</div>
              <div className="inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-700">
                {roleBadge}
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-0 lg:gap-6">
        <aside
          className={clsx(
            'fixed inset-y-0 left-0 z-30 w-72 overflow-y-auto border-r border-line bg-white p-4 pt-20 transition-transform duration-200 lg:static lg:w-60 lg:border-0 lg:bg-transparent lg:p-4 lg:pt-6 lg:transition-none',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
          )}
        >
          <nav className="space-y-5">
            {sections.map((section) => (
              <div key={section.title}>
                <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => (
                    <Link
                      key={`${item.to}-${item.label}`}
                      to={item.to}
                      onClick={() => {
                        if (window.matchMedia('(max-width: 1023px)').matches) {
                          setSidebarOpen(false);
                        }
                      }}
                      className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:text-brand-800"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {sidebarOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-20 bg-slate-900/30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        ) : null}

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-2 lg:pr-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
