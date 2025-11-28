export default function Logo({ width = 120, height = 60 }: { width?: number; height?: number }) {
  return (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 400 400" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
    >
      {/* Cadre noir */}
      <rect x="115" y="170" width="170" height="90" stroke="#2d2d2d" strokeWidth="12" fill="none" rx="4"/>
      
      {/* Texte 3otreyti en orange */}
      <text 
        x="200" 
        y="250" 
        fontFamily="Arial, sans-serif" 
        fontSize="72" 
        fontWeight="bold" 
        fill="#ff8c42"
        textAnchor="middle"
      >
        3otreyti
      </text>
      
      {/* Texte arabe en gris (عطريتي) */}
      <text 
        x="200" 
        y="295" 
        fontFamily="Arial, sans-serif" 
        fontSize="32" 
        fill="#9ca3af"
        textAnchor="middle"
      >
        عطريتي
      </text>
    </svg>
  )
}
