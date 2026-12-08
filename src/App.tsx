import { lazy, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { CERTIFICATE_HOST, MAIN_SITE_URL, SCMS_HOST } from '@/config/site';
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
import PmaResolutionPage from '@/pages/PmaResolutionPage';
import IsoCertificationPage from '@/pages/IsoCertificationPage';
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
  const isScmsHost =
    typeof window !== 'undefined' && window.location.hostname === SCMS_HOST;

  return (
    <ThemeProvider>
      <BrowserRouter>
        <OnCertificateHost>
        <Routes>
          {/* Lien personnel d'un certificat : page seule, hors de la mise en page du site. */}
          <Route path="/certificate/:token" element={<CertificatePage />} />
          {/* Portail cours étudiant SCMS : page seule (écran de connexion puis cours attribués). */}
          <Route path="/scms" element={<StudentPortalPage />} />
          <Route path="/learn" element={<StudentPortalPage />} />
          <Route path="/learn/:token" element={<StudentPortalPage />} />
          <Route path="/etudiant/:token" element={<StudentPortalPage />} />
          {isScmsHost ? (
            <>
              <Route path="/" element={<StudentPortalPage />} />
              <Route path="*" element={<StudentPortalPage />} />
            </>
          ) : (
            <>
              <Route
                path="/admin/*"
                element={
                  <Suspense fallback={<div className="min-h-screen bg-[#0b1b30]" />}>
                    <AdminApp />
                  </Suspense>
                }
              />
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/pma-resolution" element={<PmaResolutionPage />} />
                <Route path="/iso-certification" element={<IsoCertificationPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:id" element={<CourseDetailPage />} />
                <Route path="/register" element={<RegistrationPage />} />
                {/* Recherche publique retirée (2026-11-30) : chaque certificat a son lien personnel. */}
                <Route path="/verification" element={<Navigate to="/" replace />} />
                <Route path="/volunteers" element={<VolunteersPage />} />
                <Route path="/a-propos" element={<RedirectTo to="/about" />} />
                <Route path="/formations" element={<RedirectTo to="/courses" />} />
                <Route path="/formations/:id" element={<RedirectToCourse />} />
                <Route path="/inscription" element={<RedirectTo to="/register" />} />
                <Route path="/volontaires" element={<RedirectTo to="/volunteers" />} />
                <Route path="*" element={<HomePage />} />
              </Route>
            </>
          )}
        </Routes>
        </OnCertificateHost>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
