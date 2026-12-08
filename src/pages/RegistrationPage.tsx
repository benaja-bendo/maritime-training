import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getCourses,
  submitRegistration,
  ServiceUnavailableError,
} from '@/lib/data';
import { BST_PACK, computeQuote, depositLabel, findBstPack, formatUsd } from '@/lib/pricing';
import { formatDays } from '@/lib/format';
import { prepareIdDocument, prepareIdPhoto, PhotoError } from '@/lib/image';
import { getCountries } from '@/lib/countries';
import { POSITION_GROUPS, getPosition, resolveRef, resolveRefs } from '@/data/positions';
import { SITE } from '@/config/site';
import { useSiteTitle } from '@/lib/branding';
import type { Course, IdType, RegistrationReceipt } from '@/types';
import {
  User,
  Mail,
  Globe,
  FileText,
  Camera,
  CalendarDays,
  Search,
  Loader2,
  Send,
  CheckCircle2,
  X,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Briefcase,
  Plus,
} from 'lucide-react';

// Limite des règles Firestore : 15 formations au plus par inscription.
const MAX_COURSES = 15;

const STEPS = [
  {
    icon: ClipboardList,
    title: 'Register',
    desc: 'Fill in the form and choose your courses.',
  },
  {
    icon: CreditCard,
    title: `Pay the ${depositLabel} deposit`,
    desc: 'It finalises your registration and opens access to your online modules.',
  },
  {
    icon: GraduationCap,
    title: 'Train, then pay the balance',
    desc: 'The balance is due at the end of the course, to receive your documents.',
  },
];

const EMPTY_FORM = {
  last_name: '',
  first_names: '',
  email: '',
  nationality: '',
  birth_date: '',
  id_type: 'national_id' as IdType,
  id_number: '',
};

const todayIso = () => new Date().toISOString().slice(0, 10);

function Field({
  label,
  htmlFor,
  icon: Icon,
  children,
}: {
  label: string;
  htmlFor: string;
  icon?: typeof User;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        )}
        {children}
      </div>
    </div>
  );
}

function SectionTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-lg font-bold text-slate-900 dark:text-white mb-5">
      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-[#dfa716] text-[#08182d] text-sm font-bold shadow-sm">
        {n}
      </span>
      {title}
    </h2>
  );
}

function PriceTag({ course }: { course: Pick<Course, 'price_usd'> }) {
  return course.price_usd != null ? (
    <span className="font-bold text-[#1b64b8] dark:text-sky-300 whitespace-nowrap">
      {formatUsd(course.price_usd)}
    </span>
  ) : (
    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Price to be confirmed</span>
  );
}

