'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { RefObject } from 'react';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function ChatInput({ value, onChange, onSend, disabled, inputRef }: ChatInputProps) {
  return (
    <div className="flex gap-2 border-t bg-white p-4">
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !disabled && onSend()}
        placeholder="Mesajınızı yazın..."
        disabled={disabled}
        className="flex-1"
      />
      <Button onClick={onSend} disabled={disabled || !value.trim()} size="icon" className="bg-violet-600 hover:bg-violet-700">
        <Send className="h-4 w-4" />
      </Button>
    </div>
  );
}
