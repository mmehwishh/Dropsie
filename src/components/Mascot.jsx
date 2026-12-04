// Dropsie, hamara chhota sa mascot. mood: idle | happy | busy | oops
const MOUTHS = {
  idle: <path d="M96 118 Q110 132 124 118" className="m-line" />,
  happy: (
    <g>
      <path d="M90 112 Q110 152 130 112 Z" fill="#17402F" stroke="#17402F" strokeWidth="5" strokeLinejoin="round" />
      <path d="M100 130 Q110 124 120 130 Q110 140 100 130Z" fill="#FF4F9A" />
    </g>
  ),
  busy: <ellipse cx="110" cy="126" rx="9" ry="11" fill="#17402F" />,
  oops: <path d="M94 132 Q110 114 126 132" className="m-line" />,
}

export default function Mascot({ mood = 'idle' }) {
  return (
    <svg className={`mascot mascot--${mood}`} viewBox="0 -10 220 205" role="img" aria-label="Dropsie mascot" width="200" height="187">
      <ellipse cx="110" cy="188" rx="62" ry="6" fill="#17402F" opacity=".15" />
      <polygon
        className="m-star"
        points="110,-4 115,8 128,8 118,16 122,29 110,21 98,29 102,16 92,8 105,8"
        fill="#FFD966" stroke="#17402F" strokeWidth="4" strokeLinejoin="round"
      />
      <ellipse className="m-hand m-hand--l" cx="12" cy="128" rx="13" ry="16" fill="#FFA8CF" stroke="#17402F" strokeWidth="5" />
      <ellipse className="m-hand m-hand--r" cx="208" cy="128" rx="13" ry="16" fill="#FFA8CF" stroke="#17402F" strokeWidth="5" />
      <path
        d="M110 14 C160 8 205 40 206 98 C207 150 170 186 110 186 C52 186 12 150 14 98 C16 44 62 18 110 14Z"
        fill="#FFA8CF" stroke="#17402F" strokeWidth="5" strokeLinejoin="round"
      />
      <path d="M52 56 Q66 38 88 34" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".7" />
      <g className="m-eyes">
        <ellipse cx="78" cy="92" rx="9" ry="13" fill="#17402F" />
        <ellipse cx="142" cy="92" rx="9" ry="13" fill="#17402F" />
        <circle cx="75" cy="87" r="3.5" fill="#fff" />
        <circle cx="139" cy="87" r="3.5" fill="#fff" />
      </g>
      <ellipse cx="56" cy="120" rx="14" ry="8" fill="#FF7A2F" opacity=".65" />
      <ellipse cx="164" cy="120" rx="14" ry="8" fill="#FF7A2F" opacity=".65" />
      {MOUTHS[mood] ?? MOUTHS.idle}
    </svg>
  )
}
