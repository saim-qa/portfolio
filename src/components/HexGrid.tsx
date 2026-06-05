// Server Component — pure SVG, no client-side JS
export default function HexGrid() {
  // Flat-top hexagon, circumradius R = 28px
  // tile w = R * sqrt(3) ≈ 48.5, tile h = R * 2 * 0.75 * 2 = 42
  // Points centred at (24.25, 21) within tile:
  const points =
    "52.25,21 38.25,45.25 10.25,45.25 -3.75,21 10.25,-3.25 38.25,-3.25";

  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id="hex-pattern"
          x="0"
          y="0"
          width="48.5"
          height="42"
          patternUnits="userSpaceOnUse"
        >
          <polygon
            points={points}
            fill="none"
            stroke="#00ff88"
            strokeWidth="0.6"
            opacity="0.12"
          />
        </pattern>
        <radialGradient id="hex-fade" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="70%" stopColor="white" stopOpacity="0.5" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="hex-mask">
          <rect width="100%" height="100%" fill="url(#hex-fade)" />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="url(#hex-pattern)"
        mask="url(#hex-mask)"
      />
    </svg>
  );
}
