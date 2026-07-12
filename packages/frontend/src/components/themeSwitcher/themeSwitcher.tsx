import { Moon, Sun, Monitor } from 'lucide-react';

import { useTheme } from '../themeProvider/themeProvider';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <Select value={theme} onValueChange={(v) => setTheme(v as 'light' | 'dark' | 'system')}>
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
