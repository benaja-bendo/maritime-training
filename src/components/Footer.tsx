import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import pmtsSealWhite from '@/assets/pmts-seal-white.png';

export default function Footer() {
  const [subEmail, setSubEmail] = useState('');
  const [subName, setSubName] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!subEmail) return;
    setSubscribed(true);
  };

  return (
    <footer className="relative bg-[#1974d8] dark:bg-[#0f3a6e] text-white overflow-hidden">
      <div className="container-app max-w-6xl relative z-10 py-14 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
        {/* Colonne 1 : Sceau blanc transparent + texte de présentation */}
        <div className="md:col-span-5 flex flex-col sm:flex-row items-start gap-5">
          <img
            src={pmtsSealWhite}
            alt="Panama Maritime Training Services, Inc."
            className="w-32 h-32 sm:w-36 sm:h-36 shrink-0 object-contain"
          />
          <p className="text-sm text-white/95 leading-relaxed">
            <strong className="font-bold text-white">Panama Maritime Training Services, Inc.</strong> is a maritime
            training company established in 1998 authorized by the Panama Maritime Authority and other maritime
            administrations to conduct training on STCW courses, including the 2010 Manila Amendments.
          </p>
        </div>

        {/* Colonne 2 : Liens avec flèches » */}
        <div className="md:col-span-3">
          <ul className="divide-y divide-white/25 text-sm text-white/95">
            <li>
              <Link to="/courses" className="py-2.5 flex items-center gap-1.5 hover:text-white transition-colors">
                <span>Cursos para marinos</span> <span className="font-bold">»</span>
              </Link>
            </li>
            <li>
              <Link to="/register" className="py-2.5 flex items-center gap-1.5 hover:text-white transition-colors">
                <span>Apply for our courses</span> <span className="font-bold">»</span>
              </Link>
            </li>
            <li>
              <Link to="/contact#location" className="py-2.5 flex items-center gap-1.5 hover:text-white transition-colors">
                <span>Location</span> <span className="font-bold">»</span>
              </Link>
            </li>
            <li>
              <Link to="/contact" className="py-2.5 flex items-center gap-1.5 hover:text-white transition-colors">
                <span>Contact Us</span> <span className="font-bold">»</span>
              </Link>
            </li>
            <li>
              <Link to="/about" className="py-2.5 flex items-center gap-1.5 hover:text-white transition-colors">
                <span>Privacy Policy</span> <span className="font-bold">»</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Colonne 3 : Newsletter */}
        <div className="md:col-span-4">
          <p className="text-sm text-white/95 leading-relaxed mb-3.5">
            Subscribe to our newsletter to receive up-to-date information on STCW courses and maritime news.
          </p>

          {subscribed ? (
            <div className="p-3.5 rounded-[2px] bg-white/20 border border-white/30 text-white text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Thank you for subscribing to the PMTS newsletter!</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <input
                type="email"
                required
                placeholder="Your Email"
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-[2px] bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-white/60"
              />
              <input
                type="text"
                placeholder="Your Name"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                className="w-full h-10 px-3 rounded-[2px] bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-white/60"
              />
              <button
                type="submit"
                className="px-10 py-2.5 rounded-[2px] bg-[#104e96] text-white text-sm font-medium border border-white/70 hover:bg-[#0d3f7a] transition-colors"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Barre inférieure sombre */}
      <div className="relative z-10 bg-[#104e96] dark:bg-[#092952]">
        <div className="container-app py-4 text-center text-[13px] text-white/90">
          © Panama Maritime Training Services, Inc. 1998 - {new Date().getFullYear()}. All rights reserved.{' '}
          <Link to="/about" className="text-sky-200 hover:underline">
            Privacy Policy »
          </Link>
        </div>
      </div>
    </footer>
  );
}
