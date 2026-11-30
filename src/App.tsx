import { lazy, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { CERTIFICATE_HOST, MAIN_SITE_URL } from '@/config/site';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import Layout from '@/components/Layout';
import HomePage from '@/pages/HomePage';
import CoursesPage from '@/pages/CoursesPage';
import CourseDetailPage from '@/pages/CourseDetailPage';
import CertificatePage from '@/pages/CertificatePage';
import VolunteersPage from '@/pages/VolunteersPage';
import RegistrationPage from '@/pages/RegistrationPage';
import AboutPage from '@/pages/AboutPage';
import ContactPage from '@/pages/ContactPage';
import StudentPortalPage from '@/pages/StudentPortalPage';

// Espace d'administration : chargé à part, le site public n'en paie pas le poids.
const AdminApp = lazy(() => import('@/pages/admin/AdminApp'));

// Anciennes adresses en français : les liens déjà partagés (WhatsApp, e-mails...) continuent de fonctionner.
function RedirectTo({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function RedirectToCourse() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/courses/${id}`} replace />;
}

// Sur verify.p-mts.online, seules les pages de certificat existent : le reste renvoie au site principal.
function OnCertificateHost({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const leave = window.location.hostname === CERTIFICATE_HOST && !pathname.startsWith('/certificate/');
  useEffect(() => {
    if (leave) window.location.replace(MAIN_SITE_URL);
  }, [leave]);
  return leave ? null : <>{children}</>;
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <OnCertificateHost>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<div className="min-h-screen bg-[#0b1b30]" />}>
                <AdminApp />
              </Suspense>
            }
          />
          {/* Lien personnel d'un certificat : page seule, hors de la mise en page du site. */}
          <Route path="/certificate/:token" element={<CertificatePage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />
            <Route path="/register" element={<RegistrationPage />} />
            {/* Recherche publique retirée (2026-11-30) : chaque certificat a son lien personnel. */}
            <Route path="/verification" element={<Navigate to="/" replace />} />
            <Route path="/volunteers" element={<VolunteersPage />} />
            <Route path="/learn/:token" element={<StudentPortalPage />} />
            <Route path="/etudiant/:token" element={<StudentPortalPage />} />
            <Route path="/a-propos" element={<RedirectTo to="/about" />} />
            <Route path="/formations" element={<RedirectTo to="/courses" />} />
            <Route path="/formations/:id" element={<RedirectToCourse />} />
            <Route path="/inscription" element={<RedirectTo to="/register" />} />
            <Route path="/volontaires" element={<RedirectTo to="/volunteers" />} />
            <Route path="*" element={<HomePage />} />
          </Route>
        </Routes>
        </OnCertificateHost>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
