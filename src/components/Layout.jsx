import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import CitySelectorModal from './CitySelectorModal';

export default function Layout({ children }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 transition-colors duration-200 dark:bg-[#09090B] dark:text-zinc-100">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CitySelectorModal />
    </div>
  );
}
