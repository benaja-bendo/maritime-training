import pmtsSealWhite from '@/assets/pmts-seal-white.png';
import shipBridgeSkyImg from '@/assets/home/ship-bridge-sky.jpg';
import pmaResolutionPage1 from '@/assets/home/pma-resolution-p1.jpg';

export default function PmaResolutionPage() {
  return (
    <div className="pt-16 md:pt-24">
      {/* Bandeau image passerelle sur ciel bleu + filigrane PMTS à droite */}
      <div className="relative h-32 sm:h-40 md:h-44 overflow-hidden bg-[#1b64b8]">
        <img
          src={shipBridgeSkyImg}
          alt="Panama Maritime Training Services vessel bridge"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#104e96]/25 via-transparent to-[#104e96]/20 pointer-events-none" />
        <div className="container-app max-w-5xl relative h-full">
          <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-28 h-28 sm:w-36 sm:h-36 pointer-events-none opacity-35">
            <img src={pmtsSealWhite} alt="" className="w-full h-full object-contain" />
          </div>
        </div>
      </div>

      {/* Corps blanc principal */}
      <section className="py-12 md:py-16 bg-white dark:bg-[#0a192f] transition-colors">
        <div className="container-app max-w-4xl">
          <h1 className="text-2xl sm:text-[28px] font-medium text-[#2c6fbb] dark:text-sky-300">
            Panama Maritime Authority Resolution
          </h1>
          <p className="mt-3 text-[15px] text-slate-600 dark:text-slate-300">
            Click the image below to view the Panama Maritime Authority Resolution No. DGGM-CFM-017-2024 of 3 April 2024.
          </p>

          <div className="mt-8">
            <a
              href="/pma-resolution.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="block max-w-[660px] bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow"
              title="Open full PDF (Resolución No. DGGM-CFM-017-2024)"
            >
              <img
                src={pmaResolutionPage1}
                alt="Autoridad Marítima de Panamá — Resolución No. DGGM-CFM-017-2024"
                className="w-full h-auto block"
              />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
