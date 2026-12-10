import QRCode from "qrcode";

/** Quiet zone around the code, in modules. The QR standard asks for 4. */
const QUIET = 4;

export type QrData = {
  /** Side length in modules, including the quiet zone. */
  size: number;
  /** Whether the module at (x, y) inside the code, quiet zone excluded, is dark. */
  isDark: (x: number, y: number) => boolean;
  /** Number of modules in the code itself, quiet zone excluded. */
  modules: number;
};

/** Builds the QR code for some text. Error correction M survives a scuffed or glared screen. */
export function qrData(text: string): QrData {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  return { size: n + QUIET * 2, modules: n, isDark: (x, y) => Boolean(qr.modules.get(y, x)) };
}

/**
 * An SVG path for the dark modules. Horizontal runs are merged into one rectangle each, so the
 * drawing stays small and renders without seams.
 */
export function qrPath(text: string): { size: number; d: string } {
  const { size, modules, isDark } = qrData(text);
  const parts: string[] = [];
  for (let y = 0; y < modules; y += 1) {
    let x = 0;
    while (x < modules) {
      if (!isDark(x, y)) {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < modules && isDark(x + run, y)) run += 1;
      parts.push(`M${x + QUIET} ${y + QUIET}h${run}v1h-${run}z`);
      x += run;
    }
  }
  return { size, d: parts.join("") };
}
