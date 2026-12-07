import { speak, speechSupported } from '../lib/speech';

interface Props {
  text: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SpeakButton({ text, label = 'Nghe phát âm', size = 'md' }: Props) {
  if (!speechSupported()) return null;
  return (
    <button
      type="button"
      className={`speak speak-${size}`}
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}
