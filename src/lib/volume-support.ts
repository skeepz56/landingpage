/** Unterstützt dieses Gerät `volume`? (iOS ignoriert es: dort schaltet nur `muted`.) */
export function volumeWorks(): boolean {
  try {
    const probe = new Audio();
    probe.volume = 0.5;
    return probe.volume === 0.5;
  } catch {
    return false;
  }
}
