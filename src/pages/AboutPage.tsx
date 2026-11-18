import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import {
  Target,
  Globe,
  ShieldCheck,
  Award,
  Compass,
  Cog,
  Flame,
  LifeBuoy,
  MonitorPlay,
  Stethoscope,
  ArrowRight,
  GraduationCap,
  MessageCircle,
  Anchor,
} from 'lucide-react';
import { SITE } from '@/config/site';

const VALUES = [
  {
    icon: Target,
    title: 'Rigor & Compliance',
    text: 'Every programme meets or exceeds the requirements of the IMO, the STCW Convention (2010 Manila Amendments), and the AMP.',
  },
  {
    icon: Globe,
    title: 'Global Accessibility',
    text: 'Classroom courses in Panama City and a 24/7 e-learning platform allowing seafarers to study at their own pace between contracts.',
  },
  {
    icon: ShieldCheck,
    title: 'Authentic Certification',
    text: 'Official certificates registered in our maritime database and verifiable instantly online through the official portal.',
  },
  {
    icon: Award,
    title: 'Educational Excellence',
    text: 'Active maritime professionals, chief engineers, and master mariners with decades of real-world seagoing command experience.',
  },
];

const TIMELINE = [
  { year: '1998', text: 'Founded in Panama City by an experienced team of merchant marine officers' },
  { year: '2005', text: 'Awarded official accreditation by the Panama Maritime Authority (AMP) as an Authorized Training Center' },
  { year: '2010', text: 'Full compliance implemented for the 2010 Manila Amendments to the STCW Convention' },
  { year: '2015', text: 'Awarded ISO 9001:2015 international quality management certification (Global Group / UKAS 5965)' },
  { year: '2020', text: 'Launch of the 24/7 e-learning platform with permanent lifetime access and 360° bridge simulation reviews' },
  { year: '2026', text: 'Over 2,000 officers and seafarers certified across more than 40 international nationalities' },
];

const INSTRUCTORS = [
  {
    initials: 'AM',
    name: 'Capt. Alejandro Morales',
    role: 'Director of Training — Deck',
    credentials: 'Master Mariner (Unlimited), 22 years at sea',
    bio: 'Captain Morales holds an Unlimited Master Mariner license. He oversees the deck officer programmes and full-mission bridge simulator training.',
  },
  {
    initials: 'RV',
    name: 'Chief Eng. Ricardo Vásquez',
    role: 'Director of Training — Engine',
    credentials: 'Chief Engineer (Unlimited), 18 years at sea',
    bio: 'Chief Engineer Vásquez brings 18 years of experience on oil tankers and container ships. He directs all engineering programmes and propulsion simulation.',
  },
  {
    initials: 'MF',
    name: 'Dr. María Fernández',
    role: 'Head of Maritime Medical & Emergency Training',
    credentials: 'MD, Maritime Medical Doctor, STCW Certified Instructor',
    bio: 'Dr. Fernández combines her medical doctorate with maritime health specialization to lead emergency medical care, medical first aid, and offshore rescue modules.',
  },
  {
    initials: 'JD',
    name: 'Capt. Jean-Pierre Dubois',
    role: 'Senior Instructor — Offshore Operations & Sea Survival',
    credentials: 'Master, OPITO Assessor, 15 years offshore',
    bio: 'Captain Dubois brings 15 years of offshore platform expertise and directs practical sea survival, fast rescue boat, and advanced firefighting drills.',
  },
];

const FACILITIES = [
  {
    icon: Compass,
    title: '360° Full-Mission Bridge Simulator',
    text: 'Panoramic full-mission bridge simulator with 360° visual display, ARPA radar, ECDIS, and GMDSS capable of simulating all ship types and adverse sea states.',
  },
  {
    icon: Cog,
    title: 'Engine Room Simulator',
    text: 'High-fidelity engine room simulator for diesel, steam, and gas turbine propulsion systems – utilized for IMO 2.07 Engine Resource Management.',
  },
  {
    icon: Flame,
    title: 'Firefighting Training Ground',
    text: 'Outdoor practical training facility with live fire scenarios, foam suppression systems, and self-contained breathing apparatus (SCBA) for IMO 2.03 Advanced Firefighting.',
  },
  {
    icon: LifeBuoy,
    title: 'Survival & Rescue Pool',
    text: 'Specialized indoor heated pool for practical lifeboat, liferaft, and immersion suit launch and boarding drills (IMO 1.19, 1.23).',
  },
  {
    icon: MonitorPlay,
    title: '24/7 E-Learning Platform',
    text: 'Secure online learning platform enabling self-paced theoretical study with lifetime access for all enrolled seafarers.',
  },
  {
    icon: Stethoscope,
    title: 'Maritime Medical Suite',
    text: 'Equipped with advanced resuscitation manikins, automated external defibrillators (AED), and trauma kits for maritime medical first aid training.',
  },
];

const ACCREDITATIONS = [
  { code: 'AMP', name: 'Autoridad Marítima de Panamá', desc: 'Authorized Training Center' },
  { code: 'IMO', name: 'International Maritime Organization', desc: 'STCW Global Standards' },
  { code: 'ISO 9001', name: 'Global Group · UKAS 5965', desc: 'ISO 9001:2015 Quality Certified' },
  { code: 'STCW', name: 'STCW 2010 Convention', desc: 'Manila Amendments' },
];

