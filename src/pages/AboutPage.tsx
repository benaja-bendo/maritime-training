import { Link } from 'react-router-dom';
import pmtsSealWhite from '@/assets/pmts-seal-white.png';
import shipBridgeSkyImg from '@/assets/home/ship-bridge-sky.jpg';
import panamaCanalImg from '@/assets/home/panama-canal-aerial.jpg';
import officerSextantImg from '@/assets/home/officer-sextant.jpg';
import cargoShipFrontImg from '@/assets/home/cargo-ship-front.jpg';

function SoftEdgePhoto({
  src,
  alt,
  watermarkCorner,
}: {
  src: string;
  alt: string;
  watermarkCorner: 'br' | 'tl' | 'tr';
}) {
  const pos =
    watermarkCorner === 'br'
      ? 'bottom-2 right-2'
      : watermarkCorner === 'tl'
        ? 'top-2 left-2'
        : 'top-2 right-2';

  return (
    <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-white dark:bg-[#0a192f]">
      <img src={src} alt={alt} className="w-full h-full object-cover object-center" loading="lazy" />
      <div className="absolute inset-0 bg-gradient-to-r from-white/50 via-transparent to-white/50 dark:from-[#0a192f]/50 dark:to-[#0a192f]/50 pointer-events-none" />
      <div className={`absolute ${pos} w-14 h-14 pointer-events-none opacity-45`}>
        <img src={pmtsSealWhite} alt="" className="w-full h-full object-contain" />
      </div>
    </div>
  );
}

export default function AboutPage() {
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

      {/* Corps blanc principal : 3 blocs alternés fidèles aux captures */}
      <section className="py-12 md:py-16 bg-white dark:bg-[#0a192f] transition-colors">
        <div className="container-app max-w-4xl">
          <h1 className="text-2xl sm:text-[28px] font-medium text-[#2c6fbb] dark:text-sky-300">
            Panama Maritime Training Services
          </h1>

          <div className="mt-8 space-y-12 text-[15px] leading-[1.75] text-slate-600 dark:text-slate-300">
            {/* Ligne 1 : Texte à gauche + Pont des Amériques / Canal de Panama à droite */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-7">
                <p>
                  Panama Maritime Training Services was founded in 1998 in the Republic of Panama to provide seafarers
                  and aspiring seafarers with courses on the Standard of Training, Certification and Watchkeeping, in
                  accordance with strict regulations established by administrations such as the Panama Maritime
                  Authority and Honduras Merchant Marine. Today, PMTS has opened several offices around the world to
                  serve seafarers internationally.{' '}
                  <Link to="/pma-resolution" className="text-[#4a8fd6] hover:underline">
                    Click here to view our Panama Maritime Authority authentication certificate.
                  </Link>
                </p>
              </div>
              <div className="md:col-span-5">
                <SoftEdgePhoto
                  src={panamaCanalImg}
                  alt="Bridge of the Americas and Panama Canal entrance"
                  watermarkCorner="br"
                />
              </div>
            </div>

            {/* Ligne 2 : Officier au sextant à gauche + Texte à droite */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5 order-2 md:order-1">
                <SoftEdgePhoto
                  src={officerSextantImg}
                  alt="Maritime officer using a sextant on ship bridge"
                  watermarkCorner="tl"
                />
              </div>
              <div className="md:col-span-7 order-1 md:order-2">
                <p>
                  PMTS’s mission is to provide up-to-date courses in the most effective manner possible in order to
                  prepare highly qualified seafarers worldwide. To achieve this goal, PMTS has invested in new
                  technologies and facilities to provide students with state-of-the-art facilities equipped with
                  navigation and engine simulators, as well as lifetime access to online video and text material.{' '}
                  <a
                    href="/pma-resolution.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#4a8fd6] hover:underline"
                  >
                    Click here to download Resolution No. DGGM-CFM-017-2024
                  </a>{' '}
                  for a certified list of courses authorized by the Panama Maritime Authority.
                </p>
              </div>
            </div>

            {/* Ligne 3 : Texte à gauche + Porte-conteneurs en mer à droite */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-7">
                <p>
                  Shipowners, operators and seafarers expect access to high quality courses wherever they may be. PMTS
                  has partnered with several training centers around the world to provide STCW courses compliant with
                  international and open administrations such as PMA. In addition, PMTS is available to deliver courses
                  on board and on site, should the need arise.{' '}
                  <Link to="/iso-certification" className="text-[#4a8fd6] hover:underline">
                    Click here to view Panama Maritime Training Services, Inc. Global Group ISO 9001:2015
                    Certification.
                  </Link>
                </p>
              </div>
              <div className="md:col-span-5">
                <SoftEdgePhoto
                  src={cargoShipFrontImg}
                  alt="Container vessel sailing in open ocean"
                  watermarkCorner="tr"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
