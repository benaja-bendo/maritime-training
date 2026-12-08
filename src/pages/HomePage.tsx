import { ChevronDown } from 'lucide-react';
import Hero from '@/components/Hero';
import stcwManilaImg from '@/assets/home/stcw-manila.jpg';
import shipBridgeSkyImg from '@/assets/home/ship-bridge-sky.jpg';

const ACCORDION_ITEMS = [
  {
    title: 'Several locations around the world',
    desc: 'Classroom training and practical assessments coordinated through our Panama City centre and partner maritime hubs worldwide.',
  },
  {
    title: 'Personal training at your convenience',
    desc: 'Schedules adapted to crew rotations, port calls, sign-off dates, and online 24/7 theory access.',
  },
  {
    title: 'Course availability',
    desc: 'Over 50 STCW and MLC certified maritime courses open continuously all year round.',
  },
  {
    title: 'Lifetime access to online material',
    desc: 'Enrolled seafarers retain ongoing access to digital course manuals and updated IMO/STCW materials.',
  },
  {
    title: 'Approved by the Panama Maritime Authority',
    desc: 'Authorized Maritime Training Center accredited by the Autoridad Marítima de Panamá (AMP) since 1998.',
  },
];

/** Badge vectoriel « GCL INTERNATIONAL / UKAS MANAGEMENT SYSTEMS / ISO 9001 » fidèle à la maquette. */
function GclUkasBadge() {
  return (
    <div
      className="w-full h-56 bg-white flex items-center justify-center p-2 select-none"
      aria-label="GCL International UKAS ISO 9001 Certification 82Q17841"
    >
      <div className="w-full max-w-[270px] border-2 border-[#0e4b91] bg-white p-1.5 text-[#0e4b91] font-sans">
        <div className="grid grid-cols-2 gap-1.5">
          {/* Colonne gauche : GCL INTERNATIONAL */}
          <div className="bg-[#0e4b91] text-white flex flex-col items-center justify-center px-2 py-4 text-center">
            <span className="text-[28px] font-bold tracking-wider leading-none">GCL</span>
            <span className="text-[9px] tracking-[0.16em] uppercase mt-1.5 text-white/90">
              INTERNATIONAL
            </span>
          </div>

          {/* Colonne droite : UKAS MANAGEMENT SYSTEMS */}
          <div className="bg-[#0e4b91] text-white flex flex-col items-center justify-between px-2 py-2 text-center">
            <svg viewBox="0 0 60 66" className="w-12 h-14 text-white" fill="none" stroke="currentColor" aria-hidden="true">
              {/* Couronne */}
              <path
                d="M18 14 L22 7 L30 11 L38 7 L42 14 Z M18 16 H42"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Cercle avec coche */}
              <circle cx="30" cy="34" r="13" strokeWidth="2.4" />
              <path d="M23 34 L28 39 L38 28" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="leading-tight">
              <div className="text-[11px] font-bold tracking-wider">UKAS</div>
              <div className="text-[7px] tracking-wider uppercase leading-tight">
                MANAGEMENT
                <br />
                SYSTEMS
              </div>
            </div>
          </div>
        </div>

        {/* Ligne ISO 9001 | 5965 */}
        <div className="grid grid-cols-2 text-center text-[12px] font-bold py-1 border-b-2 border-[#0e4b91]">
          <span>ISO 9001</span>
          <span>5965</span>
        </div>

        {/* Numéro de certificat */}
        <div className="text-center text-[13px] font-bold tracking-wide pt-1">82Q17841</div>
      </div>
    </div>
  );
}

/** Sceau « Authorized Training Center » monochrome affiché à droite de l'accordéon. */
function AuthorizedTrainingCenterBadge() {
  return (
    <div className="inline-flex items-center gap-3.5 select-none text-slate-600 dark:text-slate-300">
      <div className="text-right text-[15px] italic font-serif leading-tight">
        Authorized
        <br />
        Training Center
      </div>
      <svg viewBox="0 0 90 90" className="w-20 h-20 shrink-0" aria-hidden="true">
        <circle cx="45" cy="45" r="39" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="45" cy="45" r="29" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <ellipse cx="45" cy="45" rx="14" ry="29" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <line x1="16" y1="45" x2="74" y2="45" stroke="currentColor" strokeWidth="1.2" />
        <path d="M26 50 L64 50 L58 58 L32 58 Z" fill="currentColor" opacity="0.8" />
        <path d="M36 39 H54 L57 49 H33 Z" fill="currentColor" opacity="0.55" />
        <rect x="42" y="29" width="6" height="10" fill="currentColor" />
      </svg>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* SECTION PRINCIPALE : 3 colonnes image + texte, puis accordéon + sceau AMP */}
      <section className="py-12 md:py-16 bg-white dark:bg-[#0a192f] transition-colors">
        <div className="container-app max-w-5xl">
          {/* Grille 3 colonnes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            {/* Colonne 1 : STCW 2010 Manila Amendments */}
            <div>
              <img
                src={stcwManilaImg}
                alt="STCW Including 2010 Manila Amendments"
                className="w-full h-56 object-cover"
                loading="lazy"
              />
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Panama Maritime Training offers{' '}
                <strong className="font-semibold text-slate-800 dark:text-white">
                  all STCW courses as amended
                </strong>{' '}
                by the IMO in Manila, ensuring seafarers stay up to date with the latest maritime best practices and
                techniques.
              </p>
            </div>

            {/* Colonne 2 : Classe & plateforme en ligne */}
            <div>
              <img
                src={shipBridgeSkyImg}
                alt="Vessel navigation bridge wing against blue sky"
                className="w-full h-56 object-cover"
                loading="lazy"
              />
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Panama Maritime Training offers all courses in a classroom environment as well as{' '}
                <strong className="font-semibold text-slate-800 dark:text-white">
                  lifetime access to the online training platform
                </strong>
                , allowing seafarers to access training materials from anywhere at any time.
              </p>
            </div>

            {/* Colonne 3 : Certification ISO 9001 GCL / UKAS */}
            <div id="iso-certification" className="scroll-mt-28">
              <GclUkasBadge />
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Panama Maritime Training is{' '}
                <strong className="font-semibold text-slate-800 dark:text-white">
                  certified by Global Group to ISO 9001-2015
                </strong>{' '}
                and is backed by the Panama Maritime Authority and other maritime administrations for maritime training.
              </p>
            </div>
          </div>

          {/* Accordéon à gauche + sceau Authorized Training Center à droite */}
          <div className="mt-14 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-6 border-t border-slate-300 dark:border-slate-700">
              {ACCORDION_ITEMS.map((item) => (
                <details key={item.title} className="group border-b border-slate-300 dark:border-slate-700">
                  <summary className="flex items-center justify-between gap-4 py-3.5 px-1 cursor-pointer list-none text-[16px] sm:text-[17px] italic text-slate-600 dark:text-slate-200">
                    <span>{item.title}</span>
                    <ChevronDown className="w-5 h-5 shrink-0 rounded-full border border-slate-400 p-0.5 text-slate-500 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pb-4 px-1 text-[14.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </details>
              ))}
            </div>

            <div className="md:col-span-6 flex justify-center">
              <AuthorizedTrainingCenterBadge />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