function SectionHead({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="max-w-2xl mb-12">
      <span className="section-label">{label}</span>
      <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">{title}</h2>
      {children && <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed text-lg">{children}</p>}
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="pt-16 md:pt-20">
      {/* Banner Bleu Royal */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-[#1b64b8] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              "url('https://images.pexels.com/photos/7971328/pexels-photo-7971328.jpeg?auto=compress&cs=tinysrgb&h=900&w=1600')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#124b8f] via-[#1b64b8] to-[#206fcc] pointer-events-none" />

        <div className="container-app relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold uppercase tracking-wider mb-4">
            <Anchor className="w-3.5 h-3.5 text-amber-300" />
            Since 1998 · Authorized Training Center
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold text-white max-w-3xl">
            About {SITE.name}
          </h1>
          <p className="mt-4 text-sky-100 max-w-3xl text-lg leading-relaxed font-normal">
            Maritime training company authorized by the Panama Maritime Authority (AMP)
            and certified under ISO 9001:2015. Over 25 years dedicated to seafarer education
            across the globe.
          </p>
        </div>
      </section>

      {/* Mission et valeurs */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-white dark:bg-[#0a192f] transition-colors duration-200">
        <div className="container-app grid grid-cols-1 lg:grid-cols-5 gap-12 items-start">
          <div className="lg:col-span-2 lg:sticky lg:top-28">
            <span className="section-label">Our Mission</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Excellence in Maritime Training Accessible Worldwide
            </h2>
            <p className="mt-5 text-slate-600 dark:text-slate-300 leading-relaxed text-base">
              Established in 1998, {SITE.name} delivers rigorous maritime training programmes
              adhering to the highest international standards. Through our blended methodology
              combining modern online e-learning with practical sessions in Panama, seafarers can
              advance their qualifications without disrupting their careers at sea.
            </p>
          </div>

          <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {VALUES.map((v) => (
              <div key={v.title} className="card p-6 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md rounded-xl">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-[#1b64b8] dark:text-sky-300 mb-4">
                  <v.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{v.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Histoire et frise */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-slate-50 dark:bg-[#0c1f38] border-y border-sky-100 dark:border-sky-950 transition-colors duration-200">
        <div className="container-app grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div>
            <span className="section-label">Our Heritage</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              25 Years of Maritime Commitment
            </h2>
            <p className="mt-5 text-slate-600 dark:text-slate-300 leading-relaxed">
              Founded in 1998 by merchant marine officers, {SITE.name} has grown to become
              one of the most recognized maritime training centers in Latin America, accredited by
              the Panama Maritime Authority (AMP) and audited under the ISO 9001:2015 standard.
            </p>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              Today, our alumni serve across the world's leading commercial fleets: container ships,
              tankers, offshore support vessels, and passenger liners.
            </p>
          </div>

          <ol className="relative border-l-2 border-sky-200 dark:border-sky-800 ml-3 space-y-8">
            {TIMELINE.map((t) => (
              <li key={t.year} className="pl-8 relative">
                <span className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-[#1b64b8] ring-4 ring-white dark:ring-[#0c1f38] shadow-sm" />
                <div className="text-xl font-bold text-[#1b64b8] dark:text-sky-300 tabular-nums">{t.year}</div>
                <p className="mt-1 text-slate-700 dark:text-slate-200 leading-relaxed font-medium">{t.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Instructeurs */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-white dark:bg-[#0a192f] transition-colors duration-200">
        <div className="container-app">
          <SectionHead label="Our Faculty" title="Maritime Instructors">
            All PMTS instructors are licensed senior maritime officers with extensive command experience at sea.
          </SectionHead>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {INSTRUCTORS.map((p) => (
              <article key={p.name} className="card p-6 sm:p-7 flex gap-5 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md rounded-xl">
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 dark:bg-sky-950 text-[#1b64b8] dark:text-sky-300 font-bold text-lg shrink-0 shadow-inner border border-sky-200 dark:border-sky-800"
                >
                  {p.initials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.name}</h3>
                  <p className="text-sm text-[#1b64b8] dark:text-sky-300 font-semibold mt-0.5">{p.role}</p>
                  <p className="mt-2 inline-block text-xs font-semibold text-slate-700 dark:text-slate-200 bg-sky-50 dark:bg-sky-950/80 border border-sky-200 dark:border-sky-800 rounded-md px-2.5 py-1">
                    {p.credentials}
                  </p>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{p.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Installations */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-slate-50 dark:bg-[#0c1f38] border-y border-sky-100 dark:border-sky-950 transition-colors duration-200">
        <div className="container-app">
          <SectionHead label="Panama City" title="Our Training Facilities">
            Our academy is equipped with latest-generation simulators and practical training grounds.
          </SectionHead>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FACILITIES.map((f) => (
              <div key={f.title} className="card p-6 bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md rounded-xl">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-[#1b64b8] dark:text-sky-300 mb-4">
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Accréditations */}
      <section className="relative py-14 overflow-hidden bg-white dark:bg-[#0a192f] transition-colors duration-200">
        <div className="container-app">
          <h2 className="text-center section-label">Official Accreditations</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ACCREDITATIONS.map((a) => (
              <div key={a.code} className="text-center px-4 py-5 bg-white dark:bg-[#112240] border border-sky-200 dark:border-sky-900/70 rounded-xl shadow-xs">
                <div className="text-2xl font-bold tracking-widest text-[#1b64b8] dark:text-sky-400">{a.code}</div>
                <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{a.name}</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{a.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="relative py-16 md:py-20 overflow-hidden bg-gradient-to-r from-sky-50 via-white to-sky-50 dark:from-[#0c1f38] dark:via-[#0a192f] dark:to-[#0c1f38] border-t border-sky-100 dark:border-sky-950 transition-colors duration-200">
        <div className="container-app text-center max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Ready to Advance Your Maritime Career?
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300 text-lg">
            Choose your training programmes and register online, or get in touch with our team for any assistance.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register" className="btn-primary">
              <GraduationCap className="w-4 h-4" />
              Register Online
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="btn-secondary">
              <MessageCircle className="w-4 h-4" />
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
