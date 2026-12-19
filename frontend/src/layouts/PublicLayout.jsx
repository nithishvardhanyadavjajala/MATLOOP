import React from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PageTransition from '../components/PageTransition';

export default function PublicLayout({ darkHero = false, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EC] dark:bg-[#101513] text-[#171B19] dark:text-[#F2F4EF]">
      <Navbar darkHero={darkHero} />
      <main className={`flex-1 flex flex-col ${darkHero ? '' : 'pt-[72px]'}`}>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
