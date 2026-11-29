import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { getStudentAccessByToken } from '@/lib/student-access-data';
import { loadCoursePedagogicalContent } from '@/lib/pedagogy-data';
import type { StudentAccessRecord } from '@/types/student-access';
import type { CoursePedagogicalContent } from '@/types/pedagogy';
import { formatDays, formatHours } from '@/lib/format';
import { SITE } from '@/config/site';

export default function StudentPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [access, setAccess] = useState<StudentAccessRecord | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [courseContent, setCourseContent] = useState<CoursePedagogicalContent | null>(null);
  const [completedChapters, setCompletedChapters] = useState<Set<string>>(new Set());
  const [activeModuleIdx, setActiveModuleIdx] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Chargement de l'autorisation d'accès par le token
  useEffect(() => {
    if (!token) {
      setError('Jeton d’accès manquant dans l’adresse.');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const record = await getStudentAccessByToken(token);
        if (!record) {
          setError('Ce lien d’accès est invalide ou n’existe pas.');
        } else if (record.status === 'revoked') {
          setError('Cet accès a été révoqué par l’administration.');
        } else if (record.status === 'expired') {
          setError('La durée de validité de cet accès a expiré.');
        } else {
          setAccess(record);
          if (record.assigned_course_ids.length > 0) {
            setSelectedCourseId(record.assigned_course_ids[0]);
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur lors de la validation de votre accès.');
      }
      setLoading(false);
    })();
  }, [token]);

  // 2. Chargement du contenu pédagogique du cours sélectionné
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
    if (selectedCourseId) {
      loadContent(selectedCourseId);
    }
  }, [selectedCourseId, loadContent]);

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
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 dark:bg-[#071326] px-4">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-[#1b64b8] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Vérification de vos accès de formation sécurisés...
          </p>
        </div>
      </div>
    );
  }

  // Écran d'erreur ou accès révoqué/invalide
  if (error || !access) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 dark:bg-[#071326] px-4 py-16">
        <div className="card max-w-lg w-full p-8 text-center bg-white dark:bg-[#112240] border border-red-200 dark:border-red-900/50 shadow-xl rounded-2xl space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Accès non autorisé ou restreint
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {error || 'Ce lien d’accès ne permet pas de consulter les formations.'}
          </p>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#08182d] text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
            Si vous êtes inscrit à une formation PMTS et que vous pensez qu’il s’agit d’une erreur, veuillez contacter l’administration
            {SITE.phone ? ' au :' : '.'}
            {SITE.phone && (
              <a href={`tel:${SITE.phone.replace(/\s/g, '')}`} className="block text-[#1b64b8] dark:text-sky-400 font-semibold mt-1">
                {SITE.phone}
              </a>
            )}
          </div>
          <Link to="/" className="btn-secondary inline-block mt-4 text-xs">
            Retour à l’accueil
          </Link>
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
    <div className="pt-20 pb-16 bg-slate-50 dark:bg-[#071326] min-h-screen text-slate-800 dark:text-slate-100 transition-colors">
      <div className="container-app space-y-8">
        {/* ─── BANDEAU SUPÉRIEUR APPRENANT ─── */}
        <div className="bg-gradient-to-r from-[#0d2a4d] to-[#1b64b8] text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-sky-800/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-white/10">
                <GraduationCap className="w-4 h-4" /> Espace de Formation Certifiante PMTS
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Bienvenue, {access.student_name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-sky-100">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> {access.student_email}
                </span>
                {access.registration_ref && (
                  <span className="flex items-center gap-1.5 bg-black/20 px-2.5 py-0.5 rounded font-mono font-bold text-amber-300">
                    Dossier : {access.registration_ref}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> Accès officiel vérifié
                </span>
              </div>
            </div>

            {/* Carte résumé des cours autorisés */}
            <div className="bg-[#08182d]/70 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center min-w-[200px]">
              <span className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold block">
                Formations autorisées
              </span>
              <span className="text-3xl font-extrabold text-[#e1b936]">
                {access.assigned_courses.length}
              </span>
              <span className="text-[11px] text-sky-200 block mt-0.5">
                au programme de votre cursus
              </span>
            </div>
          </div>
        </div>

        {/* ─── SÉLECTION DES FORMATIONS AUTORISÉES ─── */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1b64b8] dark:text-sky-400" /> Vos formations au programme :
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
            <p className="text-sm text-slate-600 dark:text-slate-300">Chargement des modules du cours...</p>
          </div>
        ) : !courseContent ? (
          <div className="bg-white dark:bg-[#112240] p-10 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Contenu en cours de finalisation
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              L’équipe d’instructeurs de PMTS procède aux dernières validations pédagogiques de cette formation. Vous y aurez accès très prochainement.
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
                    Programme structuré en {courseContent.modules.length} modules · {courseContent.total_calibrated_hours} heures d’enseignement certifiantes
                  </p>
                </div>

                {/* Progression */}
                <div className="sm:text-right min-w-[180px]">
                  <div className="flex justify-between sm:justify-end gap-3 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    <span>Progression du cours :</span>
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
                    Compétences & Objectifs Opérationnels :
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
                      {courseContent.modules[activeModuleIdx].duration_hours} heures d’étude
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
                              {chap.duration_minutes} min de lecture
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
                              {isDone ? 'Terminé' : 'Marquer comme lu'}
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
                              Points Clés & Réf. Réglementaires :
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
                      Module suivant <ChevronRight className="w-3.5 h-3.5" />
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
