import { Outlet } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScrollToTop from '@/components/ScrollToTop';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';

export default function Layout() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a192f] text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <ScrollToTop />
      <Header />
      {/* L'en-tête fixe fait 88 px ; les pages réservent déjà 64 px (80 px dès md). */}
      <main className="flex-1 pt-6 md:pt-2">
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