export default function RegistrationPage() {
  const siteTitle = useSiteTitle();
  const [searchParams] = useSearchParams();
  // `cours` : ancien nom du paramètre, gardé pour les liens déjà partagés.
  const preselected = searchParams.get('course') ?? searchParams.get('cours');

  const [courses, setCourses] = useState<Course[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [positionId, setPositionId] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [idDoc, setIdDoc] = useState<{ name: string; dataUrl: string } | null>(null);
  const [idDocError, setIdDocError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    receipt: RegistrationReceipt;
    email: string;
    chosen: Course[];
    position: string | null;
  } | null>(null);

  const countries = useMemo(() => getCountries(), []);

  useEffect(() => {
    (async () => {
      try {
        const list = await getCourses();
        setCourses(list);
        if (preselected && list.some((c) => c.id === preselected)) {
          setSelected((s) => (s.includes(preselected) ? s : [...s, preselected]));
        }
      } catch {
        setCourses([]);
      }
    })();
  }, [preselected]);

  const position = getPosition(positionId);
  const recommended = useMemo(
    () => (position ? resolveRefs(courses, position.courses) : []),
    [position, courses],
  );
  const recommendedIds = useMemo(() => new Set(recommended.map((c) => c.id)), [recommended]);
  const optionalCourses = useMemo(
    () =>
      (position?.optional ?? []).flatMap((o) => {
        const course = resolveRef(courses, o.ref);
        return course ? [{ course, note: o.note }] : [];
      }),
    [position, courses],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      // Les formations de la fonction choisie passent en tête de liste.
      if (recommendedIds.size === 0) return courses;
      return [
        ...courses.filter((c) => recommendedIds.has(c.id)),
        ...courses.filter((c) => !recommendedIds.has(c.id)),
      ];
    }
    return courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.imo_number ?? '').toLowerCase().includes(q),
    );
  }, [courses, search, recommendedIds]);

  const chosen = useMemo(
    () =>
      selected
        .map((id) => courses.find((c) => c.id === id))
        .filter((c): c is Course => !!c),
    [selected, courses],
  );
  const quote = useMemo(() => computeQuote(chosen), [chosen]);
  const pack = useMemo(() => findBstPack(courses), [courses]);
  const packOn = !!pack && pack.ids.every((id) => selected.includes(id));

  const update = (k: keyof typeof EMPTY_FORM, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  // Choisir une fonction coche ses formations. Les formations que le candidat a ajoutées lui-même
  // (hors liste de l'ancienne fonction) sont conservées ; celles de l'ancienne fonction sont remplacées.
  const choosePosition = (id: string) => {
    const previous = new Set(recommended.map((c) => c.id));
    const next = resolveRefs(courses, getPosition(id)?.courses ?? []).map((c) => c.id);
    setSelected((s) => [...new Set([...next, ...s.filter((x) => !previous.has(x))])]);
    setPositionId(id);
  };

  const addPack = () => {
    if (pack) setSelected((s) => [...s, ...pack.ids.filter((id) => !s.includes(id))]);
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      setPhoto(await prepareIdPhoto(file));
    } catch (err) {
      setPhoto(null);
      setPhotoError(
        err instanceof PhotoError ? err.message : 'This photo could not be processed.',
      );
    }
  };

  const onIdDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIdDocError(null);
    try {
      setIdDoc({ name: file.name, dataUrl: await prepareIdDocument(file) });
    } catch (err) {
      setIdDoc(null);
      setIdDocError(err instanceof PhotoError ? err.message : 'This file could not be processed.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (chosen.length === 0) {
      setError('Choose at least one course.');
      return;
    }
    if (chosen.length > MAX_COURSES) {
      setError(`A registration can cover at most ${MAX_COURSES} courses. Remove ${chosen.length - MAX_COURSES}.`);
      return;
    }
    if (!photo) {
      setError('Add your ID photo.');
      return;
    }
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(form.birth_date) || form.birth_date > todayIso()) {
      setError('Enter a valid date of birth.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const receipt = await submitRegistration({
        ...form,
        photo_data_url: photo,
        ...(idDoc ? { id_document_data_url: idDoc.dataUrl } : {}),
        position: position?.label,
        courses: chosen.map(({ id, name, imo_number, price_usd }) => ({
          id,
          name,
          imo_number,
          price_usd,
        })),
      });
      setDone({ receipt, email: form.email.trim(), chosen, position: position?.label ?? null });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof ServiceUnavailableError
          ? err.message
          : 'Something went wrong while sending. Check your connection and try again.',
      );
    }
    setLoading(false);
  };

  return (
    <div className="pt-16 md:pt-20">
      {/* Page Header Banner */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-[#1b64b8] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-10 mix-blend-overlay pointer-events-none"
          style={{
            backgroundImage:
              "url('https://images.pexels.com/photos/39043586/pexels-photo-39043586.jpeg?auto=compress&cs=tinysrgb&h=800&w=1600')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#144f94] to-[#1b64b8]/90 pointer-events-none" />

        <div className="container-app relative z-10">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-amber-300 bg-white/10 px-3 py-1 rounded-full mb-3 backdrop-blur-sm">
            Online Training & Registration
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Course Registration
          </h1>
          <p className="mt-3 text-sky-100 max-w-2xl text-base sm:text-lg">
            Choose your modules, see the prices and register online with
            {' '}{siteTitle}.
          </p>
        </div>
      </section>

      {/* Main Registration Section */}
      <section className="relative py-12 md:py-16 overflow-hidden bg-slate-50 dark:bg-[#071326] transition-colors">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-10 dark:opacity-5 pointer-events-none"
          style={{
            backgroundImage:
              "url('https://images.pexels.com/photos/11329863/pexels-photo-11329863.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1800')",
          }}
        />
        <div className="absolute inset-0 bg-slate-50/93 dark:bg-[#071326]/95 pointer-events-none" />

        <div className="container-app relative z-10">
          {done ? (
            <div className="card p-6 sm:p-10 max-w-2xl mx-auto bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-xl rounded-2xl">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mb-5">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Pre-registration recorded
                </h2>
                <p className="mt-2 text-slate-600 dark:text-slate-300">
                  It will be finalised once we receive your deposit. Keep your
                  reference:
                </p>
                <div className="mt-5 inline-block px-6 py-3 rounded-lg border-2 border-amber-400/80 bg-amber-50 dark:bg-amber-950/30 font-mono text-2xl tracking-widest text-[#08182d] dark:text-amber-300 font-bold shadow-sm">
                  {done.receipt.reference}
                </div>
              </div>

              {done.position && (
                <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
                  Role on board: <span className="font-semibold text-slate-900 dark:text-white">{done.position}</span>
                </p>
              )}

              <ul className="mt-6 divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {done.chosen.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-slate-800 dark:text-slate-200 font-medium">{c.name}</span>
                    <PriceTag course={c} />
                  </li>
                ))}
              </ul>

              {done.receipt.quote.total != null ? (
                <dl className="mt-5 space-y-2 text-sm">
                  {done.receipt.quote.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <dt>{BST_PACK.label} discount</dt>
                      <dd>−{formatUsd(done.receipt.quote.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <dt>Total</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{formatUsd(done.receipt.quote.total)}</dd>
                  </div>
                  <div className="flex justify-between text-slate-900 dark:text-white font-bold text-base border-t border-slate-100 dark:border-slate-800 pt-2">
                    <dt>Deposit to pay ({depositLabel})</dt>
                    <dd className="text-[#1b64b8] dark:text-amber-400">
                      {formatUsd(done.receipt.quote.deposit ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <dt>Balance after the course</dt>
                    <dd>{formatUsd(done.receipt.quote.balance ?? 0)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">
                  The exact amount of your deposit will be confirmed by our team.
                </p>
              )}

              <div className="mt-6 rounded-xl border border-sky-100 dark:border-sky-950 bg-sky-50/50 dark:bg-[#0a192f] p-5 text-sm text-slate-700 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white mb-1">Next step: the deposit</p>
                {SITE.paymentInstructions ? (
                  <p>{SITE.paymentInstructions}</p>
                ) : (
                  <p>
                    Our team will send the deposit payment instructions to
                    {' '}<strong className="text-slate-900 dark:text-white">{done.email}</strong>. Quote your reference when you pay.
                  </p>
                )}
                <p className="mt-2 text-slate-500 dark:text-slate-400">
                  The balance is payable at the end of your course, before your
                  documents are issued.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/" className="btn-primary">
                  Back to home
                </Link>
                <Link to="/courses" className="btn-secondary">
                  View courses
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Steps Progress */}
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="card p-5 flex items-start gap-4 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm rounded-xl">
                    <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#1b64b8] dark:text-sky-300 shrink-0">
                      <s.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs text-[#1b64b8] dark:text-sky-400 uppercase tracking-wider font-bold">
                        Step {i + 1}
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{s.title}</h3>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{s.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
              >
                <div className="lg:col-span-2 space-y-8">
                  {/* 1. Identité */}
                  <div className="card p-6 sm:p-8 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm rounded-2xl">
                    <SectionTitle n={1} title="Your details" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field label="Last name *" htmlFor="last_name" icon={User}>
                        <input
                          id="last_name"
                          type="text"
                          required
                          maxLength={80}
                          autoComplete="family-name"
                          value={form.last_name}
                          onChange={(e) => update('last_name', e.target.value)}
                          className="input-field pl-10"
                        />
                      </Field>
                      <Field label="First names *" htmlFor="first_names" icon={User}>
                        <input
                          id="first_names"
                          type="text"
                          required
                          maxLength={120}
                          autoComplete="given-name"
                          value={form.first_names}
                          onChange={(e) => update('first_names', e.target.value)}
                          className="input-field pl-10"
                        />
                      </Field>
                      <Field label="Email *" htmlFor="email" icon={Mail}>
                        <input
                          id="email"
                          type="email"
                          required
                          maxLength={120}
                          autoComplete="email"
                          value={form.email}
                          onChange={(e) => update('email', e.target.value)}
                          className="input-field pl-10"
                          placeholder="name@example.com"
                        />
                      </Field>
                      <Field label="Date of birth *" htmlFor="birth_date" icon={CalendarDays}>
                        <input
                          id="birth_date"
                          type="date"
                          required
                          min="1900-01-01"
                          max={todayIso()}
                          autoComplete="bday"
                          value={form.birth_date}
                          onChange={(e) => update('birth_date', e.target.value)}
                          className="input-field pl-10"
                        />
                      </Field>
                      <Field label="Nationality *" htmlFor="nationality" icon={Globe}>
                        <select
                          id="nationality"
                          required
                          value={form.nationality}
                          onChange={(e) => update('nationality', e.target.value)}
                          className="input-field pl-10"
                        >
                          <option value="">— Select —</option>
                          {countries.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  </div>

                  {/* 2. Pièce d'identité et photo */}
                  <div className="card p-6 sm:p-8 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm rounded-2xl">
                    <SectionTitle n={2} title="ID document and photo" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field label="Document type *" htmlFor="id_type">
                        <select
                          id="id_type"
                          value={form.id_type}
                          onChange={(e) => update('id_type', e.target.value)}
                          className="input-field"
                        >
                          <option value="national_id">National ID card</option>
                          <option value="passport">Passport</option>
                        </select>
                      </Field>
                      <Field
                        label={
                          form.id_type === 'passport'
                            ? 'Passport number *'
                            : 'ID card number *'
                        }
                        htmlFor="id_number"
                        icon={FileText}
                      >
                        <input
                          id="id_number"
                          type="text"
                          required
                          minLength={4}
                          maxLength={30}
                          autoComplete="off"
                          value={form.id_number}
                          onChange={(e) => update('id_number', e.target.value)}
                          className="input-field pl-10"
                        />
                      </Field>
                    </div>

                    <div className="mt-6">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        ID photo *
                      </span>
                      <div className="flex flex-col sm:flex-row gap-5 items-start">
                        <div className="w-28 shrink-0 aspect-[7/9] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#0a192f] flex items-center justify-center overflow-hidden shadow-inner">
                          {photo ? (
                            <img
                              src={photo}
                              alt="Preview of your ID photo"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Camera className="w-7 h-7 text-slate-400" />
                          )}
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300">
                          <label className="btn-secondary cursor-pointer">
                            <Camera className="w-4 h-4" />
                            {photo ? 'Change photo' : 'Choose a photo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={onPhoto}
                              className="sr-only"
                            />
                          </label>
                          <p className="mt-3 text-slate-500 dark:text-slate-400">
                            Recent photo, face forward and centred, plain light background,
                            no sunglasses or headwear. It is cropped automatically to
                            35 × 45 mm. JPG, PNG or WebP, 8 MB maximum.
                          </p>
                          {photoError && (
                            <p className="mt-2 text-red-600 font-medium">{photoError}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        Copy of your {form.id_type === 'passport' ? 'passport' : 'ID card'} (optional)
                      </span>
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        <label className="btn-secondary cursor-pointer">
                          <FileText className="w-4 h-4" />
                          {idDoc ? 'Change file' : 'Choose a file'}
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            onChange={onIdDoc}
                            className="sr-only"
                          />
                        </label>
                        {idDoc && (
                          <span className="ml-3 inline-flex items-center gap-2 text-slate-800 dark:text-slate-200 font-medium bg-slate-100 dark:bg-[#0a192f] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                            {idDoc.name}
                            <button
                              type="button"
                              onClick={() => setIdDoc(null)}
                              className="text-slate-400 hover:text-red-600"
                              aria-label="Remove the file"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </span>
                        )}
                        <p className="mt-3 text-slate-500 dark:text-slate-400">
                          PDF up to 500 KB, or a JPG, PNG or WebP scan or photo (reduced automatically).
                        </p>
                        {idDocError && <p className="mt-2 text-red-600 font-medium">{idDocError}</p>}
                      </div>
                    </div>
                  </div>

                  {/* 3. Formations */}
                  <div className="card p-6 sm:p-8 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm rounded-2xl">
                    <SectionTitle n={3} title="Choose your courses" />

                    <div className="mb-5 rounded-xl border border-sky-100 dark:border-sky-900/60 bg-sky-50/50 dark:bg-[#0a192f] p-4">
                      <Field label="Your role on board (optional)" htmlFor="position" icon={Briefcase}>
                        <select
                          id="position"
                          value={positionId}
                          onChange={(e) => choosePosition(e.target.value)}
                          className="input-field pl-10"
                        >
                          <option value="">— I’ll choose my own courses —</option>
                          {POSITION_GROUPS.map((g) => (
                            <optgroup key={g.label} label={g.label}>
                              {g.positions.map((p) => (
                                <option key={p.id} value={p.id}>
                                   {p.label}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </Field>
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Not sure which courses to choose? Tell us your role and we will tick
                        the matching ones. You can then remove some or add others.
                      </p>

                      {position && (
                        <div className="mt-4 space-y-3 text-sm">
                          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300">
                            <span>
                              <strong className="text-[#1b64b8] dark:text-sky-300 font-bold">
                                {recommended.length} {recommended.length === 1 ? 'course' : 'courses'}
                              </strong>{' '}
                              suggested for this role, ticked below.
                            </span>
                            <button
                              type="button"
                              onClick={() => choosePosition(position.id)}
                              className="text-xs underline text-[#1b64b8] dark:text-sky-300 font-semibold hover:text-[#144f94]"
                            >
                              Re-tick this role’s courses
                            </button>
                          </p>

                          {optionalCourses.length > 0 && (
                            <div>
                              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                                Depending on your situation
                              </p>
                              <ul className="space-y-1.5">
                                {optionalCourses.map(({ course, note }) => {
                                  const on = selected.includes(course.id);
                                  return (
                                    <li key={course.id}>
                                      <button
                                        type="button"
                                        onClick={() => toggle(course.id)}
                                        aria-pressed={on}
                                        className="inline-flex items-start gap-2 text-left text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                      >
                                        {on ? (
                                          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                                        ) : (
                                          <Plus className="w-4 h-4 mt-0.5 shrink-0 text-[#1b64b8] dark:text-sky-300" />
                                        )}
                                        <span>
                                          {course.name}{' '}
                                          <span className="text-slate-500 dark:text-slate-400">({note})</span>
                                        </span>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}

                          {position.prerequisites && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              <span className="text-slate-700 dark:text-slate-300 font-medium">
                                Also required for this role, but issued outside our
                                courses:
                              </span>{' '}
                              {position.prerequisites.join('; ')}.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {pack && (
                      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/30 p-4">
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          <strong className="text-amber-800 dark:text-amber-300 font-bold">{BST_PACK.label}</strong> :
                          courses {BST_PACK.imoNumbers.join(', ')} for{' '}
                          <strong className="text-amber-800 dark:text-amber-300 font-bold">{formatUsd(BST_PACK.price)}</strong> instead of{' '}
                          {formatUsd(pack.regular)}.
                        </p>
                        {packOn ? (
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle2 className="w-4 h-4" /> Pack applied
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={addPack}
                            className="btn-secondary whitespace-nowrap"
                          >
                            Add the pack
                          </button>
                        )}
                      </div>
                    )}
                    <div className="relative mb-4">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input-field pl-10"
                        placeholder="Search for a course…"
                        aria-label="Search for a course"
                      />
                    </div>
                    <ul className="max-h-[28rem] overflow-y-auto rounded-xl border border-sky-100 dark:border-sky-950 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-[#0a192f] shadow-inner">
                      {visible.map((c) => {
                        const on = selected.includes(c.id);
                        return (
                          <li key={c.id}>
                            <label
                              className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                                on ? 'bg-sky-50 dark:bg-[#132c52]' : 'hover:bg-slate-50 dark:hover:bg-[#112240]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() => toggle(c.id)}
                                className="mt-1 h-4 w-4 shrink-0 accent-[#dfa716]"
                              />
                              <span className="flex-1 min-w-0">
                                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                                  {c.name}
                                </span>
                                <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {c.category}
                                  {c.duration_days != null &&
                                    ` · ${formatDays(c.duration_days)}`}
                                  {recommendedIds.has(c.id) && (
                                    <span className="text-[#1b64b8] dark:text-sky-300 font-semibold">
                                      {' '}
                                      · Recommended for your role
                                    </span>
                                  )}
                                </span>
                              </span>
                              <PriceTag course={c} />
                            </label>
                          </li>
                        );
                      })}
                      {visible.length === 0 && (
                        <li className="p-4 text-sm text-slate-500 dark:text-slate-400 text-center">
                          No course matches your search.
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Récapitulatif */}
                <aside className="card p-6 sm:p-8 lg:sticky lg:top-28 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-lg rounded-2xl">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">Summary</h2>

                  {chosen.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No course selected. Tick your courses to see the prices.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {chosen.map((c) => (
                        <li key={c.id} className="flex items-start gap-2 text-sm">
                          <span className="flex-1 text-slate-800 dark:text-slate-200 font-medium">{c.name}</span>
                          <PriceTag course={c} />
                          <button
                            type="button"
                            onClick={() => toggle(c.id)}
                            aria-label={`Remove ${c.name}`}
                            className="text-slate-400 hover:text-red-600 shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {chosen.length > 0 && (
                    <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                      {quote.total != null ? (
                        <>
                          {quote.discount > 0 && (
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                              <span>{BST_PACK.label} discount</span>
                              <span>−{formatUsd(quote.discount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Total</span>
                            <span className="font-semibold text-slate-900 dark:text-white">{formatUsd(quote.total)}</span>
                          </div>
                          <div className="flex justify-between text-slate-900 dark:text-white font-bold text-base border-t border-slate-100 dark:border-slate-800 pt-2">
                            <span>Deposit on registration ({depositLabel})</span>
                            <dd className="text-[#1b64b8] dark:text-amber-400">
                              {formatUsd(quote.deposit ?? 0)}
                            </dd>
                          </div>
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Balance after the course</span>
                            <span>{formatUsd(quote.balance ?? 0)}</span>
                          </div>
                        </>
                      ) : (
                        <p className="text-slate-500 dark:text-slate-400">
                          The price of some courses will be confirmed by our team, as will
                          the amount of the deposit.
                        </p>
                      )}
                    </div>
                  )}

                  <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    A deposit of {depositLabel} of the total price is payable to finalise
                    your registration. The balance is payable at the end of the course, to
                    receive your documents.
                  </p>

                  <label className="mt-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#dfa716]"
                    />
                    <span>
                      I agree that my personal data (identity, date of birth, ID document number, photo and any ID copy)
                      may be used by {siteTitle} to process my registration, prepare my
                      training documents and enable the online verification of my
                      certificates (name and courses taken). *
                    </span>
                  </label>

                  {error && (
                    <p className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 px-4 py-3 rounded-xl font-medium">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full mt-5 disabled:opacity-60 shadow-md"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Submit my pre-registration
                      </>
                    )}
                  </button>
                </aside>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
