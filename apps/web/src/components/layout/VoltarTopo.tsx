import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VoltarTopo() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const scroller = document.getElementById('app-content');
    if (!scroller) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setVisivel(scroller.scrollTop > 400);
        ticking = false;
      });
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  function subir() {
    const scroller = document.getElementById('app-content');
    scroller?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <button
      type="button"
      onClick={subir}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      className={cn(
        'fixed right-6 bottom-6 z-[80] flex h-[42px] w-[42px] items-center justify-center rounded-full bg-accent text-white',
        'shadow-[0_8px_24px_rgba(4,75,217,0.35),0_2px_8px_rgba(4,75,217,0.25)]',
        'transition-all duration-250',
        'hover:-translate-y-0.5 hover:scale-105 hover:bg-accent-hover',
        'active:translate-y-0 active:scale-[0.98]',
        visivel ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto' : 'opacity-0 translate-y-4 scale-90 pointer-events-none',
      )}
    >
      <ArrowUp size={16} strokeWidth={2.5} />
    </button>
  );
}