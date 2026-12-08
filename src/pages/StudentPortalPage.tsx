import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  getStudentAccessByToken,
  loginStudentWithoutToken,
  verifyStudentCredentials,
} from '@/lib/student-access-data';
import { loadCoursePedagogicalContent } from '@/lib/pedagogy-data';
import type { StudentAccessPublic } from '@/types/student-access';
import type { CoursePedagogicalContent } from '@/types/pedagogy';
import { formatDays, formatHours } from '@/lib/format';
import { SITE } from '@/config/site';

/** Emblème « SCMS MARINE TRAINING CENTER » (livre ouvert + phare maritime). */
function ScmsLogo() {
  return (
    <div className="flex flex-col items-center select-none" aria-hidden="true">
      <svg viewBox="0 0 240 125" className="w-48 h-auto">
        {/* Pages grises et bleu ciel du livre ouvert */}
        <path d="M18 32 Q68 38 112 72 Q72 60 22 62 Z" fill="#9ca3af" opacity="0.7" />
        <path d="M222 32 Q172 38 128 72 Q168 60 218 62 Z" fill="#9ca3af" opacity="0.7" />
        <path d="M28 24 Q74 34 114 70 Q78 48 34 46 Z" fill="#18b4f0" />
        <path d="M212 24 Q166 34 126 70 Q162 48 206 46 Z" fill="#18b4f0" />
        <path d="M46 14 Q86 28 116 68 Q88 38 56 32 Z" fill="#b4bac2" />
        <path d="M194 14 Q154 28 124 68 Q152 38 184 32 Z" fill="#b4bac2" />

        {/* Cercle central bleu marine avec phare et vague */}
        <circle cx="120" cy="40" r="32" fill="#ffffff" stroke="#083b5c" strokeWidth="2.5" />
        <path d="M115 22 L125 22 L128 52 L112 52 Z" fill="#083b5c" />
        <rect x="114" y="16" width="12" height="5" rx="1" fill="#083b5c" />
        <polygon points="120,9 113,16 127,16" fill="#083b5c" />
        {/* Faisceaux */}
        <polygon points="113,18 95,12 95,24" fill="#18b4f0" opacity="0.55" />
        <polygon points="127,18 145,12 145,24" fill="#18b4f0" opacity="0.55" />
        {/* Bandes du phare */}
        <rect x="114.5" y="29" width="11" height="4" fill="#ffffff" />
        <rect x="113.5" y="38" width="13" height="4" fill="#ffffff" />
        {/* Vagues */}
        <path d="M95 54 Q108 46 120 54 T145 54" fill="none" stroke="#083b5c" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M98 61 Q110 54 122 61 T142 61" fill="none" stroke="#18b4f0" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="text-center -mt-2">
        <div className="text-[36px] leading-none font-extrabold tracking-tight text-[#15b6f3]">
          SCMS
        </div>
        <div className="text-[11px] font-extrabold tracking-[0.08em] text-[#083b5c] uppercase mt-0.5">
          MARINE TRAINING CENTER
        </div>
      </div>
    </div>
  );
}

const AUTH_PREFIX = 'scms_portal_auth_';
const LAST_SESSION_KEY = 'scms_portal_last_session';

function clearSavedSession(token?: string) {
  try {
    sessionStorage.removeItem(LAST_SESSION_KEY);
    localStorage.removeItem(LAST_SESSION_KEY);
    if (token) {
      sessionStorage.removeItem(`${AUTH_PREFIX}${token}`);
      localStorage.removeItem(`${AUTH_PREFIX}${token}`);
    }
  } catch {
    // sans conséquence
  }
}

function savePortalSession(record: StudentAccessRecord, remember: boolean) {
  const marker = record.password_hash || 'open';
  const payload = JSON.stringify({ token: record.token, marker });
  try {
    sessionStorage.setItem(`${AUTH_PREFIX}${record.token}`, marker);
    sessionStorage.setItem(LAST_SESSION_KEY, payload);
    if (remember) {
      localStorage.setItem(`${AUTH_PREFIX}${record.token}`, marker);
      localStorage.setItem(LAST_SESSION_KEY, payload);
    } else {
      localStorage.removeItem(`${AUTH_PREFIX}${record.token}`);
      localStorage.removeItem(LAST_SESSION_KEY);
    }
  } catch {
    // sans conséquence
  }
}

