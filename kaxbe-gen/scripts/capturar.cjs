// Graba una animación HTML cuadro por cuadro: node capturar.cjs escena.html#3 dur ancho alto fps salida.mp4 [golpes]
// La página debe definir window.dibujar(t, dur, golpes), que pinta el instante t en segundos.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const { pathToFileURL } = require("url");

(async () => {
  const [ref, dur, W, H, fps, salida, golpes = "[]"] = process.argv.slice(2);
  const [archivo, hash = ""] = ref.split("#");
  const ruta = process.env.CHROME_PATH;
  const nav = await chromium.launch(ruta ? { executablePath: ruta } : {});
  const pag = await nav.newPage({ viewport: { width: +W, height: +H } });
  const errores = [];
  pag.on("pageerror", (e) => errores.push(e.message));
  await pag.goto(pathToFileURL(archivo).href + (hash ? "#" + hash : ""));
  await pag.evaluate(() => document.fonts.ready);
  if (!(await pag.evaluate(() => typeof window.dibujar === "function")))
    throw new Error("la página no define window.dibujar(t, dur). " + errores.join(" | "));
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", fps,
    "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", salida],
    { stdio: ["pipe", "inherit", "inherit"] });
  const fin = new Promise((ok, mal) => ff.on("close", (c) => (c ? mal(new Error("ffmpeg " + c)) : ok())));
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    await pag.evaluate(([t, d, g]) => window.dibujar(t, d, g), [i / fps, +dur, JSON.parse(golpes)]);
    const jpg = await pag.screenshot({ type: "jpeg", quality: 93 });
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await fin;
  await nav.close();
  if (errores.length) throw new Error("errores en la página: " + errores[0]);
})().catch((e) => { console.error(e.message); process.exit(1); });
