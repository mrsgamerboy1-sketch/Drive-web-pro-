// Generates a real, calm harmonic stereo WAV Blob client-side for HTML5 media & Android Auto playback
// Zero external URLs, instant offline readiness, full seek/volume/playbackRate support.

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  baseFreq: number;
  chordRatios: number[];
}

export const DRIVE_AUDIO_TRACKS: AudioTrack[] = [
  {
    id: 'track-coastal',
    title: 'Coastal Morning Drive',
    artist: 'DriveWeb Acoustic Radio',
    album: 'Route Notes',
    durationSec: 28,
    baseFreq: 196.0, // G3
    chordRatios: [1, 1.25, 1.5, 1.875],
  },
  {
    id: 'track-alpine',
    title: 'Alpine Dusk Session',
    artist: 'DriveWeb Acoustic Radio',
    album: 'Route Notes',
    durationSec: 24,
    baseFreq: 174.61, // F3
    chordRatios: [1, 1.2, 1.5, 1.8],
  },
  {
    id: 'track-focus',
    title: 'Quiet Highway Pulse',
    artist: 'DriveWeb Acoustic Radio',
    album: 'Night Commute',
    durationSec: 26,
    baseFreq: 146.83, // D3
    chordRatios: [1, 1.25, 1.5, 2.0],
  },
];

const cachedUrls = new Map<string, string>();

export function buildAmbientWavBlob(track: AudioTrack): Blob {
  const sampleRate = 22050;
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = Math.floor(sampleRate * track.durationSec);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (track.durationSec - t) / 2.0);
    const env = fadeIn * fadeOut;

    // Gentle evolving warm pad chord
    let sample = 0;
    const swell = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.12 * t);
    for (let j = 0; j < track.chordRatios.length; j++) {
      const freq = track.baseFreq * track.chordRatios[j];
      const mod = 1 + 0.002 * Math.sin(2 * Math.PI * (0.2 + j * 0.07) * t);
      sample += Math.sin(2 * Math.PI * freq * mod * t) / (j + 1.5);
    }
    // Soft low pulse every 4 seconds
    const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * t / 4)), 3) * 0.25;
    sample += Math.sin(2 * Math.PI * (track.baseFreq * 0.5) * t) * pulse;

    const finalValue = Math.max(-1, Math.min(1, sample * 0.24 * env * swell));
    view.setInt16(44 + i * 2, Math.floor(finalValue * 32767), true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function getAmbientTrackUrl(track: AudioTrack): string {
  const existing = cachedUrls.get(track.id);
  if (existing) return existing;
  const blob = buildAmbientWavBlob(track);
  const url = URL.createObjectURL(blob);
  cachedUrls.set(track.id, url);
  return url;
}
