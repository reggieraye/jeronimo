import { useCallback, useEffect, useRef, useState } from 'react';
import { bridge } from './bridge';

// The microphone and the loudspeaker.

const RATE = 16_000;

/** Turns whatever the microphone gave into wav at 16 kHz, 16-bit, and mono, the form the speech services accept. */
async function toWav(recorded: Blob): Promise<Uint8Array> {
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await recorded.arrayBuffer());
  const samples = sound.getChannelData(0);
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const write = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  write(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return bytes;
}

/** The loudest moment of a recording, from 0 to 1. */
function loudest(wav: Uint8Array): number {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let peak = 0;
  for (let at = 44; at + 1 < wav.byteLength; at += 2) peak = Math.max(peak, Math.abs(view.getInt16(at, true)));
  return peak / 0x7fff;
}

/** A recording that never rises above this holds no voice. A dead microphone gives nothing at all, and a live one in a quiet room gives more. */
const SILENCE = 0.002;

const CHOSEN = 'microphone';

/** The microphone the learner chose on this computer, or none for the one the system gives. */
export function chosenMicrophone(): string {
  try {
    return localStorage.getItem(CHOSEN) ?? '';
  } catch {
    return '';
  }
}

export function chooseMicrophone(id: string): void {
  try {
    if (id) localStorage.setItem(CHOSEN, id);
    else localStorage.removeItem(CHOSEN);
  } catch {
    // The system's own microphone is used.
  }
}

/** The microphones of this computer, without the system's two stand-ins for whichever is the default. */
export async function microphones(): Promise<{ id: string; name: string }[]> {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    return all.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label).map((d) => ({ id: d.deviceId, name: tidyName(d.label) }));
  } catch {
    return [];
  }
}

/** A microphone's name without the system's additions, such as "Default - " before it and "(046d:0825)" after it. */
export function tidyName(label: string): string {
  return label
    .replace(/^(Default|Communications) - /, '')
    .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '')
    .trim();
}

const SOUND = { channelCount: 1, echoCancellation: true, noiseSuppression: true };

/** A turn in conversation longer than this is cut off, because the speech services accept no more at a time. */
const LONGEST_MS = 55_000;

/**
 * Push to talk. `open` asks for the microphone, which stays ready until the
 * page is left. `press` begins a recording, and `release` ends it and hands it on.
 */
export function useMicrophone(onRecorded: (wav: Uint8Array, /** What to tell the learner when the recording holds no sound. Nothing is sent on then. */ silent?: string) => void, longest = LONGEST_MS) {
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const held = useRef(false);
  const left = useRef(false);
  const done = useRef(onRecorded);
  done.current = onRecorded;
  const [recording, setRecording] = useState(false);

  const open = useCallback(async (): Promise<boolean> => {
    if (stream.current) return true;
    if (!(await bridge().microphone())) return false;
    try {
      const chosen = chosenMicrophone();
      // A chosen microphone that has been unplugged gives way to the system's own.
      const opened = await (chosen ? navigator.mediaDevices.getUserMedia({ audio: { ...SOUND, deviceId: { exact: chosen } } }).catch(() => null) : null) ?? (await navigator.mediaDevices.getUserMedia({ audio: SOUND }));
      if (left.current) opened.getTracks().forEach((t) => t.stop());
      else stream.current = opened;
      return !left.current;
    } catch {
      return false;
    }
  }, []);

  const release = useCallback(() => {
    held.current = false;
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const press = useCallback(() => {
    if (!stream.current || recorder.current?.state === 'recording') return;
    const pieces: Blob[] = [];
    const current = new MediaRecorder(stream.current);
    recorder.current = current;
    const limit = setTimeout(release, longest);
    current.ondataavailable = (event) => pieces.push(event.data);
    current.onstop = () => {
      clearTimeout(limit);
      setRecording(false);
      if (left.current) return;
      const name = tidyName(stream.current?.getAudioTracks()[0]?.label ?? '');
      void toWav(new Blob(pieces))
        .catch(() => new Uint8Array(44))
        .then(async (wav) => {
          if (loudest(wav) >= SILENCE) return done.current(wav);
          const others = (await microphones()).length > 1;
          done.current(wav, `No sound came from ${name ? `the microphone "${name}"` : 'the microphone'}. Check that it is switched on${others ? ', or choose another under Microphone in Settings' : ''}.`);
        });
    };
    held.current = true;
    current.start();
    setRecording(true);
  }, [release, longest]);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      if (recorder.current?.state === 'recording') recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, []);

  return { open, press, release, recording };
}

/** Plays one recording at a time, and reports how loud it is from moment to moment, from 0 to 1. */
export function usePlayer(onLoudness?: (loudness: number) => void) {
  const context = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const asked = useRef(0);
  const tell = useRef(onLoudness);
  tell.current = onLoudness;
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    asked.current += 1;
    source.current?.stop();
    source.current = null;
    tell.current?.(0);
    setPlaying(null);
  }, []);

  /** Resolves when the recording has ended or been stopped. Rejects if it cannot be played. `held` is a recording that has no address, only a name. */
  const play = useCallback(
    async (url: string, held?: Uint8Array): Promise<void> => {
      stop();
      const request = asked.current;
      setPlaying(url);
      try {
        const audio = (context.current ??= new AudioContext());
        await audio.resume();
        let bytes: ArrayBuffer;
        if (held) bytes = new Uint8Array(held).buffer;
        else {
          const response = await fetch(url);
          if (!response.ok) throw new Error('The recording is missing');
          bytes = await response.arrayBuffer();
        }
        const sound = await audio.decodeAudioData(bytes);
        if (request !== asked.current) return;
        const node = audio.createBufferSource();
        const meter = audio.createAnalyser();
        meter.fftSize = 1024;
        meter.smoothingTimeConstant = 0.5;
        node.buffer = sound;
        node.connect(meter).connect(audio.destination);
        source.current = node;
        const wave = new Float32Array(meter.fftSize);
        let level = 0;
        const watch = () => {
          if (request !== asked.current || source.current !== node) return;
          meter.getFloatTimeDomainData(wave);
          const now = Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 4);
          // The mouth opens quickly and closes a little more slowly.
          level = now > level ? now : level * 0.7 + now * 0.3;
          tell.current?.(level);
          requestAnimationFrame(watch);
        };
        const ended = new Promise<void>((done) => (node.onended = () => done()));
        node.start();
        watch();
        await ended;
        if (request === asked.current) {
          source.current = null;
          tell.current?.(0);
          setPlaying(null);
        }
      } catch (error) {
        if (request === asked.current) setPlaying(null);
        throw error;
      }
    },
    [stop],
  );

  useEffect(
    () => () => {
      stop();
      void context.current?.close();
      context.current = null;
    },
    [stop],
  );

  return { play, stop, playing };
}
