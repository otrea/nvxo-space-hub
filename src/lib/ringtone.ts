// Generates a smooth minimalistic ringtone using Web Audio API
let audioCtx: AudioContext | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;

export function startRingtone() {
  stopRingtone();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;
  audioCtx = new AudioCtx();

  // iOS requires resume() after a user gesture; callers trigger this from a gesture context
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  
  const playTone = () => {
    if (!audioCtx || audioCtx.state === 'closed') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    osc.frequency.setValueAtTime(523.25, audioCtx.currentTime + 0.15);
    osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.3);
    
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.4, audioCtx.currentTime + 0.05);
    gain.gain.linearRampToValueAtTime(0.4, audioCtx.currentTime + 0.35);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.5);
  };
  
  playTone();
  intervalId = setInterval(playTone, 1500);
}

export function stopRingtone() {
  if (intervalId) { clearInterval(intervalId); intervalId = null; }
  if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
}
