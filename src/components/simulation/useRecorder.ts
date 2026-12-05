'use client';

/**
 * Records the simulation canvas to a WebM file in the browser. Nothing is
 * uploaded: the recording stays on the user's machine until they download it.
 *
 * Browser support: needs `captureStream` and `MediaRecorder`. Chrome, Edge and
 * Firefox support WebM; Safari support varies, so the caller checks `supported`.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

/** Recording state shown in the UI. */
export type RecordState = 'idle' | 'recording' | 'ready';

/** Frames per second captured from the canvas. */
const CAPTURE_FPS = 30;

/** Result of `useRecorder`. */
export interface Recorder {
  state: RecordState;
  /** Object URL of the finished recording, or null. */
  url: string | null;
  /** False when the browser cannot record canvases. */
  supported: boolean;
  start: () => void;
  stop: () => void;
}

/**
 * Hook: start and stop recording the canvas. The returned URL is revoked when
 * a new recording starts or the component unmounts.
 *
 * @param canvasRef the canvas to record
 */
export function useRecorder(canvasRef: RefObject<HTMLCanvasElement | null>): Recorder {
  const [state, setState] = useState<RecordState>('idle');
  const [url, setUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const urlRef = useRef<string | null>(null);
  const supported = typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined';

  /** Replaces the current download URL and frees the previous one. */
  const setDownload = useCallback((next: string | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = next;
    setUrl(next);
  }, []);

  const start = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !supported || !('captureStream' in canvas)) return;
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const stream = canvas.captureStream(CAPTURE_FPS);
    const recorder = new MediaRecorder(stream, { mimeType });
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setDownload(URL.createObjectURL(blob));
      setState('ready');
    };
    recorder.start(250);
    recorderRef.current = recorder;
    setDownload(null);
    setState('recording');
  }, [canvasRef, supported, setDownload]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  // Free the download URL when the component unmounts.
  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  return useMemo(() => ({ state, url, supported, start, stop }), [state, url, supported, start, stop]);
}
