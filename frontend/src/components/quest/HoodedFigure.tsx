import { useEffect, useId, useRef } from 'react';
import './quest.css';

/**
 * Le contact : une silhouette à capuche dont le visage reste dans l'ombre, seuls les yeux brillent.
 * Le volume vient de couches SVG empilées à des profondeurs différentes (CSS 3D) qui s'inclinent en suivant le pointeur.
 */
export function HoodedFigure({ size = 140, talk = false, tilt = true, className = '' }: { size?: number; talk?: boolean; tilt?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  const rig = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tilt || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = rig.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
        el.style.transform = `rotateY(${(dx * 18).toFixed(1)}deg) rotateX(${(-dy * 12).toFixed(1)}deg)`;
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [tilt]);

  const L = (z: number, children: React.ReactNode) => (
    <svg className="layer" viewBox="0 0 240 300" style={{ transform: `translateZ(${z}px)` }} aria-hidden="true">{children}</svg>
  );

  return (
    <div className={`qx-fig ${talk ? 'talk' : ''} ${className}`} style={{ width: size, height: size * 1.25 }} role="img" aria-label="Un contact en capuche, le visage dans l'ombre">
      <div className="rig" ref={rig}>
        {L(-60, (
          <>
            <defs>
              <radialGradient id={`${id}h`}><stop offset="0" stopColor="#c8ff4d" stopOpacity=".45" /><stop offset=".6" stopColor="#4c7a1a" stopOpacity=".16" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
            </defs>
            <circle className="halo" cx="120" cy="130" r="122" fill={`url(#${id}h)`} />
            <g className="radar" stroke="#9fe63d" strokeOpacity=".3" fill="none">
              <circle cx="120" cy="130" r="150" strokeDasharray="2 10" />
              <circle cx="120" cy="130" r="112" strokeDasharray="1 8" />
              <circle cx="120" cy="130" r="78" strokeDasharray="1 6" />
            </g>
            <g className="sparks" stroke="#d4ff6b" strokeWidth="1.4" strokeLinecap="round" opacity=".8">
              {[['28', '36', 0], ['206', '48', -1.1], ['18', '192', -2], ['218', '214', -.5], ['200', '168', -1.7]].map(([x, y, d]) => (
                <g key={String(x)} className="spark" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}>
                  <path d={`M${x} ${Number(y) - 5} V${Number(y) + 5} M${Number(x) - 5} ${y} H${Number(x) + 5}`} />
                </g>
              ))}
            </g>
          </>
        ))}
        {L(0, (
          <>
            <defs>
              <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16240f" /><stop offset="1" stopColor="#020502" /></linearGradient>
            </defs>
            <path d="M12 300 C 20 236 58 204 120 198 C 182 204 220 236 228 300 Z" fill={`url(#${id}c)`} />
            <path d="M12 300 C 20 236 58 204 120 198" fill="none" stroke="#9fe63d" strokeOpacity=".4" strokeWidth="2.2" />
            <path d="M228 300 C 220 236 182 204 120 198" fill="none" stroke="#9fe63d" strokeOpacity=".4" strokeWidth="2.2" />
            <path d="M66 232 C 78 262 82 282 80 300 M174 232 C 162 262 158 282 160 300 M120 204 V300" fill="none" stroke="#ffffff" strokeOpacity=".05" strokeWidth="2" />
          </>
        ))}
        {L(22, (
          <>
            <defs>
              <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1c2d12" /><stop offset=".55" stopColor="#0c1508" /><stop offset="1" stopColor="#040a03" /></linearGradient>
            </defs>
            <path d="M120 12 C 64 14 38 68 44 128 C 47 172 76 202 120 208 C 164 202 193 172 196 128 C 202 68 176 14 120 12 Z" fill={`url(#${id}d)`} />
            <path d="M120 12 C 64 14 38 68 44 128 C 47 172 76 202 120 208" fill="none" stroke="#9fe63d" strokeOpacity=".55" strokeWidth="2.6" />
            <path d="M120 12 C 176 14 202 68 196 128 C 193 172 164 202 120 208" fill="none" stroke="#9fe63d" strokeOpacity=".55" strokeWidth="2.6" />
            <path d="M120 14 C 100 42 95 72 100 98" fill="none" stroke="#ffffff" strokeOpacity=".08" strokeWidth="3" strokeLinecap="round" />
          </>
        ))}
        {L(34, (
          <>
            <defs>
              <radialGradient id={`${id}v`} cx=".5" cy=".45" r=".6"><stop offset="0" stopColor="#000" /><stop offset=".75" stopColor="#020401" /><stop offset="1" stopColor="#081206" /></radialGradient>
            </defs>
            <path d="M120 56 C 84 58 68 94 72 128 C 76 162 98 184 120 186 C 142 184 164 162 168 128 C 172 94 156 58 120 56 Z" fill={`url(#${id}v)`} stroke="#9fe63d" strokeOpacity=".16" strokeWidth="1.5" />
          </>
        ))}
        {L(48, (
          <>
            <defs>
              <filter id={`${id}g`} x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="3.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            <g filter={`url(#${id}g)`}>
              <path className="eye" d="M70 120 C 92 112 108 118 120 132 C 132 118 148 112 170 120 L 164 132 C 146 126 134 130 120 144 C 106 130 94 126 76 132 Z" fill="#c6ff4a" />
            </g>
          </>
        ))}
        {L(56, (
          <>
            <defs>
              <radialGradient id={`${id}s`}><stop offset="0" stopColor="#9fe63d" stopOpacity=".5" /><stop offset="1" stopColor="#9fe63d" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="120" cy="296" rx="84" ry="22" fill={`url(#${id}s)`} />
          </>
        ))}
      </div>
    </div>
  );
}
