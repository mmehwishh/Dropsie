// Sirf sajawat: stickers jo background mein ghoomte hain. Screen readers ke liye hidden.
const petals = [[20, 0], [14, 14], [0, 20], [-14, 14], [-20, 0], [-14, -14], [0, -20], [14, -14]]

function Flower({ className, fill, center }) {
  return (
    <svg className={`deco ${className}`} viewBox="-40 -40 80 80" aria-hidden="true">
      {petals.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="14" fill={fill} stroke="#17402F" strokeWidth="3.5" />
      ))}
      <circle r="21" fill={fill} />
      <circle r="8" fill={center} stroke="#17402F" strokeWidth="3.5" />
    </svg>
  )
}

export default function Deco() {
  return (
    <div className="deco-layer" aria-hidden="true">
      <Flower className="deco--tl" fill="#FFA8CF" center="#FFD966" />
      <Flower className="deco--br" fill="#FF9A5C" center="#FFF3E2" />
      <svg className="deco deco--tr" viewBox="0 0 40 40">
        <path d="M20 2 Q23 17 38 20 Q23 23 20 38 Q17 23 2 20 Q17 17 20 2Z" fill="#FFD966" stroke="#17402F" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg className="deco deco--bl" viewBox="0 0 110 24">
        <path d="M4 12 q9 -14 18 0 t18 0 t18 0 t18 0 t18 0" fill="none" stroke="#FF7A2F" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg className="deco deco--ml" viewBox="0 0 40 40">
        <path d="M20 2 Q23 17 38 20 Q23 23 20 38 Q17 23 2 20 Q17 17 20 2Z" fill="#C9B6FF" stroke="#17402F" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg className="deco deco--mr" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r="22" fill="none" stroke="#C9B6FF" strokeWidth="8" strokeDasharray="2 14" strokeLinecap="round" />
      </svg>
    </div>
  )
}
