import { Link } from 'react-router-dom';
import { ArrowRight, Globe, Award, Users, Waves, BookOpen, ShieldCheck } from 'lucide-react';
import { SITE } from '@/config/site';
import heroShipImg from '@/assets/home/hero-ship.jpg';

export default function Hero() {
  return (
    <section
      id="home"
      className="relative min-h-[82vh] md:min-h-[86vh] flex items-center overflow-hidden bg-[#071326] text-white"
    >
      {/* Background maritime container ship photography — responsive framing */}
      <img
        src={heroShipImg}
        alt="Container vessel navigating open sea"
        className="absolute inset-0 w-full h-full object-cover object-center md:object-[70%_center] pointer-events-none select-none"
      />

      {/* Strong directional dark navy gradient overlay for crisp white text contrast on desktop & mobile */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6, 17, 36, 0.94) 0%, rgba(8, 22, 46, 0.86) 52%, rgba(8, 22, 46, 0.62) 100%)',
        }}
      />

      <div className="container-app relative z-10 pt-28 pb-24 md:pt-36 md:pb-28">
        <div className="max-w-3xl text-center md:text-left mx-auto md:mx-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white text-xs font-bold uppercase tracking-wider mb-6">
            <ShieldCheck className="w-4 h-4 text-[#dfa716]" />
            <span>{SITE.name} · AMP Authorized</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.08] tracking-tight drop-shadow-sm">
            STCW Courses &amp; Maritime Certification
          </h1>

          <p className="mt-3 text-xs sm:text-sm uppercase tracking-[0.2em] text-[#ebd06c] font-bold">
            IMO Standards · 2010 Manila Amendments · ISO 9001:2015
          </p>

          <p className="mt-5 text-base sm:text-lg text-sky-100 leading-relaxed max-w-2xl font-normal">
            Structured maritime training programmes for deck officers, marine engineers, and offshore crews.
            Accredited by the Panama Maritime Authority (AMP) with classroom and 24/7 blended e-learning.
          </p>

          <div className="mt-8 flex flex-wrap justify-center md:justify-start gap-4">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-[#dfa716] text-slate-950 font-bold shadow-md hover:bg-[#ebd06c] hover:shadow-lg transition-all active:scale-[0.98]"
            >
              Register Today
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-slate-900/70 hover:bg-slate-900/90 text-white font-bold border-2 border-white shadow-sm transition-all active:scale-[0.98]"
            >
              <BookOpen className="w-4 h-4" />
              Check Our Courses
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-2xl border-t border-white/20 pt-6">
            {[
              { icon: Award, value: '50+', label: 'Certified Courses' },
              { icon: Users, value: '2,000+', label: 'Certified Graduates' },
              { icon: Globe, value: '40+', label: 'Nationalities' },
              { icon: Waves, value: '1998', label: 'Founded in Panama' },
            ].map((stat) => (
              <div key={stat.label} className="text-center md:text-left">
                <stat.icon className="w-5 h-5 text-[#dfa716] mb-1.5 mx-auto md:mx-0" />
                <div className="text-2xl font-extrabold text-white">{stat.value}</div>
                <div className="text-xs text-sky-100 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
