import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, Globe } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { SITE } from '@/config/site';
import { useTheme } from '@/context/ThemeContext';

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/courses', label: 'Courses' },
  { to: '/register', label: 'Apply Here' },
  { to: '/verification', label: 'Verification' },
  { to: '/volunteers', label: 'Volunteers' },
  { to: '/contact', label: 'Contact Us' },
];

// En-tête en deux bandes (88 px au total) : une barre blanche fine (liens secondaires)
// puis la barre de navigation bleue pleine largeur, l'écusson débordant à gauche.
export default function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="fixed top-0 inset-x-0 z-50 shadow-sm">
      {/* Barre blanche */}
      <div className="bg-white dark:bg-[#07172b] border-b border-slate-200 dark:border-sky-950">
        <div className="container-app flex items-center justify-between h-10">
          <Link
            to="/"
            className="pl-24 lg:pl-36 font-bold text-[11px] sm:text-sm text-[#1a5aa6] dark:text-white tracking-wide truncate"
          >
            {SITE.name}
            <span className="hidden xl:inline font-normal text-xs text-slate-500 dark:text-slate-400">
              {' '}· STCW Manila Amendments · Authorized Maritime Training Center · AMP &amp; IMO Compliant
            </span>
          </Link>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/courses"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-[#4a8fd6] hover:text-[#1a5aa6] dark:text-sky-300"
            >
              Maritime Training · Panama
              <Globe className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded text-slate-500 hover:text-[#1a5aa6] dark:text-slate-300"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Barre de navigation bleue */}
      <div className="bg-[#1a5aa6] dark:bg-[#0f3a6e]">
        <div className="container-app relative flex items-center justify-end lg:justify-start h-12 lg:pl-36">
          <Link
            to="/"
            className="absolute left-5 sm:left-8 lg:left-10 -top-9 w-[4.75rem] h-[4.75rem] lg:w-28 lg:h-28 rounded-full bg-white shadow-lg ring-4 ring-[#e0b21b] flex items-center justify-center overflow-hidden z-10"
            aria-label={`${SITE.name}, home`}
          >
            <LogoMark className="h-[78%]" />
          </Link>

          <nav className="hidden lg:flex items-stretch h-full">
            {links.map((l) => {
              const active = location.pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`flex items-center px-4 xl:px-5 text-[14px] text-white border-r border-white/15 first:border-l transition-colors ${
                    active ? 'bg-[#123f78]' : 'hover:bg-[#123f78]/70'
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <button
            className="lg:hidden p-2 text-white"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-[#123f78] shadow-xl">
          <nav className="container-app py-3 flex flex-col">
            {links.map((l) => {
              const active = location.pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`px-4 py-3 text-white border-b border-white/10 ${active ? 'bg-[#1a5aa6]' : ''}`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
