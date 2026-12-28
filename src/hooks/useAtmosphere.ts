import { useEffect, useRef, useState } from 'react';

export function useAtmosphere() {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const changing = useRef(false);

  useEffect(() => () => { void audio.current?.close().catch(() => undefined); }, []);

  async function toggle() {
    if (changing.current) return;
    changing.current = true;
    if (audio.current) {
      await audio.current.close().catch(() => undefined);
      audio.current = null;
      setEnabled(false);
      changing.current = false;
      return;
    }
    try {
      const context = new AudioContext();
      audio.current = context;
      await context.resume();
      // A filtered noise loop makes a quiet rain bed without an external audio download.
      const buffer = context.createBuffer(1, context.sampleRate * 8, context.sampleRate);
      const channel = buffer.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < channel.length; i++) {
        previous = (previous + Math.random() * 0.04 - 0.02) / 1.02;
        channel[i] = previous * 4;
      }
      const rain = context.createBufferSource();
      rain.buffer = buffer;
      rain.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      const volume = context.createGain();
      volume.gain.setValueAtTime(0, context.currentTime);
      volume.gain.linearRampToValueAtTime(0.22, context.currentTime + 2);
      rain.connect(filter).connect(volume).connect(context.destination);
      rain.start();
      [55, 82.41].forEach((frequency) => {
        const note = context.createOscillator();
        note.type = 'sine';
        note.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.value = 0.012;
        note.connect(gain).connect(context.destination);
        note.start();
      });
      setEnabled(true);
    } catch {
      if (audio.current) await audio.current.close().catch(() => undefined);
      audio.current = null;
      setEnabled(false);
    } finally {
      changing.current = false;
    }
  }

  return { enabled, toggle };
}