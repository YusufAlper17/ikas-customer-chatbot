'use client';

interface QuickRepliesProps {
  suggestions: string[];
  onSelect: (text: string) => void;
  disabled?: boolean;
}

export function QuickReplies({ suggestions, onSelect, disabled }: QuickRepliesProps) {
  return (
    <div className="flex flex-wrap gap-2 px-4 pb-2">
      {suggestions.map((text) => (
        <button
          key={text}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(text)}
          className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
