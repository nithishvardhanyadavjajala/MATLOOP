import React from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PageTransition from '../components/PageTransition';

export default function PublicLayout({ darkHero = false, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F4] text-[#111413]">
      <Navbar darkHero={darkHero} />
      <main className={`flex-1 ${darkHero ? '' : 'pt-[72px]'}`}>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
