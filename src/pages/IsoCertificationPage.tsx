import { useState } from 'react';
import { Printer, X, ZoomIn } from 'lucide-react';
import pmtsSealWhite from '@/assets/pmts-seal-white.png';
import shipBridgeSkyImg from '@/assets/home/ship-bridge-sky.jpg';

function IsoCertificateSheet() {
  return (
    <div className="text-slate-900 font-sans select-none">
      {/* En-tête : logo GCL à gauche + carré QR stylisé à droite */}
      <div className="flex items-start justify-between mb-6">
        <div className="bg-[#365475] text-white px-4 py-2.5 inline-flex flex-col items-center">
          <div className="text-2xl font-light tracking-wider leading-none">
            GCL<sup className="text-[10px]">®</sup>
          </div>
          <div className="text-[7px] tracking-[0.22em] uppercase mt-1 text-white/90">
            INTERNATIONAL
          </div>
        </div>

        <svg viewBox="0 0 36 36" className="w-9 h-9 text-slate-800" aria-hidden="true">
          <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="5" y="5" width="4" height="4" fill="currentColor" />
          <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="27" y="5" width="4" height="4" fill="currentColor" />
          <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="5" y="27" width="4" height="4" fill="currentColor" />
          <path
            d="M15 4h5v4h-5zM15 12h4v4h-4zM20 15h4v5h-4zM14 21h6v4h-6zM24 18h5v4h-5zM26 26h7v7h-7zM16 28h5v5h-5z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* Corps du certificat */}
      <div className="text-center space-y-2.5">
        <h2 className="text-2xl sm:text-[26px] italic font-serif text-slate-800">
          Certificate of Registration
        </h2>

        <p className="text-[11px] italic text-slate-600 pt-1">This is to certify that the</p>
        <p className="text-xs sm:text-sm font-bold tracking-wide text-slate-900 uppercase">
          QUALITY MANAGEMENT SYSTEM
        </p>
        <p className="text-[11px] italic text-slate-600">of</p>
        <div>
          <p className="text-xs sm:text-sm font-bold text-slate-900 uppercase">
            PANAMA MARITIME TRAINING SERVICES
          </p>
          <p className="text-[9.5px] font-semibold text-slate-700 mt-0.5">
            77 Street, San Francisco, No. 26, PANAMA
          </p>
        </div>

        <p className="text-[11px] italic text-slate-600">for</p>
        <p className="text-[11px] sm:text-xs font-bold text-slate-900 max-w-md mx-auto leading-snug">
          Training, Certification &amp; Assessment of Seafarers’ Proficiencies based on the STCW’78 Code as Amended,
          national and international regulations.
        </p>

        <p className="text-[11px] italic text-slate-600 pt-1">
          has been assessed and registered against the provisions of
        </p>
        <p className="text-sm sm:text-base font-bold text-slate-900">ISO 9001:2015</p>
        <p className="text-[11px] italic text-slate-600">International Standard</p>
        <p className="text-[11px] italic text-slate-600 pt-1">with</p>
      </div>

      {/* Détails & dates */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px] leading-relaxed text-slate-800 max-w-md mx-auto">
        <div className="space-y-1">
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Registration Number:</span>
            <span className="font-semibold">82Q17841</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Project:</span>
            <span className="font-semibold">87-17841-4-Q</span>
          </div>
          <div className="pt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-slate-600">Certification Approved By:</div>
              <div className="font-semibold mt-1">Doug Page-Symonds</div>
              <div className="text-slate-600">Chief Executive Officer</div>
            </div>
            <svg viewBox="0 0 80 34" className="w-16 h-8 text-slate-800 shrink-0" aria-hidden="true">
              <path
                d="M6 26 C18 6, 30 6, 26 24 C24 30, 14 26, 20 18 C28 10, 46 14, 52 18 C60 22, 68 12, 74 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Cycle Start Date:</span>
            <span className="font-semibold">31 August 2025</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Approval Date:</span>
            <span className="font-semibold">8 August 2025</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Issue Date:</span>
            <span className="font-semibold">8 August 2025</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Expiry Date:</span>
            <span className="font-semibold">31 August 2028</span>
          </div>
        </div>
      </div>

      {/* Pied de certificat : IAF + UKAS + mention légale GCL + sceau hologramme */}
      <div className="mt-7 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-11 h-7 rounded-full bg-[#365475] text-white flex items-center justify-center text-[10px] font-bold tracking-wider">
            IAF
          </div>
          <div className="border border-[#365475] px-1.5 py-0.5 text-center text-[#365475] leading-none">
            <div className="text-[7px] font-bold">UKAS</div>
            <div className="text-[5px]">MANAGEMENT</div>
            <div className="text-[6px] font-bold mt-0.5">5965</div>
          </div>
        </div>

        <div className="flex-1 min-w-[170px] text-[7.5px] leading-tight text-center text-slate-600">
          This certificate remains the property of GCL International Ltd. Registration is subject to the Scheme Rules
          which are published at www.gcl.uk.
          <div className="font-bold text-slate-800 mt-1">GCL INTERNATIONAL LTD</div>
          <div>Level 1, Devonshire House, One Mayfair Place, Mayfair, London, W1J 8AJ, United Kingdom.</div>
        </div>

        <div className="text-center shrink-0">
          <div className="w-10 h-10 mx-auto rounded-[2px] bg-gradient-to-br from-amber-200 via-amber-500 to-amber-300 border border-amber-600/40" />
          <div className="text-[7px] font-semibold text-slate-700 mt-0.5 leading-tight">
            S/N: 80030443
            <br />
            PIN: 14081850
          </div>
        </div>
      </div>
    </div>
  );
}

export default function IsoCertificationPage() {
  const [zoomOpen, setZoomOpen] = useState(false);

  return (
    <div className="pt-16 md:pt-24">
      {/* Bandeau passerelle sur ciel bleu + filigrane PMTS à droite */}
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
            ISO Certification
          </h1>
          <p className="mt-3 text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Panama Maritime Training Services, Inc. has been certified by Global Group to provide training for
            Certificate of Competency for maritime administrations.
          </p>

          <div className="mt-8">
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="group relative block w-full max-w-[580px] text-left bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow px-6 sm:px-10 py-8 sm:py-10 cursor-zoom-in"
              title="Click to enlarge or print ISO 9001:2015 Certificate"
            >
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-600 text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-3.5 h-3.5" /> Enlarge
              </span>
              <IsoCertificateSheet />
            </button>
          </div>
        </div>
      </section>

      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start justify-center p-4 sm:p-8 overflow-y-auto"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative bg-white w-full max-w-2xl rounded shadow-2xl p-6 sm:p-10 my-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200 print:hidden">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                GCL International — ISO 9001:2015 Certificate of Registration (82Q17841)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#104e96] text-white text-xs font-medium hover:bg-[#0d3d7a]"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setZoomOpen(false)}
                  className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <IsoCertificateSheet />
          </div>
        </div>
      )}
    </div>
  );
}
