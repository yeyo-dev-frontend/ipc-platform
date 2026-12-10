import QRCode from "qrcode";
import ipcLogo from "@ipc/logo";

const DARK = "#0a244b";
const LIGHT = "#ffffff";
// Margen blanco estándar alrededor del código (en módulos).
const QUIET_ZONE = 4;
// Tamaño aproximado del PNG: se dibuja con un número entero de píxeles por
// módulo para que todos los cuadros midan lo mismo y el código no se tuerza.
const TARGET_SIZE = 640;
// Parte del logo con las letras «IPC» (sin la línea ni el subtítulo, que a
// este tamaño no se leen). Fracciones del archivo LOGO.webp de la web.
const LOGO_MARK = { x: 0.079, y: 0.078, width: 0.914, height: 0.628 };

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius);
  else ctx.rect(x, y, width, height);
  ctx.closePath();
}

// Ancho del recuadro central en módulos: impar para quedar centrado en la
// rejilla y pequeño (≈6 % del área) para que la corrección de errores «H»
// lo lea sin problemas.
const oddModules = (value) => Math.max(3, Math.round(value) | 1);

export async function renderQrWithLogo(provisioningUri) {
  const qr = QRCode.create(provisioningUri, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const total = count + QUIET_ZONE * 2;
  const scale = Math.max(4, Math.floor(TARGET_SIZE / total));
  const size = total * scale;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible.");

  ctx.fillStyle = LIGHT;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = DARK;
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        ctx.fillRect(
          (col + QUIET_ZONE) * scale,
          (row + QUIET_ZONE) * scale,
          scale,
          scale,
        );
      }
    }
  }

  const badgeCols = oddModules(count * 0.34);
  const badgeRows = oddModules(badgeCols / 2.6);
  const badgeX = (QUIET_ZONE + (count - badgeCols) / 2) * scale;
  const badgeY = (QUIET_ZONE + (count - badgeRows) / 2) * scale;
  const badgeWidth = badgeCols * scale;
  const badgeHeight = badgeRows * scale;

  roundedRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, scale * 1.5);
  ctx.fillStyle = LIGHT;
  ctx.fill();

  const padding = scale * 1.1;
  const boxWidth = badgeWidth - padding * 2;
  const boxHeight = badgeHeight - padding * 2;
  try {
    const logo = await loadImage(ipcLogo);
    const sx = logo.naturalWidth * LOGO_MARK.x;
    const sy = logo.naturalHeight * LOGO_MARK.y;
    const sw = logo.naturalWidth * LOGO_MARK.width;
    const sh = logo.naturalHeight * LOGO_MARK.height;
    // Se respeta la proporción del logo: nunca se estira.
    const fit = Math.min(boxWidth / sw, boxHeight / sh);
    const width = sw * fit;
    const height = sh * fit;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      logo,
      sx,
      sy,
      sw,
      sh,
      badgeX + (badgeWidth - width) / 2,
      badgeY + (badgeHeight - height) / 2,
      width,
      height,
    );
  } catch {
    ctx.fillStyle = DARK;
    ctx.font = `bold ${Math.round(boxHeight * 0.9)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("IPC", size / 2, size / 2);
  }

  return canvas.toDataURL("image/png");
}
