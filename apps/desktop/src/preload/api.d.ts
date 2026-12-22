/** API the preload script exposes to the renderer as `window.bizna`. */
export interface DesktopApi {
  versions: { electron: string; chrome: string; node: string };
}

declare global {
  interface Window {
    bizna: DesktopApi;
  }
}
