import { useState } from 'react';

const Sparkle = ({
  x,
  y,
  size = 10,
  color = '#ffde00',
  animClass = '',
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  animClass?: string;
}) => (
  <g className={animClass} style={{ transformOrigin: `${x}px ${y}px` }}>
    <path
      d={`M${x},${y - size} L${x + size * 0.25},${y - size * 0.25} L${x + size},${y} L${x + size * 0.25},${y + size * 0.25} L${x},${y + size} L${x - size * 0.25},${y + size * 0.25} L${x - size},${y} L${x - size * 0.25},${y - size * 0.25} Z`}
      fill={color}
      stroke="#383838"
      strokeWidth="1"
    />
  </g>
);

const PaperCharacter = () => (
  <svg
    width="160"
    height="175"
    viewBox="0 0 160 175"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect x="22" y="145" width="116" height="10" fill="#e0d8d0" stroke="#383838" strokeWidth="2" />
    <rect x="16" y="137" width="116" height="10" fill="#ede5dc" stroke="#383838" strokeWidth="2" />
    <rect x="20" y="18" width="104" height="122" fill="white" stroke="#383838" strokeWidth="2.5" />
    <path
      d="M92 18 L124 50 L92 50 Z"
      fill="#f4efea"
      stroke="#383838"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="34" y="72" width="52" height="3" rx="1.5" fill="#ddd5cc" />
    <rect x="34" y="82" width="72" height="3" rx="1.5" fill="#ddd5cc" />
    <rect x="34" y="92" width="64" height="3" rx="1.5" fill="#ddd5cc" />
    <rect x="34" y="102" width="44" height="3" rx="1.5" fill="#ddd5cc" />
    <rect x="34" y="112" width="58" height="3" rx="1.5" fill="#ddd5cc" />
    <rect x="34" y="122" width="36" height="3" rx="1.5" fill="#ddd5cc" />
    <circle cx="58" cy="42" r="7" fill="#383838" />
    <circle cx="86" cy="42" r="7" fill="#383838" />
    <circle cx="61" cy="39" r="2.5" fill="white" />
    <circle cx="89" cy="39" r="2.5" fill="white" />
    <ellipse cx="45" cy="54" rx="8" ry="4.5" fill="#ff7169" opacity="0.3" />
    <ellipse cx="99" cy="54" rx="8" ry="4.5" fill="#ff7169" opacity="0.3" />
    <path
      d="M52 60 Q72 72 92 60"
      stroke="#383838"
      strokeWidth="2.5"
      fill="none"
      strokeLinecap="round"
    />
    <Sparkle x={14} y={30} size={7} color="#ffde00" animClass="anim-twinkle-0" />
    <Sparkle x={140} y={25} size={6} color="#53dbc9" animClass="anim-twinkle-1" />
    <Sparkle x={148} y={80} size={5} color="#ff7169" animClass="anim-twinkle-2" />
    <Sparkle x={10} y={90} size={4} color="#6fc2ff" animClass="anim-twinkle-3" />
  </svg>
);

const LandingScreen = () => {
  const [hovered, setHovered] = useState(false);

  return (
    <main
      className="flex-1 bg-[#f4efea] flex items-center justify-center"
      style={{
        backgroundImage: 'radial-gradient(circle, #c8c0b8 1.2px, transparent 1.2px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div className="flex flex-col items-center gap-4 select-none">
        <div
          className={`cursor-pointer ${hovered ? 'anim-wiggle' : 'anim-float'}`}
          onMouseEnter={() => setHovered(true)}
          onAnimationEnd={() => {
            if (hovered) setHovered(false);
          }}
        >
          <PaperCharacter />
        </div>

        <div className="text-center">
          <div className="text-sm font-bold uppercase tracking-[0.2em] text-[#383838]">
            PaperX Workspace
          </div>
          <div className="text-[11px] uppercase tracking-widest text-[#a09890] mt-1">
            Select a paper from the left to explore
          </div>
        </div>

        <div className="flex gap-0 mt-1">
          {(['#ffde00', '#53dbc9', '#6fc2ff', '#ff7169', '#ffde00'] as const).map((c, i) => (
            <div
              key={i}
              className="w-8 h-1.5 transition-all duration-300 hover:h-3"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
    </main>
  );
};

export default LandingScreen;
