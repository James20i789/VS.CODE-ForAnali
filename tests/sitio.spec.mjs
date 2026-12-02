import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') {
      await route.continue();
    } else {
      await route.abort();
    }
  });
});

test('el catálogo funciona sin JavaScript y abre las diez experiencias bajo un prefijo', async ({ page, browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 780 } });
  try {
    const landing = await context.newPage();
    await landing.goto(baseURL);
    await expect(landing.getByRole('heading', { level: 1 })).toHaveText('Experiencias para Analí');
    expect(await landing.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const links = await landing.getByRole('main').getByRole('link').evaluateAll(items => items.map(item => item.href));
    expect(new Set(links).size).toBe(10);
    const errors = [];
    const broken = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(baseURL) && !response.ok()) broken.push(response.url());
    });
    for (const link of links) {
      expect(link.startsWith(baseURL)).toBe(true);
      const response = await page.goto(link);
      expect(response.ok(), link).toBe(true);
      await expect(page).toHaveTitle(/\S/);
    }
    expect(errors).toEqual([]);
    expect(broken).toEqual([]);
  } finally {
    await context.close();
  }
});

test('el calendario descarga su propio HTML con las puertas y el calendario de Lima', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-03T04:59:55Z') });
  await page.goto('Calendario.Adviento.html');
  await expect(page.locator('#calendar button')).toHaveCount(24);

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar HTML' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('calendario-de-adviento.html');
  expect(await readFile(await file.path())).toEqual(await readFile('dist/Calendario.Adviento.html'));

  const dayTwo = page.getByRole('button', { name: '2 de diciembre. Disponible.', exact: true });
  await expect(dayTwo).toHaveAttribute('aria-current', 'date');
  await page.getByRole('link', { name: 'Abrir la puerta de hoy' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Dentro está tu sorpresa de hoy.');
  await page.clock.fastForward(16_000);
  await expect(dialog).toContainText('Dentro está la sorpresa de este día.');
  await dialog.getByRole('button', { name: 'Abrir el sobre' }).click();
  await expect(page.locator('#progress')).toHaveAttribute('value', '1');
  await page.keyboard.press('Escape');
  await expect(page.locator('#start')).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: '2 de diciembre. Abierta.', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '3 de diciembre. Disponible.', exact: true })).toHaveAttribute('aria-current', 'date');
  await page.getByRole('button', { name: '4 de diciembre. Cerrada.', exact: true }).click();
  await expect(dialog).toContainText('Esta puerta se abre el 4 de diciembre');
  await expect(dialog.getByRole('button', { name: 'Abrir el sobre' })).toBeHidden();
});

test('la invitación permite ambas respuestas, copiar y reiniciar en una pantalla estrecha', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(text) {
          if (!window.allowCopy) throw new Error('Permiso denegado para la prueba');
          window.copiedText = text;
        }
      }
    });
  });
  await page.goto('propuesta_interactiva_james_rios.html');

  const no = page.getByRole('button', { name: 'No, gracias' });
  await no.scrollIntoViewIfNeeded();
  const position = await no.boundingBox();
  await no.hover();
  expect(await no.boundingBox()).toEqual(position);
  await no.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Gracias por responder' })).toBeFocused();
  await expect(page.locator('#celebrationView')).toBeHidden();
  await page.getByRole('button', { name: 'Volver a la invitación' }).click();
  await expect(page.locator('#mainQuestionTitle')).toBeFocused();
  await page.locator('#yesBtn').click();
  await expect(page.locator('#celebrationView h2')).toBeFocused();

  const cinema = page.getByRole('button', { name: 'Cine y Palomitas' });
  await cinema.click();
  await expect(cinema).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.plan-option[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator('#selectedPlanDisplay')).toContainText('Cine y Palomitas');
  const copy = page.getByRole('button', { name: 'Copiar respuesta para James' });
  await copy.click();
  await expect(page.getByRole('status')).toContainText('cópialo manualmente');
  await expect(page.getByRole('textbox', { name: 'Respuesta para copiar' })).toBeFocused();
  await expect(page.locator('#answerText')).toHaveValue(/Cine y Palomitas/);
  await page.evaluate(() => { window.allowCopy = true; });
  await copy.click();
  await expect(page.getByRole('status')).toHaveText('Respuesta copiada.');
  expect(await page.evaluate(() => window.copiedText)).toContain('Cine y Palomitas');
  await page.getByRole('button', { name: 'Repetir' }).click();
  await page.locator('#yesBtn').click();
  await expect(page.locator('#selectedPlanDisplay')).toContainText('Café, Postre y Charla');
  await expect(page.getByRole('status')).toBeEmpty();
});

