import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const output = resolve(process.argv[2] || 'dist');

function replaceOnce(html, original, replacement) {
  const segments = html.split(original);
  if (segments.length !== 2) {
    throw new Error(`Se esperaba una coincidencia para: ${original.split('\n')[0]}`);
  }
  return segments.join(replacement);
}

function replaceBlock(html, start, end, replacement) {
  const first = html.indexOf(start);
  const last = html.indexOf(end, first + start.length);
  if (first < 0 || last < 0) throw new Error(`No se encontró el bloque: ${start}`);
  return replaceOnce(html, html.slice(first, last), replacement);
}

function calendar(html) {
  html = replaceOnce(html, 'id="download" href="index.html"', 'id="download" href="./Calendario.Adviento.html"');
  html = replaceOnce(html,
    'if (dialog.dataset.state === state && dialog.dataset.day === String(selectedDay)) return;',
    `const today = selectedDay === date.today;
    if (dialog.dataset.state === state && dialog.dataset.day === String(selectedDay)
        && dialog.dataset.today === String(today)) return;
    dialog.dataset.today = String(today);`);
  return html;
}

function proposal(html) {
  html = replaceOnce(html, '    <script src="https://cdn.tailwindcss.com"></script>',
    '    <link rel="stylesheet" href="./mejoras/propuesta.css">');
  html = replaceOnce(html, '<section id="celebrationView" class=', '<section id="celebrationView" hidden class=');
  html = replaceOnce(html, 'relative hidden transition-all duration-500">', 'relative transition-all duration-500">');
  html = replaceOnce(html, 'id="mainQuestionTitle" class=', 'id="mainQuestionTitle" tabindex="-1" class=');
  html = replaceOnce(html, '<h2 class="text-2xl sm:text-4xl font-extrabold text-rose-600 tracking-tight mb-2">',
    '<h2 tabindex="-1" class="text-2xl sm:text-4xl font-extrabold text-rose-600 tracking-tight mb-2">');
  html = replaceOnce(html, 'id="toggleModeBtn" type="button"',
    'id="toggleModeBtn" type="button" aria-pressed="true" aria-controls="devTerminalBox"');
  html = replaceOnce(html, 'aria-label="Alternar sonido"', 'aria-label="Efectos de sonido" aria-pressed="false"');
  html = replaceOnce(html, '<span id="soundIcon">🔊</span>', '<span id="soundIcon" aria-hidden="true">🔇</span>');
  html = replaceOnce(html, '                    No 😢', '                    No, gracias');
  html = replaceOnce(html, '¡Match confirmado al 100%!', 'Respuesta afirmativa');
  html = replaceOnce(html, '✔ ESTADO: CITA_CONFIRMADA', 'Respuesta para compartir');
  html = replaceOnce(html, '                    <span>ID #JR-2025</span>\n', '');
  html = replaceOnce(html,
    'class="plan-option bg-rose-500 text-white font-semibold py-2.5 px-3 rounded-xl border border-rose-500 transition-all text-center shadow-sm"',
    'class="plan-option bg-white hover:bg-rose-100 text-slate-700 font-semibold py-2.5 px-3 rounded-xl border border-rose-200 transition-all text-center"');
  html = replaceBlock(html, '            <!-- Contador sutil de intentos', '        </section>', '');
  html = replaceBlock(html, '            <!-- Mensaje de confirmación', '    </main>',
    `            <p id="copyFeedbackMsg" class="text-sm mt-3" role="status"></p>
            <label id="manualCopy" class="answer-copy" hidden>Respuesta para copiar
                <textarea id="answerText" rows="3" readonly></textarea>
            </label>
        </section>

        <section id="declinedView" class="glass-card w-full rounded-3xl p-6 text-center" hidden>
            <h2 tabindex="-1" class="text-2xl font-bold text-slate-800">Gracias por responder</h2>
            <p class="my-4 text-slate-700">Está bien. Respeto tu respuesta.</p>
            <button id="resetDeclinedBtn" type="button" class="rounded-xl border border-rose-200 bg-white px-4 py-3">
                Volver a la invitación
            </button>
        </section>
        <noscript>Activa JavaScript para responder a la invitación.</noscript>

`);
  return replaceBlock(html, '    <script>\n', '</body>',
    '    <script defer src="./mejoras/propuesta.js"></script>\n');
}

