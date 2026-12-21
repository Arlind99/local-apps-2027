let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {
      // Ignore autoplay resume errors when no user gesture has occurred
    });
  }
  return sharedAudioContext;
}

/**
 * Plays a gentle, offline completion chime using the Web Audio API.
 */
export function playCompletionChime(kind: 'focus' | 'break' = 'focus'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'focus'
        ? [523.25, 659.25, 783.99] // C5 -> E5 -> G5 (calm ascending chord)
        : [659.25, 523.25]; // E5 -> C5 (soft return tone)

    notes.forEach((frequency, index) => {
      const startAt = now + index * 0.14;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.9);

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(startAt);
      oscillator.stop(startAt + 0.95);
    });
  } catch {
    // Gracefully skip audio playback if unsupported or blocked
  }
}
