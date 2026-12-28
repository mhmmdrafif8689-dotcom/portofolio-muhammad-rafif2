import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AboutAndEducation } from './components/AboutAndEducation';
import { AdminAuthGate } from './components/admin/AdminAuthGate';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ContactAndFooter } from './components/ContactAndFooter';
import { HeroSection } from './components/HeroSection';
import { IntroScreen } from './components/IntroScreen';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';
import { Navbar } from './components/Navbar';
import { ShowcaseSection } from './components/ShowcaseSection';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { MusicProvider, useMusic } from './context/MusicContext';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

function PortfolioShell() {
  const { data, isSupabaseReady, session, localDraftUnlocked } = usePortfolio();
  const { enableAndPlay } = useMusic();

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminPath);
  const [showIntro, setShowIntro] = useState<boolean>(() => !isAdminPath());

  useEffect(() => {
    const onPopState = () => {
      const admin = isAdminPath();
      setIsAdminRoute(admin);
      if (admin) setShowIntro(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const admin = path === '/admin';
    setIsAdminRoute(admin);
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: admin ? 'auto' : 'smooth' });
  };

  const handleIntroComplete = () => {
    setShowIntro(false);
    void enableAndPlay();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const canAccessAdmin = isSupabaseReady ? Boolean(session) : localDraftUnlocked;

  return (
    <div className="relative min-h-screen bg-[#020612] text-slate-100">
      <StarfieldCanvas />

      {isAdminRoute ? (
        canAccessAdmin ? (
          <AdminDashboard onPreviewSite={() => navigateTo('/')} />
        ) : (
          <AdminAuthGate onBackToSite={() => navigateTo('/')} />
        )
      ) : (
        <>
          <AnimatePresence>
            {showIntro && <IntroScreen onComplete={handleIntroComplete} />}
          </AnimatePresence>

          <Navbar brandName={data.profile.full_name} />

          <main className="relative z-10">
            <HeroSection
              profile={data.profile}
              socialLinks={data.socialLinks}
              isVisible={!showIntro}
            />
            <AboutAndEducation
              profile={data.profile}
              educations={data.educations}
              skillCount={data.skills.length}
            />
            <ShowcaseSection skills={data.skills} />
            <ContactAndFooter
              profile={data.profile}
              socialLinks={data.socialLinks}
              onReplayIntro={() => setShowIntro(true)}
            />
          </main>

          {!showIntro && <MusicPlayerWidget />}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PortfolioProvider>
        <MusicProvider>
          <PortfolioShell />
        </MusicProvider>
      </PortfolioProvider>
    </MotionConfig>
  );
}
