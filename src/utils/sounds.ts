// Utilitaire pour jouer des sons de confirmation

class SoundManager {
  private audioContext: AudioContext | null = null
  private enabled: boolean = true

  constructor() {
    // Initialiser l'AudioContext de manière lazy
    if (typeof window !== 'undefined') {
      this.enabled = localStorage.getItem('sounds-enabled') !== 'false'
    }
  }

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    return this.audioContext
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
    if (!this.enabled) return

    try {
      const ctx = this.getAudioContext()
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.frequency.value = frequency
      oscillator.type = type

      gainNode.gain.setValueAtTime(volume, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + duration)
    } catch (error) {
      console.warn('Impossible de jouer le son:', error)
    }
  }

  // Son d'ajout de produit au panier (bip court)
  addToCart() {
    this.playTone(800, 0.1, 'sine', 0.2)
  }

  // Son de vente validée (double bip positif)
  saleSuccess() {
    this.playTone(600, 0.1, 'sine', 0.25)
    setTimeout(() => this.playTone(800, 0.15, 'sine', 0.25), 100)
  }

  // Son d'erreur (bip grave)
  error() {
    this.playTone(200, 0.3, 'square', 0.15)
  }

  // Son de succès général (bip ascendant)
  success() {
    this.playTone(523, 0.08, 'sine', 0.2) // Do
    setTimeout(() => this.playTone(659, 0.08, 'sine', 0.2), 80) // Mi
    setTimeout(() => this.playTone(784, 0.15, 'sine', 0.2), 160) // Sol
  }

  // Son de suppression (bip descendant)
  remove() {
    this.playTone(600, 0.1, 'sine', 0.15)
    setTimeout(() => this.playTone(400, 0.1, 'sine', 0.15), 80)
  }

  // Son de paiement (triple bip)
  payment() {
    this.playTone(700, 0.08, 'sine', 0.2)
    setTimeout(() => this.playTone(700, 0.08, 'sine', 0.2), 100)
    setTimeout(() => this.playTone(900, 0.15, 'sine', 0.25), 200)
  }

  // Son de scan (bip rapide)
  scan() {
    this.playTone(1000, 0.05, 'square', 0.2)
  }

  // Activer/Désactiver les sons
  setEnabled(enabled: boolean) {
    this.enabled = enabled
    localStorage.setItem('sounds-enabled', enabled.toString())
  }

  isEnabled(): boolean {
    return this.enabled
  }

  // Tester les sons
  test() {
    this.addToCart()
    setTimeout(() => this.saleSuccess(), 300)
    setTimeout(() => this.success(), 800)
    setTimeout(() => this.error(), 1300)
  }
}

export const soundManager = new SoundManager()
