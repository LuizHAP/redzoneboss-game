/**
 * Broadcast Header
 *
 * Sticky REDZONE BOSS LIVE bar: live badge plus the field / mute / fullscreen toggles.
 */

import { Tv, Volume2, VolumeX, Maximize2, Eye, EyeOff } from 'lucide-react';

import { Button } from '@game/components/ui/button/button';

export interface BroadcastHeaderProps {
  /** Game is running and not paused — drives the pulsing LIVE badge. */
  isLive: boolean;
  showField: boolean;
  isMuted: boolean;
  onToggleField: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export function BroadcastHeader({
  isLive,
  showField,
  isMuted,
  onToggleField,
  onToggleMute,
  onToggleFullscreen,
}: BroadcastHeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-sm border-b border-white/10">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-primary">
            <Tv className="h-5 w-5" />
            <span className="font-bold text-sm sm:text-base">REDZONE BOSS LIVE</span>
          </div>

          {isLive && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-red-500 font-medium">LIVE</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleField}
            title={showField ? 'Hide field' : 'Show field'}
          >
            {showField ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onToggleMute} className="hidden sm:flex">
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleFullscreen}
            className="hidden sm:flex"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
