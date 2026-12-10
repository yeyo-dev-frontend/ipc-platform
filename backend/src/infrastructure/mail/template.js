// Composición común de los correos: texto plano + HTML sencillo con la marca del instituto.
export const INSTITUTE = "Instituto Privado Celendín";

export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

export const limaTime = (date) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(date);

export function compose({
  template,
  to,
  subject,
  greeting,
  lines,
  action,
  closing,
  header = "Panel administrativo",
}) {
  const textParts = [greeting, "", ...lines];
  if (action) textParts.push("", `${action.label}: ${action.url}`);
  if (action?.code) textParts.push("", `Si el enlace no abre, usa este código: ${action.code}`);
  textParts.push("", ...closing, "", `— ${INSTITUTE}`);
  const button = action
    ? `<p style="margin:24px 0"><a href="${escape(action.url)}" style="background:#0b1528;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">${escape(action.label)}</a></p>` +
      (action.code
        ? `<p style="font-size:13px;color:#555">Si el botón no funciona, usa este código en el panel:<br><code style="font-size:14px">${escape(action.code)}</code></p>`
        : "")
    : "";
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;color:#1d2433;line-height:1.5;max-width:560px;margin:0 auto;padding:24px">
<p style="font-size:13px;color:#555;border-bottom:3px solid #f28c28;padding-bottom:8px">${INSTITUTE} · ${escape(header)}</p>
<p>${escape(greeting)}</p>
${lines.map((line) => `<p>${escape(line)}</p>`).join("\n")}
${button}
${closing.map((line) => `<p style="font-size:13px;color:#555">${escape(line)}</p>`).join("\n")}
</body></html>`;
  return { template, to, subject, text: textParts.join("\n"), html };
}
