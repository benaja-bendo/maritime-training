import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Search,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  CheckSquare,
  Anchor,
  Globe2,
  Clock,
  Award,
  Compass,
  FileCheck2,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import Hero from '@/components/Hero';
import { SITE } from '@/config/site';
import bridgeConsoleImg from '@/assets/home/bridge-console.jpg';
import cargoAerialImg from '@/assets/home/cargo-aerial.jpg';
import vesselRadarImg from '@/assets/home/vessel-radar.jpg';
import presenceMapImg from '@/assets/home/presence-map.jpg';

const HIGHLIGHTS = [
  {
    icon: Globe2,
    title: 'Global Maritime Reach',
    desc: 'Serving seafarers from 40+ nationalities through our Panama City hub and partner centers.',
  },
  {
    icon: ShieldCheck,
    title: 'AMP & ISO 9001:2015',
    desc: 'Authorized by the Panama Maritime Authority and certified under GCL International.',
  },
  {
    icon: Clock,
    title: 'Immediate Enrollment',
    desc: 'Continuous registration with instant 24/7 access to digital study materials.',
  },
  {
    icon: Award,
    title: 'STCW & MLC Mastery',
    desc: 'Over 50 certified courses from Basic Safety to Senior Officer competency.',
  },
];

const TRAINING_SCOPE = [
  'Basic Safety Training (BST) & Refresher',
  'Proficiency in Survival Craft & Rescue Boats',
  'Advanced Fire Fighting (AFF)',
  'Medical First Aid & Medical Care',
  'ECDIS & Bridge Resource Management',
  'GMDSS General Operator Certificate',
  'Oil, Chemical & Gas Tanker Operations',
  'Ship Security Officer (SSO) & ISPS Code',
  'Engine Room Resource Management',
  'Crowd & Crisis Management',
  'MLC 2006 Maritime Labour Compliance',
  'Maritime English & Officer Competency',
];

