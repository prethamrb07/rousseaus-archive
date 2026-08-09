export async function requestFocusFullscreen(): Promise<void> {
  if (document.fullscreenElement) return;

  await document.documentElement.requestFullscreen().catch(() => {});
}