export default function StudentPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [access, setAccess] = useState<StudentAccessRecord | null>(null);
  const [authenticated, setAuthenticated] = useState(false);

  // Formulaire de connexion SCMS
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [courseContent, setCourseContent] = useState<CoursePedagogicalContent | null>(null);
  const [completedChapters, setCompletedChapters] = useState<Set<string>>(new Set());
  const [activeModuleIdx, setActiveModuleIdx] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    document.head.appendChild(meta);
    const prevTitle = document.title;
    document.title = 'SCMS Marine Training Center';
    return () => {
      meta.remove();
      document.title = prevTitle;
    };
  }, []);

  // 1. Chargement de l'autorisation d'accès (avec jeton dans l'URL ou session mémorisée sur scms.*)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!token) {
          const rawSaved =
            localStorage.getItem(LAST_SESSION_KEY) || sessionStorage.getItem(LAST_SESSION_KEY);
          if (rawSaved) {
            try {
              const parsed = JSON.parse(rawSaved) as { token?: string; marker?: string };
              if (parsed.token) {
                const record = await getStudentAccessByToken(parsed.token);
                if (!active) return;
                const expectedMarker = record?.password_hash || 'open';
                if (record && record.status === 'active' && parsed.marker === expectedMarker) {
                  setAccess(record);
                  if (record.assigned_course_ids.length > 0) {
                    setSelectedCourseId(record.assigned_course_ids[0]);
                  }
                  setAuthenticated(true);
                } else {
                  clearSavedSession(parsed.token);
                }
              }
            } catch {
              clearSavedSession();
            }
          }
          if (active) setLoading(false);
          return;
        }

        const record = await getStudentAccessByToken(token);
        if (!active) return;
        if (!record) {
          setError('This access link is invalid or does not exist.');
        } else if (record.status === 'revoked') {
          setError('This access has been revoked by the administration.');
        } else if (record.status === 'expired') {
          setError('This access has expired.');
        } else {
          setAccess(record);
          if (record.assigned_course_ids.length > 0) {
            setSelectedCourseId(record.assigned_course_ids[0]);
          }
          const expectedMarker = record.password_hash || 'open';
          const savedLocal = localStorage.getItem(`${AUTH_PREFIX}${record.token}`);
          const savedSession = sessionStorage.getItem(`${AUTH_PREFIX}${record.token}`);
          if (savedLocal === expectedMarker || savedSession === expectedMarker) {
            setAuthenticated(true);
          }
        }
      } catch (e) {
        if (active && token) {
          setError(e instanceof Error ? e.message : 'Unable to verify your access. Please try again.');
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [token]);

  // 2. Chargement du contenu pédagogique du cours sélectionné (uniquement après connexion)
  const loadContent = useCallback(async (cId: string) => {
    if (!cId) return;
    setContentLoading(true);
    try {
      const data = await loadCoursePedagogicalContent(cId);
      setCourseContent(data);
      setActiveModuleIdx(0);
    } catch {
      setCourseContent(null);
    }
    setContentLoading(false);
  }, []);

  useEffect(() => {
    if (authenticated && selectedCourseId) {
      loadContent(selectedCourseId);
    }
  }, [authenticated, selectedCourseId, loadContent]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setCheckingAuth(true);
    setAuthError(null);
    try {
      if (access) {
        const ok = await verifyStudentCredentials(access, username, password);
        if (!ok) {
          setAuthError('Invalid username or password.');
        } else {
          savePortalSession(access, rememberMe);
          setAuthenticated(true);
        }
      } else {
        const res = await loginStudentWithoutToken(username, password);
        if ('error' in res) {
          setAuthError(res.error);
        } else {
          setAccess(res.record);
          if (res.record.assigned_course_ids.length > 0) {
            setSelectedCourseId(res.record.assigned_course_ids[0]);
          }
          savePortalSession(res.record, rememberMe);
          setAuthenticated(true);
        }
      }
    } catch {
      setAuthError('Verification is currently unavailable. Please try again.');
    }
    setCheckingAuth(false);
  };

  const handleLogout = () => {
    clearSavedSession(access?.token);
    if (!token) {
      setAccess(null);
      setSelectedCourseId('');
    }
    setAuthenticated(false);
    setPassword('');
  };

  // Suivi de progression locale de l'étudiant
  const toggleChapterDone = (chapId: string) => {
    setCompletedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapId)) next.delete(chapId);
      else next.add(chapId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-[#3b8cc4] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Verifying your secure access…
          </p>
        </div>
      </div>
    );
  }

  // Écran d'erreur ou accès révoqué/invalide
  if (error || (Boolean(token) && !access)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-16">
        <div className="max-w-lg w-full p-8 text-center bg-white border border-red-200 shadow-xl rounded-2xl space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Access Denied
          </h1>
          <p className="text-sm text-slate-600">
            {error || 'This link does not grant access to any course.'}
          </p>
          <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500 border border-slate-200">
            If you are enrolled in a course and believe this is an error, please contact the administration
            {SITE.phone ? ':' : '.'}
            {SITE.phone && (
              <a href={`tel:${SITE.phone.replace(/\s/g, '')}`} className="block text-[#1b64b8] font-semibold mt-1">
                {SITE.phone}
              </a>
            )}
          </div>
          <Link to="/" className="btn-secondary inline-block mt-4 text-xs">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  // Écran de connexion SCMS (avant accès aux cours)
  if (!authenticated || !access) {
    return (
      <div className="min-h-screen flex flex-col md:flex-row bg-white">
        {/* Colonne gauche blanche : logo, adresse, formulaire et mentions légales */}
        <div className="w-full md:w-[410px] lg:w-[430px] min-h-screen bg-white text-slate-700 flex flex-col justify-between px-8 py-8 shrink-0">
          <div className="space-y-6">
            <ScmsLogo />

            <div className="text-center space-y-2">
              <h1 className="text-xl font-bold text-slate-700 leading-snug">
                SCMS Marine
                <br />
                Training Center
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unit 317, B-Wing, Shree Nand Dham
                <br />
                Plot No. 59, Sector 11,
                <br />
                CBD Belapur, Navi Mumbai, PIN- 400614
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 pt-2">
              <div>
                <label htmlFor="scms-user" className="block text-xs text-slate-600 mb-1">
                  Username
                </label>
                <input
                  id="scms-user"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-10 px-3 bg-[#cfd9e3] border border-[#9aa8b8] rounded-[2px] text-sm text-slate-900 focus:outline-none focus:border-[#3b8cc4]"
                />
              </div>

              <div>
                <label htmlFor="scms-pass" className="block text-xs text-slate-600 mb-1">
                  Password
                </label>
                <input
                  id="scms-pass"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 bg-[#cfd9e3] border border-[#9aa8b8] rounded-[2px] text-sm text-slate-900 focus:outline-none focus:border-[#3b8cc4]"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-[2px]">
                  {authError}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 accent-[#1d4ed8]"
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="submit"
                  disabled={checkingAuth}
                  className="px-6 py-2 bg-[#3b8cc4] hover:bg-[#2f7bb0] text-white text-sm font-medium rounded-[2px] transition-colors disabled:opacity-60"
                >
                  {checkingAuth ? '...' : 'Log In'}
                </button>
              </div>
            </form>
          </div>

          <p className="pt-8 text-[11px] leading-snug text-slate-600">
            This software is intended solely for the use of Panama Maritime Training Services, Inc. and InterMaritime
            Training Services, Inc. personnel as administrators may deem appropriate. It is the intellectual property
            of Panama Maritime Training Services Inc. All rights reserved © 2015 - 2026.
          </p>
        </div>

        {/* Colonne droite vert-olive */}
        <div className="hidden md:flex flex-1 min-h-screen bg-[#c6c92c] p-12 items-start">
          <h2 className="text-2xl lg:text-3xl font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
            SCMS Marine Training Center
          </h2>
        </div>
      </div>
    );
  }

  // Calcul du taux global de complétion
  const allChapters = courseContent ? courseContent.modules.flatMap((m) => m.chapters) : [];
  const progressPercent = allChapters.length > 0
    ? Math.round((completedChapters.size / allChapters.length) * 100)
    : 0;

  return (
    <div className="py-8 pb-16 bg-slate-50 dark:bg-[#071326] min-h-screen text-slate-800 dark:text-slate-100 transition-colors">
      <div className="container-app space-y-8">
        {/* ─── BANDEAU SUPÉRIEUR APPRENANT ─── */}
        <div className="bg-gradient-to-r from-[#0d2a4d] to-[#1b64b8] text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-sky-800/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-white/10">
                <GraduationCap className="w-4 h-4" /> SCMS Marine Training Center · Student Portal
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome, {access.student_name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-sky-100">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> {access.student_email}
                </span>
                {access.student_code && (
                  <span className="flex items-center gap-1.5 bg-black/20 px-2.5 py-0.5 rounded font-mono font-bold text-sky-200">
                    ID: {access.student_code}
                  </span>
                )}
                {access.registration_ref && (
                  <span className="flex items-center gap-1.5 bg-black/20 px-2.5 py-0.5 rounded font-mono font-bold text-amber-300">
                    File: {access.registration_ref}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> Verified official access
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="bg-[#08182d]/70 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center min-w-[170px]">
                <span className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold block">
                  Courses assigned
                </span>
                <span className="text-3xl font-extrabold text-[#e1b936]">
                  {access.assigned_courses.length}
                </span>
                <span className="text-[11px] text-sky-200 block mt-0.5">
                  in your programme
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition-colors"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" /> Log Out
              </button>
            </div>
          </div>
        </div>

        {/* ─── SÉLECTION DES FORMATIONS AUTORISÉES ─── */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1b64b8] dark:text-sky-400" /> Your courses:
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {access.assigned_courses.map((course) => {
              const isSelected = course.course_id === selectedCourseId;
              return (
                <button
                  key={course.course_id}
                  onClick={() => setSelectedCourseId(course.course_id)}
                  className={`text-left p-5 rounded-2xl border transition-all relative overflow-hidden ${
                    isSelected
                      ? 'bg-white dark:bg-[#112240] border-[#1b64b8] dark:border-[#e1b936] shadow-md ring-2 ring-[#1b64b8]/20 dark:ring-[#e1b936]/20'
                      : 'bg-white/80 dark:bg-[#0c1c33] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-0 right-0 w-2.5 h-full bg-[#1b64b8] dark:bg-[#e1b936]" />
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    {course.imo_number && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-[#1b64b8] dark:text-sky-300">
                        IMO {course.imo_number}
                      </span>
                    )}
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {course.category}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug line-clamp-2">
                    {course.course_name}
                  </h3>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-sky-500" />
                      {course.duration_hours ? formatHours(course.duration_hours) : `${course.total_calibrated_hours}h`}
                    </span>
                    {course.duration_days && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-500" />
                        {formatDays(course.duration_days)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── CONTENU PÉDAGOGIQUE DU COURS SÉLECTIONNÉ ─── */}
        {contentLoading ? (
          <div className="bg-white dark:bg-[#112240] p-12 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
            <div className="w-8 h-8 border-4 border-[#1b64b8] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-600 dark:text-slate-300">Loading course modules…</p>
          </div>
        ) : !courseContent ? (
          <div className="bg-white dark:bg-[#112240] p-10 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Content being finalised
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              PMTS instructors are completing the final review of this course. It will be available to you very soon.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Barre de synthèse & Progression */}
            <div className="bg-white dark:bg-[#112240] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1b64b8] dark:text-sky-400">
                    {courseContent.regulatory_framework}
                  </span>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {courseContent.course_name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Structured in {courseContent.modules.length} modules · {courseContent.total_calibrated_hours} certified learning hours
                  </p>
                </div>

                {/* Progression */}
                <div className="sm:text-right min-w-[180px]">
                  <div className="flex justify-between sm:justify-end gap-3 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    <span>Course progress:</span>
                    <span className="text-[#1b64b8] dark:text-[#e1b936]">{progressPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-[#08182d] h-2.5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                    <div
                      className="bg-gradient-to-r from-[#1b64b8] to-emerald-500 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Objectifs généraux */}
              {courseContent.general_objectives.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    Competences &amp; operational objectives:
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                    {courseContent.general_objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Navigation par onglets de modules */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {courseContent.modules.map((m, idx) => {
                const isActive = idx === activeModuleIdx;
                const modChapters = m.chapters;
                const doneInMod = modChapters.filter((c) => completedChapters.has(c.id)).length;
                const isModDone = modChapters.length > 0 && doneInMod === modChapters.length;

                return (
                  <button
                    key={m.id}
                    onClick={() => setActiveModuleIdx(idx)}
                    className={`px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 ${
                      isActive
                        ? 'bg-[#1b64b8] text-white border-[#1b64b8] shadow-md dark:bg-[#e1b936] dark:text-[#08182d] dark:border-[#e1b936]'
                        : 'bg-white dark:bg-[#112240] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {isModDone ? (
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <span className="w-4 h-4 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center text-[10px]">
                        {m.module_number}
                      </span>
                    )}
                    <span>{m.title.replace(/^Module \d+\s*:\s*/, '')}</span>
                    <span className="text-[10px] opacity-75">({m.duration_hours}h)</span>
                  </button>
                );
              })}
            </div>

            {/* Contenu textuel détaillé du module actif */}
            {courseContent.modules[activeModuleIdx] && (
              <div className="bg-white dark:bg-[#112240] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <span className="text-xs font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider">
                        Module {courseContent.modules[activeModuleIdx].module_number}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {courseContent.modules[activeModuleIdx].title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                        {courseContent.modules[activeModuleIdx].description}
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#1b64b8] dark:text-sky-300 border border-sky-100 dark:border-sky-900 whitespace-nowrap">
                      {courseContent.modules[activeModuleIdx].duration_hours} study hours
                    </span>
                  </div>
                </div>

                {/* Chapitres du module */}
                <div className="space-y-6">
                  {courseContent.modules[activeModuleIdx].chapters.map((chap, cIdx) => {
                    const isDone = completedChapters.has(chap.id);

                    return (
                      <div
                        key={chap.id}
                        className={`p-6 rounded-2xl border transition-all ${
                          isDone
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40'
                            : 'bg-slate-50/70 dark:bg-[#0c1c33] border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#1b64b8] dark:bg-[#e1b936] text-white dark:text-[#08182d] text-xs font-bold">
                              {cIdx + 1}
                            </span>
                            {chap.title}
                          </h4>

                          <div className="flex items-center gap-4">
                            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-sky-500" />
                              {chap.duration_minutes} min read
                            </span>

                            <button
                              onClick={() => toggleChapterDone(chap.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                isDone
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-white dark:bg-[#08182d] text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:border-emerald-500'
                              }`}
                            >
                              <CheckCircle className="w-4 h-4" />
                              {isDone ? 'Completed' : 'Mark as read'}
                            </button>
                          </div>
                        </div>

                        {/* Corps textuel complet du chapitre */}
                        <div className="prose prose-slate dark:prose-invert max-w-none text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-white dark:bg-[#08182d] p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                          {chap.content}
                        </div>

                        {/* Points clés à retenir */}
                        {chap.key_takeaways.length > 0 && (
                          <div className="mt-4 p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40">
                            <span className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider block mb-1.5">
                              Key points &amp; regulatory references:
                            </span>
                            <ul className="list-disc list-inside space-y-1 text-xs text-slate-800 dark:text-slate-200">
                              {chap.key_takeaways.map((pt, pIdx) => (
                                <li key={pIdx}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Synthèse du module */}
                <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/40 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between gap-4">
                  <span>{courseContent.modules[activeModuleIdx].summary}</span>
                  {activeModuleIdx < courseContent.modules.length - 1 && (
                    <button
                      onClick={() => setActiveModuleIdx((i) => i + 1)}
                      className="inline-flex items-center gap-1 btn-primary text-xs !py-1.5 !px-3 flex-shrink-0"
                    >
                      Next module <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
