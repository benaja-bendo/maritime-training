import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, Globe } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { useSiteTitle } from '@/lib/branding';
import { useTheme } from '@/context/ThemeContext';

interface NavItem {
  to: string;
  label: string;
  children?: { to: string; label: string }[];
}

const links: NavItem[] = [
  { to: '/', label: 'Home' },
  {
    to: '/about',
    label: 'About',
    children: [
      { to: '/about', label: 'Our History' },
      { to: '/pma-resolution', label: 'PMA Resolution' },
      { to: '/about#mission', label: 'Quality Policy & Objectives' },
      { to: '/iso-certification', label: 'ISO Certification' },
    ],
  },
  { to: '/courses', label: 'Courses' },
  {
    to: '/register',
    label: 'Apply Here',
    children: [{ to: '/register', label: 'LISCR Exams' }],
  },
  { to: '/volunteers', label: 'Become an Instructor' },
  { to: '/contact#location', label: 'Our Location' },
  { to: '/contact', label: 'Contact Us' },
];

// En-tête en deux bandes : barre blanche fine avec lien « Cursos Para Marinos » à droite,
// puis barre de navigation bleue pleine largeur avec l'écusson circulaire débordant à gauche.
export default function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const title = useSiteTitle();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  const isLinkActive = (to: string) => {
    if (to.includes('#')) {
      return `${location.pathname}${location.hash}` === to;
    }
    return location.pathname === to && !location.hash;
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 shadow-sm">
      {/* Barre blanche supérieure */}
      <div className="bg-white dark:bg-[#07172b]">
        <div className="container-app max-w-6xl flex items-center justify-end h-11 gap-4">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#4a8fd6] hover:text-[#104e96] dark:text-sky-300 transition-colors"
          >
            Cursos Para Marinos
            <Globe className="w-4 h-4 opacity-80" />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded text-slate-400 hover:text-[#104e96] dark:text-slate-300"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Barre de navigation bleue */}
      <div className="bg-[#104e96] dark:bg-[#0c3c75]">
        <div className="container-app max-w-6xl relative flex items-center justify-end lg:justify-start h-14 lg:pl-40">
          <Link
            to="/"
            className="absolute left-3 sm:left-5 lg:left-2 -top-9 lg:-top-11 w-24 h-24 lg:w-[8.25rem] lg:h-[8.25rem] flex items-center justify-center z-10"
            aria-label={`${title}, home`}
          >
            <LogoMark className="w-full h-full object-contain scale-105 drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]" />
          </Link>

          <nav className="hidden lg:flex items-stretch h-full">
            {links.map((l) => {
              const active = isLinkActive(l.to);
              return (
                <div key={l.to} className="relative group flex items-stretch border-r border-white/20 first:border-l">
                  <Link
                    to={l.to}
                    className={`flex items-center px-4 xl:px-5 text-[14px] xl:text-[15px] font-medium text-white transition-colors whitespace-nowrap ${
                      active ? 'bg-[#1d63b8]' : 'group-hover:bg-[#0d3d7a] hover:bg-[#0d3d7a]'
                    }`}
                  >
                    {l.label}
                  </Link>

                  {l.children && (
                    <div
                      className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-all duration-150 absolute top-full left-0 min-w-full bg-[#104687] dark:bg-[#092e5c] shadow-lg z-30 divide-y divide-white/15"
                    >
                      {l.children.map((sub) => (
                        <Link
                          key={sub.label}
                          to={sub.to}
                          className="block px-4 py-3 text-[13.5px] text-white/95 hover:text-white hover:bg-[#1959a8] transition-colors whitespace-nowrap"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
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
        <div className="lg:hidden bg-[#0c3c75] shadow-xl">
          <nav className="container-app py-3 flex flex-col">
            {links.map((l) => {
              const active = isLinkActive(l.to);
              return (
                <div key={l.to} className="border-b border-white/10">
                  <Link
                    to={l.to}
                    className={`block px-4 py-3 text-sm text-white ${active ? 'bg-[#1d63b8]' : ''}`}
                  >
                    {l.label}
                  </Link>
                  {l.children && (
                    <div className="bg-[#092e5c]/70">
                      {l.children.map((sub) => (
                        <Link
                          key={sub.label}
                          to={sub.to}
                          className="block pl-8 pr-4 py-2 text-xs text-sky-100 hover:text-white border-t border-white/10"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
