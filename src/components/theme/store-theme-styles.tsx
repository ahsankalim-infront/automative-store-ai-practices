import { storeThemeCssBlock } from "@/lib/theme/presets";

/** Injects dynamic store theme CSS variables (server-rendered, no flash). */
export function StoreThemeStyles({ themeId }: { themeId?: string | null }) {
  const css = storeThemeCssBlock(themeId);
  return (
    <style
      id="store-theme-vars"
      dangerouslySetInnerHTML={{ __html: css }}
    />
  );
}
