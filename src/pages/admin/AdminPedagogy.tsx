import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Layers,
  Plus,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { loadAdminCatalog } from '@/lib/admin-data';
import { formatDays, formatHours } from '@/lib/format';
import {
  generateCoursePedagogicalContent,
  regenerateSingleModule,
  calculateCalibratedHours,
} from '@/lib/pedagogy-generator';
import {
  loadCoursePedagogicalContent,
  saveCoursePedagogicalContent,
  listSavedPedagogicalIndex,
} from '@/lib/pedagogy-data';
import type { Course } from '@/types';
import type {
  CourseChapter,
  CourseModule,
  CoursePedagogicalContent,
  PedagogicalStatus,
} from '@/types/pedagogy';
import { ErrorBox, Lbl, NoticeBox } from '@/pages/admin/ui';
import { inputCls } from '@/pages/admin/ui-helpers';

export default function AdminPedagogy({ email }: { email: string }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [savedIndex, setSavedIndex] = useState<
    Record<string, { status: string; updated_at: string; version: number; module_count: number }>
  >({});
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [content, setContent] = useState<CoursePedagogicalContent | null>(null);
  const [initialContentJson, setInitialContentJson] = useState<string>('');
  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 1. Chargement initial du catalogue et de l'index des cours déjà générés
  const init = useCallback(async () => {
    try {
      const [catState, index] = await Promise.all([
        loadAdminCatalog(),
        listSavedPedagogicalIndex(),
      ]);
      setCourses(catState.courses);
      setSavedIndex(index);
      if (catState.courses.length > 0 && !selectedCourseId) {
        setSelectedCourseId(catState.courses[0].id);
      }
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement du catalogue.');
    }
    setLoading(false);
  }, [selectedCourseId]);

  useEffect(() => {
    init();
  }, [init]);

  // 2. Détection du cours actuellement sélectionné
  const currentCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  // 3. Chargement du contenu pédagogique lorsqu'un cours est choisi
  const loadContentForCourse = useCallback(
    async (course: Course) => {
      setLoading(true);
      setError(null);
      setNotice(null);
      try {
        const loaded = await loadCoursePedagogicalContent(course.id);
        if (loaded) {
          setContent(loaded);
          setInitialContentJson(JSON.stringify(loaded));
        } else {
          setContent(null);
          setInitialContentJson('');
        }
        setActiveModuleIndex(0);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Impossible de charger le contenu.');
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    if (currentCourse) {
      loadContentForCourse(currentCourse);
    }
  }, [currentCourse, loadContentForCourse]);

  // Détection des modifications non enregistrées
  const isDirty = useMemo(() => {
    if (!content) return false;
    return JSON.stringify(content) !== initialContentJson;
  }, [content, initialContentJson]);

  // Filtrage du catalogue pour la sélection
  const categories = useMemo(
    () => [...new Set(courses.map((c) => c.category))].sort(),
    [courses]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.imo_number ?? '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [courses, search, categoryFilter]);

  // 4. Génération automatique proportionnelle à la durée exacte
  const handleGenerate = () => {
    if (!currentCourse) return;
    if (content && !window.confirm('Remplacer le contenu existant par une nouvelle génération ?')) {
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const generated = generateCoursePedagogicalContent(currentCourse, email);
      setContent(generated);
      setActiveModuleIndex(0);
      setNotice(
        `Contenu structuré avec succès en ${generated.modules.length} modules, calibré sur ${generated.total_calibrated_hours}h d’apprentissage.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la génération.');
    }
    setGenerating(false);
  };

  // 5. Sauvegarde dans Firestore
  const handleSave = async () => {
    if (!content || !currentCourse) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await saveCoursePedagogicalContent(content, email);
      setInitialContentJson(JSON.stringify(content));
      setNotice(`Contenu pédagogique pour « ${content.course_name} » sauvegardé avec succès dans Firestore.`);
      // Met à jour l'index
      setSavedIndex((prev) => ({
        ...prev,
        [content.course_id]: {
          status: content.status,
          updated_at: new Date().toISOString(),
          version: (content.version || 1) + 1,
          module_count: content.modules.length,
        },
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la sauvegarde dans Firestore.');
    }
    setSaving(false);
  };

  // 6. Régénération ciblée d'un seul module
  const handleRegenerateModule = (moduleIdx: number) => {
    if (!content || !currentCourse) return;
    const target = content.modules[moduleIdx];
    if (!target) return;
    if (!window.confirm(`Régénérer uniquement le « ${target.title} » ?`)) return;

    const refreshed = regenerateSingleModule(
      currentCourse,
      target.module_number,
      target.duration_hours
    );
    const updatedModules = [...content.modules];
    updatedModules[moduleIdx] = refreshed;
    setContent({
      ...content,
      modules: updatedModules,
    });
    setNotice(`Module ${target.module_number} régénéré avec succès.`);
  };

  // 7. Mises à jour manuelles par l'administrateur
  const updateGeneralField = <K extends keyof CoursePedagogicalContent>(
    key: K,
    val: CoursePedagogicalContent[K]
  ) => {
    if (!content) return;
    setContent({ ...content, [key]: val });
  };

  const updateModuleField = (
    moduleIdx: number,
    field: keyof CourseModule,
    val: any
  ) => {
    if (!content) return;
    const nextModules = [...content.modules];
    nextModules[moduleIdx] = { ...nextModules[moduleIdx], [field]: val };
    setContent({ ...content, modules: nextModules });
  };

  const updateChapterField = (
    moduleIdx: number,
    chapterIdx: number,
    field: keyof CourseChapter,
    val: any
  ) => {
    if (!content) return;
    const nextModules = [...content.modules];
    const nextChapters = [...nextModules[moduleIdx].chapters];
    nextChapters[chapterIdx] = { ...nextChapters[chapterIdx], [field]: val };
    nextModules[moduleIdx] = { ...nextModules[moduleIdx], chapters: nextChapters };
    setContent({ ...content, modules: nextModules });
  };

  const addChapter = (moduleIdx: number) => {
    if (!content) return;
    const nextModules = [...content.modules];
    const mod = nextModules[moduleIdx];
    const newChap: CourseChapter = {
      id: crypto.randomUUID(),
      title: `Nouveau Chapitre ${mod.module_number}.${mod.chapters.length + 1}`,
      duration_minutes: 45,
      content: 'Rédigez ici le contenu exhaustif de ce chapitre...',
      key_takeaways: ['Point clé 1', 'Point clé 2'],
    };
    nextModules[moduleIdx] = {
      ...mod,
      chapters: [...mod.chapters, newChap],
    };
    setContent({ ...content, modules: nextModules });
  };

  const deleteChapter = (moduleIdx: number, chapterIdx: number) => {
    if (!content) return;
    if (!window.confirm('Supprimer ce chapitre ?')) return;
    const nextModules = [...content.modules];
    const nextChapters = nextModules[moduleIdx].chapters.filter((_, idx) => idx !== chapterIdx);
    nextModules[moduleIdx] = { ...nextModules[moduleIdx], chapters: nextChapters };
    setContent({ ...content, modules: nextModules });
  };

  const addModule = () => {
    if (!content) return;
    const newModNum = content.modules.length + 1;
    const newMod: CourseModule = {
      id: crypto.randomUUID(),
      module_number: newModNum,
      title: `Module ${newModNum} : Nouveau thème d’apprentissage`,
      description: 'Description pédagogique des compétences développées dans ce module.',
      duration_hours: 4,
      objectives: ['Acquérir les notions fondamentales', 'Appliquer les procédures maritimes'],
      chapters: [
        {
          id: crypto.randomUUID(),
          title: `Chapitre ${newModNum}.1 : Notions fondamentales`,
          duration_minutes: 60,
          content: 'Contenu du cours à rédiger...',
          key_takeaways: ['Notion importante', 'Règle de sécurité'],
        },
      ],
      summary: `Synthèse des acquis pour le module ${newModNum}.`,
    };
    setContent({
      ...content,
      modules: [...content.modules, newMod],
    });
    setActiveModuleIndex(content.modules.length);
  };

  const deleteModule = (moduleIdx: number) => {
    if (!content) return;
    if (!window.confirm(`Supprimer définitivement le Module ${moduleIdx + 1} ?`)) return;
    const nextModules = content.modules
      .filter((_, idx) => idx !== moduleIdx)
      .map((m, idx) => ({ ...m, module_number: idx + 1 }));
    setContent({ ...content, modules: nextModules });
    setActiveModuleIndex(Math.max(0, moduleIdx - 1));
  };

  return (
    <div className="space-y-6">
      {/* ─── BANDEAU SUPÉRIEUR ─── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#08182d] p-6 rounded-2xl border border-[#294769] shadow-md">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e1b936] bg-[#e1b936]/10 px-3 py-1 rounded-full mb-2">
            <BookOpen className="w-3.5 h-3.5" /> Ingénierie & Contenu Pédagogique
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Création & Gestion Pédagogique des Formations
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Générez, calibrez et affinez le contenu textuel complet des cours en fonction de leur durée exacte en jours et heures, avant sauvegarde dans Firestore.
          </p>
        </div>

        {content && (
          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-600 bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <Eye className="w-4 h-4 text-sky-400" />
              {previewMode ? 'Mode Éditeur' : 'Aperçu Apprenant'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-all ${
                isDirty
                  ? 'bg-[#e1b936] text-[#08182d] hover:bg-[#c9a32c] ring-2 ring-[#e1b936]/50 animate-pulse'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Sauvegarde...' : isDirty ? 'Enregistrer les modifications' : 'Sauvegardé'}
            </button>
          </div>
        )}
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {notice && <NoticeBox>{notice}</NoticeBox>}

      {/* ─── 1. SÉLECTEUR DE FORMATION & DÉTECTION DE DURÉE ─── */}
      <div className="bg-[#0e223d] p-5 rounded-2xl border border-[#294769] space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 flex flex-col sm:flex-row gap-3">
            {/* Recherche */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Filtrer par nom ou numéro IMO..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputCls} pl-10 w-full`}
              />
            </div>
            {/* Catégories */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${inputCls} sm:w-56`}
            >
              <option value="all">Toutes les catégories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Menu déroulant de sélection du cours */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Sélectionner la formation à éditer dans le catalogue
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className={`${inputCls} w-full text-base font-medium bg-[#0b1b30] text-amber-300 border-[#294769]`}
          >
            {filteredCourses.map((c) => {
              const hasPedagogy = !!savedIndex[c.id];
              return (
                <option key={c.id} value={c.id}>
                  {hasPedagogy ? '✓ ' : '○ '}
                  {c.name} {c.imo_number ? `(IMO ${c.imo_number})` : ''} — [
                  {c.duration_days ? formatDays(c.duration_days) : 'Durée à définir'}
                  {c.duration_hours ? ` / ${formatHours(c.duration_hours)}` : ''}]
                </option>
              );
            })}
          </select>
        </div>

        {/* Fiche d'identité de la formation sélectionnée avec durées exactes */}
        {currentCourse && (
          <div className="pt-3 border-t border-[#294769]/60 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white">{currentCourse.name}</span>
                {currentCourse.imo_number && (
                  <span className="text-xs px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                    IMO {currentCourse.imo_number}
                  </span>
                )}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {currentCourse.category}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Identifiant unique : <code className="text-slate-300 font-mono">{currentCourse.id}</code>
              </p>
            </div>

            {/* Badges de durée exacte extraits de la formation */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#08182d] px-3 py-1.5 rounded-lg border border-[#294769]">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span className="text-xs text-slate-300">Durée en jours :</span>
                <span className="text-xs font-bold text-white">
                  {currentCourse.duration_days !== null
                    ? formatDays(currentCourse.duration_days)
                    : 'Non spécifié'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#08182d] px-3 py-1.5 rounded-lg border border-[#294769]">
                <Clock className="w-4 h-4 text-sky-400" />
                <span className="text-xs text-slate-300">Durée en heures :</span>
                <span className="text-xs font-bold text-white">
                  {currentCourse.duration_hours !== null
                    ? formatHours(currentCourse.duration_hours)
                    : 'Non spécifié'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-amber-400/10 px-3 py-1.5 rounded-lg border border-amber-400/30">
                <Sparkles className="w-4 h-4 text-[#e1b936]" />
                <span className="text-xs text-amber-200">Volume calibré :</span>
                <span className="text-xs font-bold text-[#e1b936]">
                  {calculateCalibratedHours(currentCourse)} heures réelles
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── 2. ÉTAT DU CONTENU OU BOUTON DE GÉNÉRATION ─── */}
      {!content ? (
        <div className="bg-[#0e223d] p-10 rounded-2xl border border-dashed border-[#294769] text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-400/10 text-[#e1b936] mx-auto flex items-center justify-center">
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              Aucun contenu pédagogique structuré pour cette formation
            </h3>
            <p className="text-sm text-slate-300 max-w-lg mx-auto mt-1">
              Générez instantanément le cursus complet découpé en modules et chapitres proportionnels à la durée exacte de{' '}
              <strong className="text-white">
                {currentCourse ? calculateCalibratedHours(currentCourse) : 0} heures
              </strong>{' '}
              selon les directives maritimes.
            </p>
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 btn-primary px-6 py-3 text-base font-bold shadow-lg"
          >
            <Sparkles className="w-5 h-5" />
            {generating ? 'Génération du programme...' : 'Générer le contenu pédagogique complet'}
          </button>
        </div>
      ) : previewMode ? (
        /* ─── APERÇU APPRENANT (Rendu complet) ─── */
        <div className="bg-[#08182d] p-8 rounded-2xl border border-[#294769] space-y-8">
          <div className="border-b border-[#294769] pb-6">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
              {content.regulatory_framework}
            </span>
            <h2 className="text-3xl font-bold text-white mt-1">{content.course_name}</h2>
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-300">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-400" /> {content.total_calibrated_hours}h de formation
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" /> {content.modules.length} modules
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Statut : {content.status}
              </span>
            </div>
          </div>

          {/* Objectifs généraux */}
          <div className="bg-[#0e223d] p-5 rounded-xl border border-[#294769] space-y-2">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Objectifs opérationnels du cours</h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-slate-200">
              {content.general_objectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>

          {/* Liste des modules */}
          <div className="space-y-6">
            {content.modules.map((m) => (
              <div key={m.id} className="bg-[#0e223d] p-6 rounded-xl border border-[#294769] space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="text-xs font-bold text-amber-400">MODULE {m.module_number}</span>
                    <h3 className="text-xl font-bold text-white">{m.title}</h3>
                    <p className="text-sm text-slate-300 mt-1">{m.description}</p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 bg-[#08182d] rounded-lg text-slate-200 border border-[#294769] whitespace-nowrap">
                    {m.duration_hours} heures
                  </span>
                </div>

                <div className="space-y-4 pt-2">
                  {m.chapters.map((chap) => (
                    <div key={chap.id} className="bg-[#08182d] p-4 rounded-lg border border-[#294769]/60 space-y-2">
                      <div className="flex justify-between items-center text-sm font-semibold text-white">
                        <span>{chap.title}</span>
                        <span className="text-xs text-slate-400">{chap.duration_minutes} min</span>
                      </div>
                      <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                        {chap.content}
                      </p>
                      {chap.key_takeaways.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-[#294769]/40">
                          <span className="text-xs font-bold text-amber-300">Points clés à retenir :</span>
                          <ul className="list-disc list-inside text-xs text-slate-300 mt-1 space-y-0.5">
                            {chap.key_takeaways.map((pt, pIdx) => (
                              <li key={pIdx}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ─── 3. ÉDITEUR STRUCTURÉ INTERACTIF ─── */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sommaire latéral des modules */}
          <div className="lg:col-span-1 space-y-3">
            <div className="bg-[#0e223d] p-4 rounded-xl border border-[#294769]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Modules ({content.modules.length})
                </span>
                <button
                  onClick={addModule}
                  className="p-1 rounded bg-[#08182d] hover:bg-slate-700 text-amber-400 border border-[#294769]"
                  title="Ajouter un module"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                {content.modules.map((m, idx) => {
                  const isActive = idx === activeModuleIndex;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setActiveModuleIndex(idx)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-[#e1b936] text-[#08182d] font-bold shadow-sm'
                          : 'bg-[#08182d] text-slate-300 hover:text-white hover:bg-slate-800 border border-transparent'
                      }`}
                    >
                      <span className="truncate">
                        M{m.module_number}. {m.title.replace(/^Module \d+\s*:\s*/, '')}
                      </span>
                      <span className="text-[10px] opacity-80 whitespace-nowrap">{m.duration_hours}h</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paramètres & publication */}
            <div className="bg-[#0e223d] p-4 rounded-xl border border-[#294769] space-y-3 text-xs">
              <Lbl label="Statut du contenu">
                <select
                  value={content.status}
                  onChange={(e) => updateGeneralField('status', e.target.value as PedagogicalStatus)}
                  className={`${inputCls} w-full text-xs font-semibold`}
                >
                  <option value="draft">Brouillon (Draft)</option>
                  <option value="reviewed">En relecture (Reviewed)</option>
                  <option value="published">Publié (Accessible aux étudiants)</option>
                </select>
              </Lbl>

              <div>
                <span className="block text-slate-400">Dernière mise à jour :</span>
                <span className="font-semibold text-slate-200">
                  {content.updated_at ? new Date(content.updated_at).toLocaleString('fr-FR') : 'Non enregistré'}
                </span>
              </div>
              <div>
                <span className="block text-slate-400">Modifié par :</span>
                <span className="font-semibold text-slate-200">{content.updated_by || 'Admin'}</span>
              </div>
              <div>
                <span className="block text-slate-400">Version du cursus :</span>
                <span className="font-semibold text-slate-200">v{content.version || 1}</span>
              </div>

              <div className="pt-2 border-t border-[#294769] flex gap-2">
                <button
                  onClick={handleGenerate}
                  className="w-full text-center py-2 px-3 rounded bg-red-950/40 text-red-300 border border-red-900/60 hover:bg-red-900/60 transition-colors"
                >
                  Régénérer tout le cours
                </button>
              </div>
            </div>
          </div>

          {/* Édition détaillée du module actif */}
          <div className="lg:col-span-3 space-y-6">
            {content.modules[activeModuleIndex] ? (
              (() => {
                const mod = content.modules[activeModuleIndex];
                const modIdx = activeModuleIndex;

                return (
                  <div className="bg-[#0e223d] p-6 rounded-2xl border border-[#294769] space-y-6">
                    {/* Entête du module actif */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#294769]">
                      <div className="flex-1 space-y-1">
                        <span className="text-xs font-bold text-[#e1b936]">
                          MODULE {mod.module_number} SUR {content.modules.length}
                        </span>
                        <input
                          type="text"
                          value={mod.title}
                          onChange={(e) => updateModuleField(modIdx, 'title', e.target.value)}
                          className={`${inputCls} font-bold text-lg text-white w-full`}
                          placeholder="Titre du module"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Bouton régénération de ce module spécifique */}
                        <button
                          onClick={() => handleRegenerateModule(modIdx)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#08182d] text-amber-300 hover:bg-slate-800 border border-[#294769]"
                          title="Régénérer le contenu de ce module"
                        >
                          <RotateCw className="w-3.5 h-3.5" /> Régénérer ce module
                        </button>

                        <button
                          onClick={() => deleteModule(modIdx)}
                          className="p-2 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30"
                          title="Supprimer ce module"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Paramètres horaires et description du module */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <Lbl label="Description / Enjeu pédagogique du module">
                          <textarea
                            rows={2}
                            value={mod.description}
                            onChange={(e) => updateModuleField(modIdx, 'description', e.target.value)}
                            className={`${inputCls} w-full`}
                          />
                        </Lbl>
                      </div>
                      <div>
                        <Lbl label="Durée calibrée du module (heures)">
                          <input
                            type="number"
                            step="0.5"
                            value={mod.duration_hours}
                            onChange={(e) =>
                              updateModuleField(modIdx, 'duration_hours', parseFloat(e.target.value) || 0)
                            }
                            className={`${inputCls} w-full`}
                          />
                        </Lbl>
                      </div>
                    </div>

                    {/* Chapitres du module */}
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <FileText className="w-4 h-4 text-sky-400" />
                          Chapitres & Contenu Textuel Détaillé ({mod.chapters.length})
                        </h4>
                        <button
                          onClick={() => addChapter(modIdx)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded bg-sky-950 text-sky-300 border border-sky-800 hover:bg-sky-900"
                        >
                          <Plus className="w-3.5 h-3.5" /> Ajouter un chapitre
                        </button>
                      </div>

                      <div className="space-y-6">
                        {mod.chapters.map((chap, cIdx) => (
                          <div
                            key={chap.id}
                            className="bg-[#08182d] p-5 rounded-xl border border-[#294769] space-y-4"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex-1 flex items-center gap-3">
                                <span className="flex items-center justify-center w-6 h-6 rounded bg-[#294769] text-xs font-bold text-white">
                                  {cIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={chap.title}
                                  onChange={(e) => updateChapterField(modIdx, cIdx, 'title', e.target.value)}
                                  className={`${inputCls} font-semibold text-white flex-1`}
                                  placeholder="Titre du chapitre"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1 text-xs text-slate-300">
                                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                                  <input
                                    type="number"
                                    value={chap.duration_minutes}
                                    onChange={(e) =>
                                      updateChapterField(
                                        modIdx,
                                        cIdx,
                                        'duration_minutes',
                                        parseInt(e.target.value, 10) || 0
                                      )
                                    }
                                    className={`${inputCls} !py-1 !px-2 w-16 text-center`}
                                  />
                                  <span>min</span>
                                </div>

                                <button
                                  onClick={() => deleteChapter(modIdx, cIdx)}
                                  className="p-1.5 text-slate-400 hover:text-red-400"
                                  title="Supprimer ce chapitre"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Contenu textuel complet */}
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-semibold text-slate-300">
                                  Contenu textuel complet du cours (Procédures, textes réglementaires, études de cas) :
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {chap.content.length} caractères · ~{Math.round(chap.content.split(/\s+/).length / 150)} min de lecture
                                </span>
                              </div>
                              <textarea
                                rows={7}
                                value={chap.content}
                                onChange={(e) => updateChapterField(modIdx, cIdx, 'content', e.target.value)}
                                className={`${inputCls} w-full font-sans leading-relaxed`}
                                placeholder="Rédigez le texte complet du cours pour ce chapitre..."
                              />
                            </div>

                            {/* Points clés à retenir */}
                            <div>
                              <span className="block text-xs font-semibold text-amber-300 mb-1">
                                Points clés à retenir (séparés par un point-virgule « ; ») :
                              </span>
                              <input
                                type="text"
                                value={chap.key_takeaways.join(' ; ')}
                                onChange={(e) =>
                                  updateChapterField(
                                    modIdx,
                                    cIdx,
                                    'key_takeaways',
                                    e.target.value
                                      .split(';')
                                      .map((s) => s.trim())
                                      .filter(Boolean)
                                  )
                                }
                                className={`${inputCls} w-full text-xs text-amber-200`}
                                placeholder="Point clé 1 ; Point clé 2 ; Point clé 3"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="p-8 text-center text-slate-400 bg-[#0e223d] rounded-2xl border border-[#294769]">
                Sélectionnez un module dans la liste de gauche.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
