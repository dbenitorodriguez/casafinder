'use client';

import React, { useState } from 'react';
import { FavoriteLevel } from '@casafinder/shared';
import { cn } from '@/lib/cn';

interface FavoriteButtonProps {
  propertyId: string;
  initialLevel?: FavoriteLevel | string | null;
  className?: string;
  onFavoriteChange?: (newLevel: FavoriteLevel | null) => void;
}

const FAVORITE_CONFIG: Record<
  FavoriteLevel,
  { label: string; icon: string; next: FavoriteLevel | null; buttonClass: string }
> = {
  [FavoriteLevel.ME_GUSTA]: {
    label: 'Me gusta',
    icon: '⭐',
    next: FavoriteLevel.ME_ENCANTA,
    buttonClass: 'bg-amber-50 border-amber-300 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-700',
  },
  [FavoriteLevel.ME_ENCANTA]: {
    label: 'Me encanta',
    icon: '❤️',
    next: FavoriteLevel.PARA_VER,
    buttonClass: 'bg-rose-50 border-rose-300 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-700',
  },
  [FavoriteLevel.PARA_VER]: {
    label: 'Para ver',
    icon: '👁️',
    next: null,
    buttonClass: 'bg-sky-50 border-sky-300 text-sky-600 hover:bg-sky-100 dark:bg-sky-950/40 dark:border-sky-700',
  },
};

export default function FavoriteButton({
  propertyId,
  initialLevel = null,
  className,
  onFavoriteChange,
}: FavoriteButtonProps) {
  const [currentLevel, setCurrentLevel] = useState<FavoriteLevel | null>(
    (initialLevel as FavoriteLevel) || null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (isSubmitting) return;

    // Cycle order: No favorite -> ME_GUSTA -> ME_ENCANTA -> PARA_VER -> No favorite
    let nextLevel: FavoriteLevel | null = null;
    if (!currentLevel) {
      nextLevel = FavoriteLevel.ME_GUSTA;
    } else {
      nextLevel = FAVORITE_CONFIG[currentLevel]?.next ?? null;
    }

    const previousLevel = currentLevel;
    setCurrentLevel(nextLevel);
    onFavoriteChange?.(nextLevel);
    setIsSubmitting(true);

    try {
      if (nextLevel) {
        const response = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            propertyId,
            level: nextLevel,
          }),
        });
        if (!response.ok) {
          throw new Error('Error al guardar favorito');
        }
      } else {
        const response = await fetch('/api/favorites', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId }),
        });
        if (!response.ok) {
          throw new Error('Error al eliminar favorito');
        }
      }
    } catch (error) {
      console.error('Error al actualizar estado de favorito:', error);
      // Revert on error
      setCurrentLevel(previousLevel);
      onFavoriteChange?.(previousLevel);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentConfig = currentLevel ? FAVORITE_CONFIG[currentLevel] : null;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isSubmitting}
      title={currentConfig ? `${currentConfig.icon} ${currentConfig.label} (Clic para cambiar)` : 'Sin favorito (Clic para marcar)'}
      aria-label={currentConfig ? currentConfig.label : 'Sin favorito'}
      className={cn(
        'group relative inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1 text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 disabled:opacity-50',
        currentConfig
          ? currentConfig.buttonClass
          : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
        className
      )}
    >
      <span className="text-base leading-none">
        {currentConfig ? currentConfig.icon : '☆'}
      </span>
      <span className="hidden sm:inline text-xs">
        {currentConfig ? currentConfig.label : 'Favorito'}
      </span>
    </button>
  );
}
