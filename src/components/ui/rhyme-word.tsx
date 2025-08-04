import React, { useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RhymeWordProps {
  word: string;
  rhymeKey: string;
  rhymeGroup: number;
  colorClass: string;
  showAtFormat: boolean;
  onRemoveRhyme: (word: string) => void;
  enableRemoval?: boolean;
}

export const RhymeWord: React.FC<RhymeWordProps> = ({
  word,
  rhymeKey,
  rhymeGroup,
  colorClass,
  showAtFormat,
  onRemoveRhyme,
  enableRemoval = true
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onRemoveRhyme(word);
  };

  const displayText = showAtFormat ? `@${word}` : word;

  return (
    <span
      className={cn(
        "relative inline-block px-1 rounded font-medium transition-all duration-200",
        colorClass,
        isHovered && enableRemoval && "pr-6 transform scale-105",
        "cursor-pointer select-none"
      )}
      title={`Rhyme group: ${rhymeGroup} (${rhymeKey})`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {displayText}
      {isHovered && enableRemoval && (
        <button
          onClick={handleRemove}
          className={cn(
            "absolute -top-1 -right-1 w-4 h-4 rounded-full",
            "bg-red-500 text-white text-xs flex items-center justify-center",
            "hover:bg-red-600 transition-colors duration-150",
            "shadow-sm border border-white"
          )}
          title="Remove rhyme highlighting"
        >
          <X className="w-2.5 h-2.5" />
        </button>
      )}
    </span>
  );
};

// Hook for managing removed rhymes
export const useRemovedRhymes = () => {
  const [removedRhymes, setRemovedRhymes] = useState<Set<string>>(new Set());

  const removeRhyme = (word: string) => {
    setRemovedRhymes(prev => new Set([...prev, word.toLowerCase()]));
  };

  const restoreRhyme = (word: string) => {
    setRemovedRhymes(prev => {
      const newSet = new Set(prev);
      newSet.delete(word.toLowerCase());
      return newSet;
    });
  };

  const isRhymeRemoved = (word: string) => {
    return removedRhymes.has(word.toLowerCase());
  };

  const clearRemovedRhymes = () => {
    setRemovedRhymes(new Set());
  };

  return {
    removedRhymes,
    removeRhyme,
    restoreRhyme,
    isRhymeRemoved,
    clearRemovedRhymes
  };
};