function gallery(html) {
  html = replaceOnce(html, '</head>', '<link rel="stylesheet" href="./mejoras/galeria.css">\n</head>');
  html = replaceBlock(html, '#modal{', '/* cards */', '');
  html = replaceOnce(html, '<div id="modal" role="dialog" aria-label="Foto"><img alt=""><p></p></div>',
    `<dialog id="photo-dialog" aria-label="Vista ampliada de la foto" aria-describedby="photo-caption">
  <form method="dialog"><button type="submit" autofocus>Cerrar foto</button></form>
  <img alt="">
  <p id="photo-caption"></p>
</dialog>`);
  html = replaceBlock(html, '/* Modal de fotos */', '/* Recuerdos */', '');
  html = replaceOnce(html, 'id="yt" title="Música"', 'id="yt" title="Música" tabindex="-1" aria-hidden="true"');
  html = replaceOnce(html, 'id="music" aria-label="Música"', 'id="music" aria-label="Activar música de YouTube" aria-pressed="false"');
  html = replaceOnce(html, "mb.onclick=()=>on?stop():play();",
    `mb.onclick=()=>{
  on ? stop() : play();
  mb.setAttribute('aria-pressed', String(on));
  mb.setAttribute('aria-label', on ? 'Desactivar música de YouTube' : 'Activar música de YouTube');
};`);
  html = replaceOnce(html, ' try{play()}catch(e){}\n', '');
  html = replaceOnce(html, "function stop(){yt.src='';",
    "function stop(){yt.removeAttribute('src');");
  html = replaceOnce(html, "scrollTo(0,0);mb.classList.add('show');",
    "scrollTo(0,0);mb.classList.add('show');mb.focus({preventScroll:true});");
  html = replaceOnce(html, 'const io=new IntersectionObserver(es=>', "const io='IntersectionObserver' in window ? new IntersectionObserver(es=>");
  html = replaceOnce(html, "{threshold:.25});\n$$('.rv').forEach(e=>io.observe(e));",
    "{threshold:.25}) : null;\n$$('.rv').forEach(e=>io ? io.observe(e) : e.classList.add('in'));");
  return replaceOnce(html, '</body>', '<script defer src="./mejoras/galeria.js"></script>\n</body>');
}

function field(html) {
  html = replaceOnce(html, "    const blur = f.layer === 'bg' ? 1.1 : 0;\n", '');
  html = replaceOnce(html, "    if (blur) cx.filter = 'blur(' + blur + 'px)';\n", '');
  html = replaceOnce(html, 'last = t; time = t;', 'last = t; time = reduce.matches ? 0 : t;');
  html = replaceOnce(html, 'time * 0.004 * (0.5 + h2)', 'time * 0.000004 * (0.5 + h2)');
  html = replaceOnce(html, 'time * b.sp * .01', 'time * b.sp * .00002');
  html = replaceOnce(html, 'drawFlower(f, t / 1000)', 'drawFlower(f, time / 1000)');
  html = replaceOnce(html, '  function drawFlower(f, t) {\n    const growth = clamp((scrollT - f.appearAt) / 0.06, 0, 1);',
    `  const specialMarker = $('#specialzone');
  function drawFlower(f, t) {
    // La flor especial debe ser visible cuando su marcador cruza el centro del lienzo.
    const appearAt = f.kind === SPECIAL && docH > 0
      ? clamp((specialMarker.offsetTop + specialMarker.offsetHeight / 2 - H / 2) / docH - .06, 0, 1)
      : f.appearAt;
    const growth = clamp((scrollT - appearAt) / 0.06, 0, 1);`);
  html = replaceOnce(html, '    if (growth <= 0) return;', '    if (growth <= 0) { f._screen = null; return; }');
  html = replaceOnce(html, "      cv.addEventListener('pointerdown', e => {",
    `      document.addEventListener('click', e => {
        if (!e.target.closest('main') || e.target.closest('.scene__inner')) return;`);
  html = replaceOnce(html, "    if (!running) { raf = requestAnimationFrame(frame); return; }\n", '');
  html = replaceOnce(html, '    start() { running = true; last = 0; },\n    stop() { running = false; },',
    `    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },`);
  html = replaceBlock(html, '  let started = false;\n  const io = new IntersectionObserver', '  io.observe(el);',
    `  if (!('IntersectionObserver' in window)) { cb(); return; }
  const io = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    io.disconnect();
    cb();
  }, { threshold });
`);
  html = replaceOnce(html, "  window.addEventListener('special-touched', async () => {",
    `  let playing = false;
  window.addEventListener('special-touched', async () => {
    if (playing) return;
    playing = true;`);
  return replaceOnce(html, '    Field.darken(false);', '    Field.darken(false);\n    playing = false;');
}