test('la galería admite teclado, devuelve el foco y activa la música a petición', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('UnPedacitodeTi.html');
  await page.locator('#enter').click();
  const music = page.getByRole('button', { name: 'Activar música de YouTube' });
  await expect(music).toBeFocused();
  await expect(page.locator('#yt')).not.toHaveAttribute('src', /youtube/);
  const photo = page.getByRole('button', { name: /Ampliar foto/ }).first();
  await photo.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Vista ampliada de la foto' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img')).toHaveAttribute('alt', /\S/);
  await expect(dialog.getByRole('button', { name: 'Cerrar foto' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(photo).toBeFocused();
  await music.click();
  await expect(page.locator('#yt')).toHaveAttribute('src', /youtube-nocookie/);
  await expect(page.getByRole('button', { name: 'Desactivar música de YouTube' })).toHaveAttribute('aria-pressed', 'true');
});

test('la segunda versión de flores revela el mensaje con teclado y sin JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(new URL('Flores_Amarillas_ByAlfredo.V2.html', baseURL).href);
    const summary = page.locator('summary');
    await expect(page.locator('#reveal')).toBeHidden();
    await summary.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#reveal')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('el campo mantiene la carta y las escenas si falta IntersectionObserver', async ({ page }) => {
  await page.addInitScript(() => { delete window.IntersectionObserver; });
  await page.goto('FREE-CAMP.FLOWERS.html');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#letterBtn').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#letterCard')).toBeVisible();
  await expect(page.locator('#c1')).toHaveClass(/is-in/);
});

test('un girasol visible responde al clic sobre su marcador', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('FREE-CAMP.FLOWERS.html');
  await page.locator('#specialzone').scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.mouse.click(400, 300);
  await expect(page.locator('#toast')).toContainText('Creo que encontraste uno diferente.');
});

test('las páginas de cumpleaños, flores, jardín y recuerdos conservan sus interacciones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('Cumplea%C3%B1os.feliz.html');
  await page.locator('#boton-inicio').click();
  await expect(page.locator('#pantalla-carta')).toHaveClass(/pantalla--visible/);

  await page.goto('Flores.Amarilla-ByAlfredo.html');
  const flower = page.locator('#secret-grid button').first();
  await flower.click();
  await expect(flower).toHaveAttribute('aria-expanded', 'true');

  await page.goto('Jardin.Amarillo-ByAlfredo.html');
  const envelope = page.locator('#envelope');
  await envelope.click();
  await expect(envelope).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#garden-grid button').first().click();
  await expect(page.locator('#garden-count')).toHaveText('1');

  await page.goto('Preview-Web.ByJamesito.html');
  await page.locator('[data-panel="secret"]').click();
  await page.locator('#secretBox').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#secretBox')).toHaveClass(/unlocked/);
});

test('cerrar la constelación cancela la revelación pendiente de la carta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('Constelaci%C3%B3n.html');
  await page.locator('#skipBtn').click();
  const trigger = page.locator('[data-panel="secret"]');
  await trigger.click();
  const panel = page.getByRole('dialog', { name: 'Un mensaje solo para ti' });
  await expect(panel.locator('.panel__card')).toBeFocused();
  const orb = panel.locator('.orb');
  await orb.focus();
  await page.keyboard.down('Space');
  await page.clock.fastForward(2300);
  await page.keyboard.up('Space');
  await expect(orb).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.clock.fastForward(2500);
  await expect(page.locator('.secret .lock')).not.toHaveClass(/is-done/);
  await trigger.click();
  await expect(panel.locator('.letter')).toBeVisible();
});
