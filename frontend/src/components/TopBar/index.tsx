import { useState } from 'react';

const ACCENT_DOTS = ['#ffde00', '#53dbc9', '#6fc2ff', '#ff7169'];

/**
 * Returns the inline style needed to make an SVG eye circle blink.
 *
 * The `blink` keyframe (index.css) uses `scaleY` to squish the circle
 * to near-zero height, simulating an eye closing.  For the transform to
 * pivot on the circle's own centre (not the SVG viewport origin) we need:
 *   transform-box: fill-box       — make the bounding box the reference
 *   transform-origin: center      — pivot on that bounding box's centre
 *
 * `delayMs` staggers the two eyes so they don't blink in perfect unison.
 */
const eyeStyle = (delayMs: number): React.CSSProperties => ({
  transformBox: 'fill-box',
  transformOrigin: 'center',
  animation: `blink 5s ease-in-out infinite ${delayMs}ms`,
});

/**
 * Standalone paper-face SVG mark used in the TopBar.
 *
 * Animations:
 *   - Idle  → .anim-float-slow  (gentle continuous bob)
 *   - Hover → .anim-wiggle      (one-shot, see Workspace for the pattern)
 *   - Eyes  → blink keyframe applied inline (see eyeStyle above)
 */
const PaperFace = ({ wiggle }: { wiggle: boolean }) => (
  <svg
    viewBox="0 0 40 50"
    height="38"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={wiggle ? 'anim-wiggle' : 'anim-float-slow'}
  >
    {/* Paper body */}
    <rect x="1" y="1" width="38" height="48" fill="white" stroke="#383838" strokeWidth="2" />
    {/* Dog-ear top-right corner */}
    <path
      d="M26 1 L39 14 L26 14 Z"
      fill="#f4efea"
      stroke="#383838"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />

    {/* Eyes — blink animation applied via inline style (see eyeStyle) */}
    <circle cx="14" cy="22" r="4" fill="#383838" style={eyeStyle(0)} />
    <circle cx="26" cy="22" r="4" fill="#383838" style={eyeStyle(80)} />
    {/* Eye shines move with the eye circles using the same animation */}
    <circle cx="15.6" cy="20.4" r="1.4" fill="white" style={eyeStyle(0)} />
    <circle cx="27.6" cy="20.4" r="1.4" fill="white" style={eyeStyle(80)} />

    {/* Blush cheeks */}
    <ellipse cx="7.5" cy="28" rx="4.5" ry="2.8" fill="#ff7169" opacity="0.32" />
    <ellipse cx="32.5" cy="28" rx="4.5" ry="2.8" fill="#ff7169" opacity="0.32" />
    {/* Smile */}
    <path
      d="M11 30 Q20 38 29 30"
      stroke="#383838"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
    {/* Simulated text lines */}
    <rect x="7" y="38" width="15" height="2" rx="1" fill="#ddd5cc" />
    <rect x="7" y="43" width="21" height="2" rx="1" fill="#ddd5cc" />
  </svg>
);

const TopBar = () => {
  const [wiggle, setWiggle] = useState(false);

  return (
    <header className="h-14 bg-[#f4efea] border-b-2 border-[#383838] flex items-center px-4 shrink-0 gap-3">
      {/*
       * Logo: paper face mark + "PAPER" wordmark + yellow X badge.
       * The three elements are intentionally separate so the cute face
       * stands on its own rather than being forced into a combined lock-up.
       */}
      <div
        className="cursor-pointer"
        onMouseEnter={() => setWiggle(true)}
        onAnimationEnd={() => setWiggle(false)}
      >
        <PaperFace wiggle={wiggle} />
      </div>

      <div className="flex items-center gap-0 leading-none">
        <span className="text-base font-bold uppercase tracking-[0.15em] text-[#383838]">
          PAPER
        </span>
        {/* X badge — pops on hover via .anim-dot-pop */}
        <span className="ml-1.5 inline-flex items-center justify-center w-6 h-6 bg-[#ffde00] border-2 border-[#383838] text-[#383838] text-sm font-bold leading-none anim-dot-pop">
          X
        </span>
      </div>

      {/* Decorative accent squares — each pops on hover */}
      <div className="flex items-center gap-1.5 ml-2">
        {ACCENT_DOTS.map((color) => (
          <div
            key={color}
            className="anim-dot-pop w-2.5 h-2.5 border border-[#383838] cursor-pointer"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </header>
  );
};

export default TopBar;
