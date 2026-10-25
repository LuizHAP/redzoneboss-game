import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@game/components/ui/select/select';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <Select
      value={theme ?? 'system'}
      onValueChange={(v) => {
        trackEvent('feature_used', { feature: 'header.theme_switch' });
        setTheme(v);
      }}
    >
      <SelectTrigger className="h-8 w-24 text-xs border-input bg-background">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="light" className="cursor-pointer">
          <div className="flex items-center gap-2">
            <Sun className="h-3.5 w-3.5" />
            <span>Light</span>
          </div>
        </SelectItem>
        <SelectItem value="dark" className="cursor-pointer">
          <div className="flex items-center gap-2">
            <Moon className="h-3.5 w-3.5" />
            <span>Dark</span>
          </div>
        </SelectItem>
        <SelectItem value="system" className="cursor-pointer">
          <div className="flex items-center gap-2">
            <Monitor className="h-3.5 w-3.5" />
            <span>System</span>
          </div>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
