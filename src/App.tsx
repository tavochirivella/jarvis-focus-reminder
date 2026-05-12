import { useEffect, useMemo, useRef, useState } from 'react';

type TimerStatus = 'Idle' | 'Running' | 'Paused' | 'Finished';

const DEFAULT_TEXT = 'Voy al aeropuerto';
const DEFAULT_DURATION_MINUTES = 25;
const DEFAULT_INTERVAL_SECONDS = 20;

function formatTime(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const seconds = (safeSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function getSpeech() {
  return typeof window !== 'undefined' ? window.speechSynthesis : null;
}

export default function App() {
  const [message, setMessage] = useState(DEFAULT_TEXT);
  const [durationMinutes, setDurationMinutes] = useState(DEFAULT_DURATION_MINUTES);
  const [repeatSeconds, setRepeatSeconds] = useState(DEFAULT_INTERVAL_SECONDS);
  const [remainingSeconds, setRemainingSeconds] = useState(DEFAULT_DURATION_MINUTES * 60);
  const [status, setStatus] = useState<TimerStatus>('Idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);

  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const selectedVoice = useMemo(
    () => voices.find((voice) => voice.voiceURI === voiceURI) ?? null,
    [voiceURI, voices],
  );

  const totalSeconds = useMemo(
    () => Math.max(1, Math.round(durationMinutes * 60)),
    [durationMinutes],
  );

  useEffect(() => {
    const speech = getSpeech();
    if (!speech) return;

    const loadVoices = () => {
      const nextVoices = speech.getVoices();
      setVoices(nextVoices);
      setVoiceURI((current) => current || nextVoices[0]?.voiceURI || '');
    };

    loadVoices();
    speech.addEventListener('voiceschanged', loadVoices);
    return () => speech.removeEventListener('voiceschanged', loadVoices);
  }, []);

  useEffect(() => {
    if (status === 'Idle') {
      setRemainingSeconds(totalSeconds);
      elapsedRef.current = 0;
    }
  }, [status, totalSeconds]);

  useEffect(() => {
    return () => {
      clearTimer();
      getSpeech()?.cancel();
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const speak = (text: string) => {
    const cleanText = text.trim();
    const speech = getSpeech();
    if (!speech || !cleanText) return;

    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = selectedVoice?.lang || 'es-ES';
    utterance.voice = selectedVoice;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    speech.speak(utterance);
  };

  const finish = () => {
    clearTimer();
    elapsedRef.current = 0;
    setRemainingSeconds(0);
    setStatus('Finished');
    getSpeech()?.cancel();
    window.setTimeout(() => speak('Tiempo terminado'), 120);
  };

  const startTicker = () => {
    clearTimer();
    timerRef.current = window.setInterval(() => {
      elapsedRef.current += 1;

      setRemainingSeconds((current) => {
        const next = current - 1;
        if (next <= 0) {
          finish();
          return 0;
        }
        return next;
      });

      if (elapsedRef.current % Math.max(1, repeatSeconds) === 0) {
        speak(message);
      }
    }, 1000);
  };

  const handlePlay = () => {
    if (status === 'Running') return;

    if (status === 'Idle' || status === 'Finished') {
      elapsedRef.current = 0;
      setRemainingSeconds(totalSeconds);
    }

    setStatus('Running');
    speak(message);
    startTicker();
  };

  const handlePause = () => {
    if (status !== 'Running') return;
    clearTimer();
    getSpeech()?.cancel();
    setStatus('Paused');
  };

  const handleStop = () => {
    clearTimer();
    getSpeech()?.cancel();
    elapsedRef.current = 0;
    setRemainingSeconds(totalSeconds);
    setStatus('Idle');
  };

  const canPlay = message.trim().length > 0 && durationMinutes > 0 && repeatSeconds > 0;

  return (
    <main className="app-shell">
      <section className="mission-panel" aria-label="Jarvis Focus Reminder">
        <div className="panel-header">
          <div>
            <p className="system-label">Jarvis local web utility</p>
            <h1>Focus Reminder</h1>
          </div>
          <div className={`status-chip status-${status.toLowerCase()}`}>
            <span />
            {status}
          </div>
        </div>

        <div className="timer-grid">
          <section className="countdown-block">
            <p className="block-label">Mission timer</p>
            <div className="countdown" aria-live="polite">{formatTime(remainingSeconds)}</div>
            <div className="progress-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${100 - (remainingSeconds / totalSeconds) * 100}%` }}
              />
            </div>
          </section>

          <section className="controls-block">
            <label>
              <span>Tarea o frase</span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                placeholder="Escribe lo que necesitas recordar..."
              />
            </label>

            <div className="field-row">
              <label>
                <span>Duracion total (min)</span>
                <input
                  type="number"
                  min="1"
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(Number(event.target.value))}
                />
              </label>
              <label>
                <span>Voz cada (seg)</span>
                <input
                  type="number"
                  min="1"
                  value={repeatSeconds}
                  onChange={(event) => setRepeatSeconds(Number(event.target.value))}
                />
              </label>
            </div>
          </section>
        </div>

        <section className="voice-panel" aria-label="Configuracion de voz">
          <label>
            <span>Voz del navegador</span>
            <select value={voiceURI} onChange={(event) => setVoiceURI(event.target.value)}>
              {voices.length === 0 ? (
                <option value="">Voz predeterminada</option>
              ) : (
                voices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))
              )}
            </select>
          </label>

          <div className="slider-row">
            <label>
              <span>Rate {rate.toFixed(1)}</span>
              <input
                type="range"
                min="0.5"
                max="1.8"
                step="0.1"
                value={rate}
                onChange={(event) => setRate(Number(event.target.value))}
              />
            </label>
            <label>
              <span>Pitch {pitch.toFixed(1)}</span>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={pitch}
                onChange={(event) => setPitch(Number(event.target.value))}
              />
            </label>
            <label>
              <span>Volume {Math.round(volume * 100)}%</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
              />
            </label>
          </div>
        </section>

        <div className="button-row">
          <button className="primary" onClick={handlePlay} disabled={!canPlay || status === 'Running'}>
            {status === 'Paused' ? 'Continue' : 'Play'}
          </button>
          <button onClick={handlePause} disabled={status !== 'Running'}>Pause</button>
          <button onClick={handleStop}>Stop / Reset</button>
        </div>
      </section>
    </main>
  );
}
