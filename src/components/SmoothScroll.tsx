import { useEffect } from 'react'

/**
 * Composant SmoothScroll avec animations vanilla JS
 * Ajoute un scrollbar personnalisé avec animation et smooth scrolling
 */
export default function SmoothScroll() {
  // Animation des éléments au scroll (fade in)
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px 0px -100px 0px',
      threshold: 0.1
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('scroll-visible')
        }
      })
    }, observerOptions)

    // Observer tous les éléments avec la classe scroll-animate
    const elements = document.querySelectorAll('.scroll-animate')
    elements.forEach(el => observer.observe(el))

    return () => {
      elements.forEach(el => observer.unobserve(el))
    }
  }, [])

  return (
    <>
      <style>{`
        /* Scrollbar personnalisé */
        ::-webkit-scrollbar {
          width: 12px;
        }

        ::-webkit-scrollbar-track {
          background: linear-gradient(180deg, 
            rgba(255, 117, 31, 0.05) 0%, 
            rgba(230, 101, 16, 0.05) 100%
          );
          border-radius: 10px;
          margin: 4px 0;
        }

        ::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #ff751f, #e66510);
          border-radius: 10px;
          border: 2px solid transparent;
          background-clip: padding-box;
          transition: all 0.3s ease;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #ff8c3f, #f07520);
          border-radius: 10px;
          border: 2px solid transparent;
          background-clip: padding-box;
          box-shadow: 0 0 10px rgba(255, 117, 31, 0.5);
        }

        ::-webkit-scrollbar-thumb:active {
          background: linear-gradient(180deg, #e66510, #d55500);
          border-radius: 10px;
          border: 2px solid transparent;
          background-clip: padding-box;
        }

        /* Firefox */
        * {
          scrollbar-width: thin;
          scrollbar-color: #ff751f rgba(255, 117, 31, 0.1);
        }

        /* Smooth scroll behavior */
        html {
          scroll-behavior: smooth;
        }

        /* Animation des éléments au scroll */
        .scroll-animate {
          opacity: 0;
          transform: translateY(20px) scale(0.98);
          transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1), 
                      transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .scroll-animate.scroll-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        /* Délais pour effet en cascade */
        .scroll-animate:nth-child(1) { transition-delay: 0s; }
        .scroll-animate:nth-child(2) { transition-delay: 0.05s; }
        .scroll-animate:nth-child(3) { transition-delay: 0.1s; }
        .scroll-animate:nth-child(4) { transition-delay: 0.15s; }
        .scroll-animate:nth-child(5) { transition-delay: 0.2s; }
        .scroll-animate:nth-child(6) { transition-delay: 0.25s; }
        .scroll-animate:nth-child(7) { transition-delay: 0.3s; }
        .scroll-animate:nth-child(8) { transition-delay: 0.35s; }
        .scroll-animate:nth-child(9) { transition-delay: 0.4s; }
        .scroll-animate:nth-child(10) { transition-delay: 0.45s; }

        /* Indicateur de scroll */
        .scroll-indicator {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, 
            transparent 0%, 
            #ff751f var(--scroll-progress, 0%), 
            transparent var(--scroll-progress, 0%)
          );
          z-index: 9999;
          pointer-events: none;
          transition: opacity 0.3s;
        }

        /* Animation de pulsation pour le scroll indicator */
        @keyframes scroll-pulse {
          0%, 100% {
            box-shadow: 0 0 5px rgba(255, 117, 31, 0.5);
          }
          50% {
            box-shadow: 0 0 20px rgba(255, 117, 31, 0.8);
          }
        }
      `}</style>
      
      {/* Indicateur de progression du scroll */}
      <div 
        className="scroll-indicator"
        ref={(el) => {
          if (el) {
            const updateProgress = () => {
              const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
              const scrolled = window.scrollY
              const progress = scrollHeight > 0 ? (scrolled / scrollHeight) * 100 : 0
              el.style.setProperty('--scroll-progress', `${progress}%`)
            }
            
            window.addEventListener('scroll', updateProgress)
            updateProgress()
            
            return () => window.removeEventListener('scroll', updateProgress)
          }
        }}
        style={{
          background: `linear-gradient(90deg, 
            #ff751f 0%, 
            #e66510 50%, 
            #ff751f 100%
          )`,
          backgroundSize: '200% 100%',
          animation: 'scroll-pulse 2s ease-in-out infinite'
        }}
      />
    </>
  )
}
