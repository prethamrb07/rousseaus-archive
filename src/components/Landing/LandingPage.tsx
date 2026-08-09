import { useEffect, useState, useRef } from 'react';
import { Globe } from 'lucide-react';
import { SpiralAnimation } from '../ui/spiral-animation';
import { ColorBends } from '../ui/ColorBends';
import { DotField } from '../ui/DotField';

function InstagramIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function TwitterIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

interface LandingPageProps {
  onEnterApp: () => void;
  onAuthOpen: (mode: 'login' | 'signup', email?: string) => void;
  isAuthenticated?: boolean;
}

export function LandingPage({ onEnterApp, onAuthOpen, isAuthenticated = false }: LandingPageProps) {
  const [isEntering, setIsEntering] = useState(false);
  const [showSpiral, setShowSpiral] = useState(false);
  const [buttonCenter, setButtonCenter] = useState<{ x: number; y: number } | undefined>(undefined);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleEnterClick = () => {
    if (buttonRef.current) {
      const btnRect = buttonRef.current.getBoundingClientRect();
      const heroEl = buttonRef.current.closest('.landing-hero');
      if (heroEl) {
        const heroRect = heroEl.getBoundingClientRect();
        const x = btnRect.left + btnRect.width / 2 - heroRect.left;
        const y = btnRect.top + btnRect.height / 2 - heroRect.top;
        setButtonCenter({ x, y });
      } else {
        const x = btnRect.left + btnRect.width / 2;
        const y = btnRect.top + btnRect.height / 2;
        setButtonCenter({ x, y });
      }
    }

    setShowSpiral(true);
    setIsEntering(true);

    // Trigger the actual app entrance after the animation plays
    setTimeout(() => {
      onEnterApp();
    }, 2000);
  };


  /* Scroll-reveal: toggle .in-view when sections enter the viewport */
  useEffect(() => {
    const sections = document.querySelectorAll('.landing-scroll-fade');
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { threshold: 0.15 },
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const navLinks = [
    { label: 'News', target: '.landing-news' },
    { label: 'Upcoming', target: '.landing-upcoming' },
  ];
  const newsItems = [
    {
      label: 'Focus Mode',
      title: 'Fullscreen study sessions stay locked until the assignment is complete.',
      text: 'Use adjustable focus and break timers to protect deep work without losing the task context.',
    },
    {
      label: 'Priority Engine',
      title: 'Late assignments are automatically treated as high priority.',
      text: 'Rousseau watches due dates, score weight, effort, and urgency so the next task is obvious.',
    },
    {
      label: 'Cloud Accounts',
      title: 'Planner data now syncs through Supabase with secure sign-in.',
      text: 'Assignments follow each student account, with verified recovery links for password resets.',
    },
  ];
  const upcomingItems = [
    {
      label: 'Calendar View',
      title: 'A full monthly calendar for seeing every assignment at once.',
      text: 'Scan the whole week or month before choosing what to tackle next.',
    },
    {
      label: 'Study Streaks',
      title: 'Gentle progress tracking for consistent focus sessions.',
      text: 'Celebrate steady work without turning school into a scoreboard.',
    },
    {
      label: 'AI Chatbot',
      title: 'A friendly assistant for brainstorming, outlining, and understanding assignments.',
      text: 'Ask questions, get suggestions, or just talk through a tricky problem to find your next step.',
    },
  ];
  const scrollToSection = (target: string) => {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="landing-page bg-black">
      <section className="landing-hero">
        {/* ColorBends: animated monochrome shader background, always visible */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <ColorBends
            color="#ffffff"
            speed={0.2}
            frequency={1.0}
            noise={0.15}
            bandWidth={0.14}
            rotation={90}
            fadeTop={0.75}
            iterations={1}
            intensity={1.3}
          />
        </div>

        {/* DotField: interactive dots on top of ColorBends */}
        <div className="absolute inset-0 z-[1] overflow-hidden">
          <DotField
            dotRadius={0.6}
            dotSpacing={18}
            cursorRadius={500}
            bulgeStrength={67}
            glowRadius={160}
            sparkle={false}
            waveAmplitude={0}
          />
        </div>

        {/* Spiral: shown only on Enter click, on top of dot field */}
        {showSpiral && (
          <div className="absolute inset-0 z-[2] overflow-hidden">
            <SpiralAnimation center={buttonCenter} />
          </div>
        )}

        <div className={`landing-hero-overlay transition-opacity duration-1000 ${isEntering ? 'opacity-30' : 'opacity-100'}`} />

        <nav className={`landing-nav landing-fade-in landing-delay-1 transition-all duration-1000 ${isEntering ? 'opacity-0 pointer-events-none translate-y-[-10px]' : 'opacity-100 translate-y-0'}`}>
          <div className="landing-nav-bar liquid-glass">
            <div className="landing-nav-left">
              <button
                type="button"
                className="landing-brand"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <Globe size={32} className="text-white" />
                <span>Rousseau's Archive</span>
              </button>
              <div className="landing-nav-links">
                {navLinks.map(({ label, target }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => scrollToSection(target)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="landing-auth-actions">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleEnterClick}
                  className="landing-login-btn liquid-glass"
                >
                  Enter Archive
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onAuthOpen('signup')}
                  >
                    Sign Up
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuthOpen('login')}
                    className="landing-login-btn liquid-glass"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>

        <div className={`landing-hero-content landing-fade-up landing-delay-2 transition-all duration-1000 ${isEntering ? 'opacity-0 scale-95 pointer-events-none translate-y-[-15px]' : 'opacity-100 scale-100 translate-y-[-6%]'}`}>
          <h1>Rousseau's Archive</h1>
          <p>Plan smarter, focus deeper, and let every assignment find its place.</p>
        </div>

        <div className="landing-hero-bottom landing-fade-up landing-delay-3">
          <button
            ref={buttonRef}
            type="button"
            onClick={handleEnterClick}
            disabled={isEntering}
            className="
              text-white text-2xl tracking-[0.2em] uppercase font-extralight
              transition-all duration-700
              hover:tracking-[0.3em] animate-pulse
            "
          >
            Enter the Archive
          </button>
        </div>

        <div className={`landing-social-row landing-fade-up landing-delay-4 transition-all duration-1000 ${isEntering ? 'opacity-0 pointer-events-none translate-y-[10px]' : 'opacity-100 translate-y-0'}`}>
          {(
            [
              { label: 'Instagram', Icon: InstagramIcon },
              { label: 'Twitter', Icon: TwitterIcon },
              { label: 'Website', Icon: Globe },
            ] as const
          ).map(({ label, Icon }) => (
            <button
              key={label}
              type="button"
              className="landing-social-btn liquid-glass"
              aria-label={label}
            >
              <Icon size={22} />
            </button>
          ))}
        </div>
      </section>

      <section className="landing-news landing-scroll-fade" aria-label="News">
        <div className="landing-news-inner">
          <div className="landing-news-heading landing-fade-up">
            <span>Latest from the Archive</span>
            <h2>What changed recently</h2>
            <p>New planning tools, study-mode improvements, and account features for a calmer homework workflow.</p>
          </div>

          <div className="landing-news-grid">
            {newsItems.map((item) => (
              <article key={item.label} className="landing-news-card liquid-glass">
                <span>{item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-upcoming landing-scroll-fade" aria-label="Upcoming Features">
        <div className="landing-news-inner">
          <div className="landing-news-heading landing-fade-up">
            <span>Roadmap</span>
            <h2>Upcoming Features</h2>
            <p>More ways to see your year, understand your workload, and make the planner feel personal.</p>
          </div>

          <div className="landing-news-grid">
            {upcomingItems.map((item) => (
              <article key={item.label} className="landing-news-card landing-upcoming-card liquid-glass">
                <span>{item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