const WHY_PMTS = [
  {
    icon: MapPin,
    title: 'Strategic Panama Hub',
    desc: 'Located at the crossroads of global maritime trade for seamless crew training.',
  },
  {
    icon: Clock,
    title: 'Crew-Friendly Timing',
    desc: 'Schedules aligned with vessel embarkation, sign-off, and port rotations.',
  },
  {
    icon: BookOpen,
    title: '24/7 Blended Learning',
    desc: 'Complete theoretical modules online anytime before practical assessment.',
  },
  {
    icon: FileCheck2,
    title: 'Lifetime Resources',
    desc: 'Graduates retain ongoing access to updated IMO/STCW handbooks.',
  },
  {
    icon: Anchor,
    title: 'AMP Authorized',
    desc: 'Official Directorate General of Seafarers accreditation since 1998.',
  },
];

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* SECTION 1 : 4 Overlapping Feature Cards (inspired by maritime reference layout) */}
      <section className="relative z-20 -mt-12 pb-12">
        <div className="container-app">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="bg-white dark:bg-[#112240] rounded-xl p-6 shadow-lg border border-sky-100 dark:border-sky-900/70 flex flex-col items-center text-center transition-transform hover:-translate-y-1"
              >
                <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/80 text-[#1b64b8] dark:text-sky-400 flex items-center justify-center mb-4">
                  <item.icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                  {item.desc}
                </p>
                <span className="w-10 h-1 rounded-full bg-[#1b64b8] dark:bg-[#dfa716]" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 : Accredited Maritime Training — 3 Pillars with real maritime photography */}
      <section className="relative py-14 md:py-20 bg-white dark:bg-[#0a192f] transition-colors duration-200">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="section-label">STCW Courses · Accredited Excellence</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Trusted Partner in Maritime Training &amp; Certification
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 text-base sm:text-lg">
              {SITE.name} delivers IMO-compliant instruction for officers, ratings, and offshore personnel worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Pillar 1 */}
            <div className="card p-6 flex flex-col bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md transition-all rounded-xl">
              <div className="relative h-56 rounded-lg overflow-hidden mb-5 bg-slate-900">
                <img
                  src={bridgeConsoleImg}
                  alt="Modern ship bridge navigation console"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/90 via-[#0a192f]/30 to-transparent flex items-end p-4">
                  <span className="px-3 py-1 rounded bg-[#1b64b8] text-white text-xs font-bold uppercase tracking-wider">
                    STCW 2010 Manila Amendments
                  </span>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Operational &amp; Officer Competency
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed flex-1">
                Comprehensive bridge, safety, and engine-room programmes aligned with the latest IMO conventions
                and 2010 Manila Amendments.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="card p-6 flex flex-col bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md transition-all rounded-xl">
              <div className="relative h-56 rounded-lg overflow-hidden mb-5 bg-slate-900">
                <img
                  src={cargoAerialImg}
                  alt="Container vessel at sea"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/90 via-[#0a192f]/30 to-transparent flex items-end p-4">
                  <span className="px-3 py-1 rounded bg-[#dfa716] text-slate-950 text-xs font-bold uppercase tracking-wider">
                    Blended &amp; 24/7 E-Learning
                  </span>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Flexible Classroom &amp; Online Access
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed flex-1">
                Combine structured classroom sessions with lifetime access to our 24/7 online learning platform
                from any port or vessel.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="card p-6 flex flex-col bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-950 shadow-sm hover:shadow-md transition-all rounded-xl">
              <div className="relative h-56 rounded-lg overflow-hidden mb-5 bg-slate-900">
                <img
                  src={vesselRadarImg}
                  alt="Maritime vessel radar mast"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/90 via-[#0a192f]/35 to-transparent flex items-end p-4">
                  <span className="px-3 py-1 rounded bg-slate-900/90 border border-white/30 text-white text-xs font-bold uppercase tracking-wider">
                    ISO 9001:2015 · AMP Authorized
                  </span>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Official Quality &amp; Accreditation
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed flex-1">
                Certified by GCL International (UKAS 5965 · Cert. No. 82Q17841) and authorized by the Panama
                Maritime Authority (AMP).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 : Regional & Global Presence Dark Ocean Banner (inspired by reference map section) */}
      <section className="relative py-16 md:py-20 bg-[#071830] text-white overflow-hidden">
        <div className="container-app">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-sky-800/60 shadow-2xl bg-[#040e1d]">
                <img
                  src={presenceMapImg}
                  alt="Panama maritime network across the Americas"
                  className="w-full h-64 sm:h-80 object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071830]/80 via-transparent to-transparent pointer-events-none" />
              </div>
            </div>

            <div className="lg:col-span-6">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#dfa716]">
                Global Maritime Presence · Panama Hub
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                Serving the Americas &amp; International Shipping Fleets
              </h2>
              <p className="mt-4 text-sky-100 text-base leading-relaxed">
                Positioned at the heart of Panama’s maritime corridor, {SITE.name} supports shipping companies,
                crewing agencies, and seafarers across North, Central, and South America, the Caribbean, and global fleets.
              </p>
              <p className="mt-3 text-sky-200/90 text-sm leading-relaxed">
                Constant maritime traffic through the Panama Canal keeps our instructors connected to current
                international port-state inspections, vessel technologies, and operational safety standards.
              </p>

              <div className="mt-6 flex flex-wrap gap-6 pt-5 border-t border-white/15 text-sm font-semibold text-white">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#dfa716]" />
                  Panama City, Republic of Panama
                </span>
                <span className="inline-flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#dfa716]" />
                  40+ Nationalities Trained
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 : Training Scope Checklist + Why Choose PMTS Strip */}
      <section className="relative py-16 md:py-20 bg-slate-50 dark:bg-[#0c1f38] border-y border-sky-100 dark:border-sky-950 transition-colors duration-200">
        <div className="container-app">
          <div className="max-w-2xl mb-10">
            <span className="section-label">Scope of Training</span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
              Core STCW &amp; MLC Programmes
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 bg-white dark:bg-[#112240] p-7 sm:p-9 rounded-2xl border border-sky-200/80 dark:border-sky-900/70 shadow-sm">
            {TRAINING_SCOPE.map((item) => (
              <div key={item} className="flex items-start gap-3">
                <CheckSquare className="w-5 h-5 text-[#1b64b8] dark:text-[#dfa716] shrink-0 mt-0.5" />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{item}</span>
              </div>
            ))}
          </div>

          {/* 5-Column Why Choose PMTS Strip */}
          <div className="mt-16 text-center">
            <span className="section-label">Why Choose {SITE.shortName}</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-10">
              Comprehensive Training. Proven Compliance.
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {WHY_PMTS.map((item) => (
                <div
                  key={item.title}
                  className="p-5 rounded-xl bg-white dark:bg-[#112240] border border-sky-100 dark:border-sky-900/70 flex flex-col items-center text-center"
                >
                  <div className="w-11 h-11 rounded-lg bg-[#1b64b8] text-white flex items-center justify-center mb-3.5 shadow-sm">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">{item.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 : Quick Access Modules */}
      <section className="relative py-16 md:py-20 bg-white dark:bg-[#0a192f] transition-colors duration-200">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="section-label">Digital Services</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Course Catalog, Registration &amp; Verification
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 text-base sm:text-lg">
              Direct access to our 50+ STCW courses, online enrollment, certificate verification, and faculty portal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: BookOpen,
                to: '/courses',
                title: 'Course Catalog',
                desc: 'Browse 50+ STCW and MLC programmes from Basic Safety to Senior Officer ranks.',
                cta: 'View Courses',
              },
              {
                icon: GraduationCap,
                to: '/register',
                title: 'Online Registration',
                desc: 'Select your modules, review tuition fees, and complete enrollment online.',
                cta: 'Register Now',
              },
              {
                icon: ShieldCheck,
                to: '/verification',
                title: 'Certificate Verification',
                desc: 'Verify official certificate authenticity using certificate number or ID.',
                cta: 'Verify Certificate',
              },
              {
                icon: CheckCircle2,
                to: '/volunteers',
                title: 'Become an Instructor',
                desc: 'Join our qualified maritime faculty and share your sea-going expertise.',
                cta: 'Apply to Teach',
              },
            ].map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="card p-7 flex flex-col group hover:-translate-y-1 bg-white dark:bg-[#112240] border border-sky-200 dark:border-sky-900/70 hover:border-[#1b64b8] shadow-sm hover:shadow-md transition-all rounded-xl"
              >
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-[#1b64b8] dark:text-sky-300 mb-5 group-hover:bg-[#1b64b8] group-hover:text-white transition-all">
                  <card.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{card.title}</h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed flex-1">{card.desc}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[#1b64b8] dark:text-[#dfa716] font-bold text-sm group-hover:gap-2.5 transition-all">
                  {card.cta}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6 : Split Dark Verification & Contact Banner (inspired by reference split banner) */}
      <section className="relative bg-[#071326] text-white border-t border-sky-950">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 px-6 sm:px-12 lg:px-16 py-14 md:py-16 flex flex-col justify-center bg-[#060f1d]">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#dfa716] mb-2">
              Official Portal &amp; Contact
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              {SITE.name}
            </h2>
            <p className="text-sm text-sky-100 leading-relaxed max-w-lg mb-6">
              Instantly verify STCW certificate authenticity online or reach our Panama City admissions desk
              for corporate crew bookings and individual course inquiries.
            </p>

            <div className="space-y-3 text-sm text-sky-100 mb-8">
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#dfa716] shrink-0" />
                <span>{SITE.address ? `${SITE.address}, ${SITE.country}` : SITE.country}</span>
              </div>
              {SITE.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#dfa716] shrink-0" />
                  <a href={`tel:${SITE.phone.replace(/\s/g, '')}`} className="hover:underline text-white font-medium">
                    {SITE.phone}
                  </a>
                </div>
              )}
              {SITE.emails.map((email) => (
                <div key={email} className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#dfa716] shrink-0" />
                  <a href={`mailto:${email}`} className="hover:underline text-white font-medium">
                    {email}
                  </a>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/verification"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#dfa716] text-slate-950 font-bold hover:bg-[#ebd06c] transition-all"
              >
                <Search className="w-4 h-4" />
                Verify Certificate
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900/70 hover:bg-slate-900 text-white font-bold border border-white/60 transition-all"
              >
                Contact Admissions
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-full overflow-hidden">
            <img
              src={cargoAerialImg}
              alt="Container ship sailing in deep blue ocean"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(135deg, rgba(6, 15, 29, 0.72), rgba(10, 25, 47, 0.45))',
              }}
            />
            <div className="relative z-10 h-full flex items-end p-8 sm:p-12">
              <div className="bg-slate-950/75 backdrop-blur-md border border-white/20 rounded-xl p-5 max-w-sm">
                <p className="text-xs uppercase tracking-widest text-[#dfa716] font-bold mb-1">
                  AMP &amp; ISO 9001:2015
                </p>
                <p className="text-sm text-white font-medium leading-relaxed">
                  International maritime training &amp; certificate verification trusted by seafarers since 1998.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
