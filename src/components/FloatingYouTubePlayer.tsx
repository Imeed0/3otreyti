import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'

export default function FloatingYouTubePlayer() {
  const currentVideo = useStore(s => s.currentYouTubeVideo)
  const videoTitle = useStore(s => s.youtubeVideoTitle)
  const setYouTubeVideo = useStore(s => s.setYouTubeVideo)
  
  const [position, setPosition] = useState({ x: window.innerWidth - 420, y: window.innerHeight - 280 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: Math.max(0, Math.min(window.innerWidth - 400, e.clientX - dragOffset.x)),
          y: Math.max(0, Math.min(window.innerHeight - 250, e.clientY - dragOffset.y))
        })
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, dragOffset])

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    })
  }

  if (!currentVideo) return null

  return (
    <div
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9999,
        width: '400px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        borderRadius: '12px',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
        cursor: isDragging ? 'grabbing' : 'default',
      }}
    >
      {/* Header */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ 
          fontSize: '14px', 
          fontWeight: 600, 
          color: 'white',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          flex: 1,
          marginRight: '12px'
        }}>
          🎵 {videoTitle || 'YouTube'}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            setYouTubeVideo(null)
          }}
          style={{
            background: 'rgba(239,68,68,0.8)',
            border: 'none',
            borderRadius: '6px',
            padding: '6px 10px',
            cursor: 'pointer',
            color: 'white',
            fontSize: '14px',
            fontWeight: 'bold',
            transition: 'background 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.8)'}
          title="Fermer"
        >
          ✕
        </button>
      </div>

      {/* Video Player */}
      <div style={{ 
        position: 'relative', 
        paddingBottom: '56.25%', 
        height: 0, 
        overflow: 'hidden',
        background: '#000'
      }}>
        <iframe
          src={`https://www.youtube.com/embed/${currentVideo}?autoplay=1`}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            border: 'none',
          }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  )
}
