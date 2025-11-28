import { useState } from 'react'
import { useToast } from '../components/Toast'
import { useStore } from '../store/useStore'
import youtubeLogo from '../assets/youtube_logo.png'

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || ''

interface Video {
  id: string
  title: string
  thumbnail: string
  channelTitle: string
  description: string
}

export default function YouTubePage() {
  const { push } = useToast()
  const setYouTubeVideo = useStore(s => s.setYouTubeVideo)
  const currentVideo = useStore(s => s.currentYouTubeVideo)
  const [searchQuery, setSearchQuery] = useState('')
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(false)

  async function searchVideos(query: string) {
    if (!query.trim()) {
      push('error', 'Entrez un terme de recherche')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=32&key=${YOUTUBE_API_KEY}`
      )
      
      if (!response.ok) {
        throw new Error('Erreur API YouTube')
      }

      const data = await response.json()
      const videoResults: Video[] = data.items.map((item: any) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        thumbnail: item.snippet.thumbnails.medium.url,
        channelTitle: item.snippet.channelTitle,
        description: item.snippet.description
      }))

      setVideos(videoResults)
      push('success', `${videoResults.length} vidéos trouvées`)
    } catch (error) {
      console.error('Erreur recherche YouTube:', error)
      push('error', 'Erreur lors de la recherche')
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    searchVideos(searchQuery)
  }

  function playVideo(videoId: string, title: string) {
    setYouTubeVideo(videoId, title)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img 
            src={youtubeLogo} 
            alt="YouTube" 
            style={{ height: '50px', objectFit: 'contain' }}
          />
          <h2 style={{ 
            background: 'linear-gradient(135deg, #ff751f, #e66510)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            display: 'inline-block',
            margin: 0
          }}>
            Music & Clips
          </h2>
        </div>
        {currentVideo && (
          <div style={{ 
            background: 'linear-gradient(135deg, #ff751f, #e66510)', 
            color: 'white', 
            marginTop: '1rem',
            padding: '12px 16px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            boxShadow: '0 4px 12px rgba(255, 117, 31, 0.3)'
          }}>
            <span style={{ fontSize: '18px' }}>🎵</span>
            <span>Vidéo en cours - Le lecteur flottant reste disponible sur toutes les pages</span>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="card" style={{ 
        marginBottom: '2rem',
        background: 'linear-gradient(135deg, #ffffff, #fffbf5)',
        border: '1px solid #ffe4cc',
        boxShadow: '0 4px 12px rgba(255, 117, 31, 0.08)'
      }}>
        <form onSubmit={handleSearch}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: '600px' }}>
              <span style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '18px',
                color: '#ff751f'
              }}>🔍</span>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Rechercher musique, clips, artistes..."
                style={{ 
                  width: '100%',
                  paddingLeft: '42px',
                  paddingRight: '16px',
                  fontSize: '16px',
                  height: '50px',
                  border: '2px solid #ffe4cc',
                  borderRadius: '12px',
                  transition: 'all 0.3s'
                }}
                onFocus={e => {
                  e.target.style.borderColor = '#ff751f'
                  e.target.style.boxShadow = '0 0 0 3px rgba(255, 117, 31, 0.1)'
                }}
                onBlur={e => {
                  e.target.style.borderColor = '#ffe4cc'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>
            <button 
              type="submit" 
              className="btn primary"
              disabled={loading}
              style={{
                minWidth: '160px',
                height: '50px',
                background: loading ? '#d1d5db' : 'linear-gradient(135deg, #ff751f, #e66510)',
                border: 'none',
                fontSize: '16px',
                fontWeight: 600,
                boxShadow: loading ? 'none' : '0 4px 12px rgba(255, 117, 31, 0.3)',
                transition: 'all 0.3s'
              }}
            >
              {loading ? '⏳ Recherche...' : '🔍 Rechercher'}
            </button>
          </div>
        </form>

        {/* Quick Search Suggestions */}
        <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', color: '#92400e', fontWeight: 600 }}>🎯 Suggestions:</span>
          {['Quran', 'Samara', 'Saber Rebai', 'A.L.A', 'Musique Tunisie'].map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setSearchQuery(tag)
                searchVideos(tag)
              }}
              style={{ 
                cursor: 'pointer',
                background: 'linear-gradient(135deg, #ffa559, #ff8c42)',
                color: 'white',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: 500,
                transition: 'all 0.3s',
                boxShadow: '0 2px 6px rgba(255, 140, 66, 0.3)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'scale(1.05) translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(255, 140, 66, 0.4)'
                e.currentTarget.style.background = 'linear-gradient(135deg, #ff751f, #e66510)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'scale(1) translateY(0)'
                e.currentTarget.style.boxShadow = '0 2px 6px rgba(255, 140, 66, 0.3)'
                e.currentTarget.style.background = 'linear-gradient(135deg, #ffa559, #ff8c42)'
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Video Grid */}
      {videos.length > 0 && (
        <div>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            marginBottom: '1.5rem',
            paddingBottom: '12px',
            borderBottom: '2px solid #ffe4cc'
          }}>
            <span style={{ fontSize: '20px' }}>🎬</span>
            <h3 style={{ fontSize: '18px', fontWeight: 600, margin: 0, color: '#92400e' }}>
              Résultats ({videos.length} vidéos)
            </h3>
          </div>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1.5rem'
          }}>
            {videos.map(video => (
              <div
                key={video.id}
                className="card"
                style={{ 
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  border: currentVideo === video.id ? '3px solid #ff751f' : '1px solid #ffe4cc',
                  background: currentVideo === video.id ? '#fff7ed' : 'white',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onClick={() => playVideo(video.id, video.title)}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-6px)'
                  e.currentTarget.style.boxShadow = '0 12px 28px rgba(255, 117, 31, 0.15)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = ''
                }}
              >
                {currentVideo === video.id && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: 'linear-gradient(135deg, #ff751f, #e66510)',
                    color: 'white',
                    padding: '4px 10px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    zIndex: 10,
                    boxShadow: '0 2px 8px rgba(255, 117, 31, 0.4)'
                  }}>
                    ▶️ EN COURS
                  </div>
                )}
                <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '10px' }}>
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    style={{
                      width: '100%',
                      borderRadius: '10px',
                      marginBottom: '0.75rem',
                      aspectRatio: '16/9',
                      objectFit: 'cover',
                      transition: 'transform 0.3s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                  />
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    background: 'rgba(255, 117, 31, 0.95)',
                    borderRadius: '50%',
                    width: '56px',
                    height: '56px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                    transition: 'all 0.3s'
                  }}>
                    ▶️
                  </div>
                </div>
                <h3 style={{ 
                  fontSize: '15px', 
                  fontWeight: 600, 
                  marginBottom: '0.5rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  lineHeight: '1.5',
                  color: '#1c1917'
                }}>
                  {video.title}
                </h3>
                <div style={{ 
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13px', 
                  color: '#78716c',
                  marginBottom: '0.5rem',
                  fontWeight: 500
                }}>
                  <span style={{ fontSize: '14px' }}>👤</span>
                  {video.channelTitle}
                </div>
                <p style={{ 
                  fontSize: '12px', 
                  color: '#a8a29e',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  lineHeight: '1.6'
                }}>
                  {video.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && videos.length === 0 && (
        <div className="card" style={{ 
          textAlign: 'center', 
          padding: '4rem 2rem',
          background: 'linear-gradient(135deg, #fffbf5, #fff7ed)',
          border: '2px dashed #ffd6b3'
        }}>
          <div style={{ 
            fontSize: '5rem', 
            marginBottom: '1.5rem',
            animation: 'pulse 2s ease-in-out infinite'
          }}>🎵</div>
          <h3 style={{ 
            fontSize: '1.5rem', 
            marginBottom: '0.75rem',
            color: '#78350f',
            fontWeight: 700
          }}>Recherchez de la musique</h3>
          <p style={{ 
            color: '#92400e',
            fontSize: '15px',
            maxWidth: '500px',
            margin: '0 auto',
            lineHeight: '1.6'
          }}>
            Utilisez la barre de recherche ci-dessus pour trouver vos clips préférés, de la musique et vos artistes favoris sur YouTube
          </p>
          <div style={{ 
            marginTop: '2rem',
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap'
          }}>
            <span style={{ color: '#a16207', fontSize: '13px' }}>Essayez:</span>
            {['A.L.A', 'Samara', 'Saber Rebai'].map(ex => (
              <span key={ex} style={{
                background: '#ffd6b3',
                padding: '4px 12px',
                borderRadius: '12px',
                fontSize: '13px',
                color: '#92400e',
                fontWeight: 500
              }}>{ex}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
