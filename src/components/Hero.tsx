import { Link } from 'react-router-dom';

// Bandeau d'accueil : fond bleu uni sans couture avec la barre de navigation, titre centré et deux boutons.
export default function Hero() {
  return (
    <section id="home" className="relative bg-[#104e96] dark:bg-[#0c3c75] text-white pt-16 md:pt-24">
      <div className="container-app max-w-5xl text-center py-20 sm:py-24 md:py-28">
        <h1 className="text-4xl sm:text-5xl lg:text-[48px] font-bold leading-tight text-white">
          STCW Courses as Amended
        </h1>
        <p className="mt-5 text-base sm:text-xl text-white/95 max-w-xl mx-auto leading-relaxed">
          Maritime training programmes structured to meet your specific needs
        </p>
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
          <Link
            to="/courses"
            className="min-w-[205px] px-8 py-3 rounded-[3px] bg-[#2e78c7] border border-white/85 text-white text-[15px] font-medium hover:bg-[#3a86d5] transition-colors"
          >
            Check Our Courses
          </Link>
          <Link
            to="/register"
            className="min-w-[220px] px-8 py-3 rounded-[3px] bg-[#cfa100] border border-white/85 text-white text-[15px] font-medium hover:bg-[#ddb012] transition-colors"
          >
            Register Today
          </Link>
        </div>
      </div>
    </section>
  );
}
