"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_STORE_THEME_ID,
  STORE_THEME_PRESETS,
  type StoreThemeId,
} from "@/lib/theme/presets";

interface ThemePickerProps {
  value: StoreThemeId;
  onChange: (themeId: StoreThemeId) => void;
}

export function ThemePicker({ value, onChange }: ThemePickerProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {STORE_THEME_PRESETS.map((theme) => {
        const selected = value === theme.id;
        const isDefault = theme.id === DEFAULT_STORE_THEME_ID;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => onChange(theme.id)}
            className={cn(
              "relative text-left rounded-2xl border-2 p-4 transition-all",
              "hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              selected
                ? "border-primary bg-primary/5 shadow-sm"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            {selected && (
              <span className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
                <Check className="h-3.5 w-3.5" />
              </span>
            )}
            <div className="flex gap-1.5 mb-3">
              {theme.swatch.map((color) => (
                <span
                  key={color}
                  className="h-8 w-8 rounded-full border border-black/10 shadow-sm"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <p className="font-bold text-sm text-foreground pr-8">{theme.name}</p>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">{theme.description}</p>
            {isDefault && (
              <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wide text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                Default
              </span>
            )}
            <div
              className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: theme.primary }}
            >
              <span className="opacity-90">Preview button</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
