import { Link } from 'react-router-dom';
import { SITE } from '@/config/site';

// Bandeau d'accueil : fond bleu uni, titre centré et deux boutons.
// Les mentions et chiffres sont ceux du site précédent, repris tels quels (choix du client).
export default function Hero() {
  return (
    <section id="home" className="relative bg-[#1a5aa6] dark:bg-[#0f3a6e] text-white pt-16 md:pt-20">
      <div className="container-app text-center py-16 md:py-24">
        <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#f3d56b] font-semibold">
          {SITE.name} · AMP Authorized
        </p>
        <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
          STCW Courses &amp; Maritime Certification
        </h1>
        <p className="mt-3 text-xs sm:text-sm uppercase tracking-[0.2em] text-white/80 font-semibold">
          IMO Standards · 2010 Manila Amendments · ISO 9001:2015
        </p>
        <p className="mt-6 text-lg sm:text-xl text-white/95 max-w-2xl mx-auto leading-snug">
          Structured maritime training programmes for deck officers, marine engineers, and offshore crews.
          Accredited by the Panama Maritime Authority (AMP) with classroom and 24/7 blended e-learning.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-7">
          <Link
            to="/courses"
            className="w-56 py-3 rounded-sm bg-[#3a7cc9] border border-white/90 text-white text-[15px] shadow-sm hover:bg-[#4a8bd6] transition-colors"
          >
            Check Our Courses
          </Link>
          <Link
            to="/register"
            className="w-56 py-3 rounded-sm bg-[#c99a0c] border border-white/90 text-white text-[15px] shadow-sm hover:bg-[#d8a915] transition-colors"
          >
            Register Today
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-2xl mx-auto border-t border-white/25 pt-6">
          {[
            { value: '50+', label: 'Certified Courses' },
            { value: '2,000+', label: 'Certified Graduates' },
            { value: '40+', label: 'Nationalities' },
            { value: '1998', label: 'Founded in Panama' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-white/80">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