function flowers(html) {
  html = replaceOnce(html, 'button{margin-top:24px;', 'summary{display:inline-block;margin-top:24px;');
  html = replaceOnce(html, 'button:hover{', 'summary:hover{');
  html = replaceBlock(html, '  <button onclick=', '    <p>Espero',
    '  <details>\n    <summary>Tengo algo más que decirte 🌻</summary>\n    <div id="reveal" class="reveal">\n');
  return replaceOnce(html, '  </div>\n\n  <div class="signature">', '    </div>\n  </details>\n\n  <div class="signature">');
}

function constellation(html) {
  return replaceOnce(html,
    "    unlockTimer = setTimeout(() => lock.classList.add('is-done'), 900);\n    unlockTimer = setTimeout(() => showLetter(false), 2100);",
    `    unlockTimer = setTimeout(() => {
      lock.classList.add('is-done');
      unlockTimer = setTimeout(() => showLetter(false), 1200);
    }, 900);`);
}

const corrections = new Map([
  ['Calendario.Adviento.html', calendar],
  ['Constelación.html', constellation],
  ['Flores_Amarillas_ByAlfredo.V2.html', flowers],
  ['FREE-CAMP.FLOWERS.html', field],
  ['UnPedacitodeTi.html', gallery],
  ['propuesta_interactiva_james_rios.html', proposal]
]);

if (existsSync(output)) throw new Error(`El directorio de salida ya existe. Elige otra ruta: ${output}`);
mkdirSync(dirname(output), { recursive: true });
const stage = mkdtempSync(join(dirname(output), '.sitio-'));

try {
  const pages = readdirSync(repo).filter(name => name.endsWith('.html'));
  for (const name of corrections.keys()) {
    if (!pages.includes(name)) throw new Error(`Falta el HTML original: ${name}`);
  }
  for (const name of pages) {
    const source = join(repo, name);
    const target = join(stage, name);
    const correction = corrections.get(name);
    if (correction) {
      try {
        writeFileSync(target, correction(readFileSync(source, 'utf8')));
      } catch (error) {
        throw new Error(`${name}: ${error.message}`, { cause: error });
      }
    } else {
      cpSync(source, target);
    }
  }

  const assets = join(stage, 'mejoras');
  mkdirSync(assets);
  for (const name of ['galeria.css', 'galeria.js', 'propuesta.js']) {
    cpSync(join(repo, 'mejoras', name), join(assets, name));
  }
  execFileSync(process.execPath, [
    require.resolve('tailwindcss/lib/cli.js'),
    '--input', join(repo, 'mejoras', 'propuesta.css'),
    '--content', join(stage, 'propuesta_interactiva_james_rios.html'),
    '--output', join(assets, 'propuesta.css'),
    '--minify'
  ], { cwd: repo, stdio: 'inherit' });
  renameSync(stage, output);
  console.log(`Se generaron ${pages.length} páginas en ${output}`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
