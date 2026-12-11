'use strict';
const $ = (id) => document.getElementById(id);

/* ---------- Haus: Licht und Zustand ---------- */
{
  const wurzel = document.documentElement;
  const schalter = $('schalter');
  const zustand = $('zustand');
  const hausText = () => `haus.licht = .${wurzel.dataset.licht}`;

  schalter.addEventListener('click', () => {
    const an = wurzel.dataset.licht !== 'an';
    wurzel.dataset.licht = an ? 'an' : 'aus';
    schalter.setAttribute('aria-checked', String(an));
    document.querySelectorAll('.zimmer.hell').forEach((z) => z.classList.remove('hell'));
    zustand.textContent = hausText();
  });

  // Zimmer im Bild und Eintrag in der Liste gehören zusammen: zeigt man auf eins, reagiert beides.
  for (const zimmer of document.querySelectorAll('.zimmer')) {
    const { name } = zimmer.dataset;
    const eintrag = document.querySelector(`[data-zu="${name}"]`);
    const zeigen = () => { zustand.textContent = `${name}.licht = .an`; zimmer.classList.add('gezeigt'); eintrag.classList.add('an'); };
    const zurueck = () => { zustand.textContent = hausText(); zimmer.classList.remove('gezeigt'); eintrag.classList.remove('an'); };
    for (const teil of [zimmer, eintrag]) {
      teil.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') zeigen(); }); // am Handy zählt gleich der erste Tipp
      teil.addEventListener('pointerleave', zurueck);
    }
    eintrag.addEventListener('focus', zeigen);
    eintrag.addEventListener('blur', zurueck);
  }

  // Knapp daneben getippt gilt auch: Im Umkreis von 36 Pixeln gewinnt das nächste Zimmer.
  $('haus').addEventListener('click', (e) => {
    if (e.target.closest('.zimmer')) return;
    for (let r = 6; r <= 36; r += 6) {
      for (let w = 0; w < 16; w += 1) {
        const treffer = document.elementFromPoint(e.clientX + r * Math.cos(w * Math.PI / 8), e.clientY + r * Math.sin(w * Math.PI / 8))?.closest('.zimmer');
        if (treffer) { location.hash = treffer.getAttribute('href'); return; }
      }
    }
  });

  // Auf schmalen Bildschirmen rückt das Haus groß ins Bild
  const schmal = matchMedia('(max-width: 1100px), (max-aspect-ratio: 3/2)');
  const ausschnitt = () => {
    $('haus').setAttribute('viewBox', schmal.matches ? '765 45 900 1000' : '0 30 1830 1030');
    $('haus').setAttribute('preserveAspectRatio', schmal.matches ? 'xMidYMid slice' : 'xMaxYMid slice');
  };
  schmal.addEventListener('change', ausschnitt);
  ausschnitt();

  // Wer ein Zimmer besucht, macht dort das Licht an. Es bleibt an, und oben steht, wo man gerade ist.
  const ort = $('ort');
  const zimmerZu = (abschnitt) => document.querySelector(`.zimmer[href="#${abschnitt.id}"]`);
  const waechter = new IntersectionObserver((eintraege) => {
    for (const { isIntersecting, target } of eintraege) {
      if (!isIntersecting) continue;
      const zimmer = zimmerZu(target);
      ort.hidden = !zimmer;
      if (!zimmer) continue;
      zimmer.classList.add('hell');
      ort.textContent = `${zimmer.dataset.name}.licht = .an`;
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main > section').forEach((s) => waechter.observe(s));
}

/* ---------- Schlafzimmer: Licht geht erst aus, wenn beide Handys abgesteckt sind ---------- */
{
  const kammer = $('kammer');
  const handys = [$('handy1'), $('handy2')];
  const laedt = (handy) => handy.getAttribute('aria-pressed') === 'true';
  const stecke = (handy, an) => {
    handy.setAttribute('aria-pressed', String(an));
    handy.querySelector('small').textContent = an ? 'lädt' : 'abgesteckt';
    kammer.classList.toggle(handy.id.replace('handy', 'ohne'), !an);
  };
  const szene = (name, text) => { kammer.dataset.szene = name; $('kammertext').textContent = text; };

  $('licht-an').addEventListener('click', () => {
    handys.forEach((h) => stecke(h, true));
    szene('abend', 'Abends: Deckenspots und Schlauch sind an, die Handys laden.');
  });
  $('nachtmodus').addEventListener('click', () => {
    handys.forEach((h) => stecke(h, true));
    szene('nacht', 'Nachtmodus: Nur der Schlauch leuchtet, blau mit 10 Prozent.');
  });
  for (const handy of handys) {
    handy.addEventListener('click', () => {
      if (kammer.dataset.szene === 'morgen') { $('kammertext').textContent = 'Schon Morgen. Mit „Nachtmodus“ geht es von vorn los.'; return; }
      stecke(handy, !laedt(handy));
      const amKabel = handys.filter(laedt).length;
      if (kammer.dataset.szene === 'abend') $('kammertext').textContent = 'Abends passiert nichts. Die Regel gilt nur morgens zwischen 5 und 10 Uhr.';
      else if (amKabel === 0) szene('morgen', 'Moin! Beide sind wach, der Schlauch geht aus.');
      else $('kammertext').textContent = amKabel === 1 ? 'Eine Person schläft noch. Das Licht bleibt, wie es ist.' : 'Beide Handys laden. Gute Nacht.';
    });
  }
  for (const stelle of document.querySelectorAll('.stelle[data-drueckt]')) stelle.addEventListener('click', () => $(stelle.dataset.drueckt).click());
}

/* ---------- Dachboden: echte Partie Runde für Runde ---------- */
{
  const ausgabe = $('ausgabe');
  const knopf = $('runde');
  let naechste = 0;

  const zeigeRunde = () => {
    if (naechste >= PARTIE.length) { naechste = 0; ausgabe.textContent = ''; }
    const r = PARTIE[naechste];
    const titel = document.createElement('strong');
    titel.textContent = `🌀 Die ${r.runde}. Runde beginnt`;
    ausgabe.append(titel);
    for (const text of r.zeilen) {
      const zeile = document.createElement('div');
      zeile.textContent = text;
      if (text.startsWith('👉')) zeile.className = 'held';
      ausgabe.append(zeile);
    }
    $('bosshp').style.width = `${r.hp / 5}%`;
    $('bosszahl').textContent = `${r.hp} / 500`;
    naechste += 1;
    knopf.textContent = naechste >= PARTIE.length ? 'Noch mal von vorn' : 'Nächste Runde';
    ausgabe.scrollTop = titel.offsetTop - ausgabe.offsetTop - 8;
  };
  knopf.addEventListener('click', zeigeRunde);
  zeigeRunde();
}

/* ---------- Stube: Stempelkarte, Regeln wie in StampManager.kt ---------- */
{
  const MENUE = [
    { icon: '✨', name: 'Galactic Latte', cent: 450 },
    { icon: '🌌', name: 'Nebula Cappuccino', cent: 420 },
    { icon: '🌟', name: 'Sternenstaub-Cheesecake', cent: 380 },
    { icon: '🍩', name: 'Galactic Donut', cent: 320 },
  ];
  const euro = (cent) => (cent / 100).toFixed(2).replace('.', ',') + ' €';
  let stempel = 7;
  let vorher = 7;
  let korb = [0, 2]; // Artikelnummern in der Reihenfolge, in der sie dazukamen
  let gratis = false;
  let meldung = '';

  const zeichne = () => {
    const voll = stempel >= 10;
    if (!voll) gratis = false;
    $('stempeltext').textContent = meldung || (voll ? 'Bereit zum Einlösen! 🎉' : `${stempel} von 10 Stempeln gesammelt`);
    $('karte').classList.toggle('voll', voll);
    $('karte').innerHTML = Array.from({ length: 10 }, (_, i) => {
      const an = i < stempel;
      return `<span class="${an ? 'an' : ''} ${an && i >= vorher ? 'neu' : ''}">${an ? '☕️' : i + 1}</span>`;
    }).join('');
    [...$('menue').children].forEach((knopf, i) => {
      const menge = korb.filter((k) => k === i).length;
      knopf.querySelector('em').textContent = menge ? `${menge}×` : '+';
    });
    const summe = korb.reduce((s, i) => s + MENUE[i].cent, 0) - (gratis && korb.length ? MENUE[korb[0]].cent : 0);
    $('summe').textContent = korb.length ? `Zusammen ${euro(summe)}` : 'Such dir was aus';
    $('einloesen').hidden = !voll;
    $('einloesen').setAttribute('aria-pressed', String(gratis));
    const geschenk = korb.length ? MENUE[korb[0]].name : 'Ersten Artikel';
    $('einloesen').textContent = gratis && korb.length ? `🎁 ${geschenk} geht aufs Haus` : `🎁 ${geschenk} gratis einlösen`;
    $('bestellen').disabled = korb.length === 0;
    vorher = stempel;
  };

  $('menue').innerHTML = MENUE.map((m) =>
    `<button type="button"><span aria-hidden="true">${m.icon}</span><span>${m.name}</span><span>${euro(m.cent)}</span><em></em></button>`).join('');
  [...$('menue').children].forEach((knopf, i) => knopf.addEventListener('click', () => { korb.push(i); meldung = ''; zeichne(); }));

  $('leeren').addEventListener('click', () => { korb = []; gratis = false; meldung = ''; zeichne(); });
  $('einloesen').addEventListener('click', () => { gratis = !gratis; meldung = ''; zeichne(); });
  $('bestellen').addEventListener('click', () => {
    if (gratis) {
      stempel = Math.max(0, stempel - 10);
      vorher = stempel;
      meldung = 'Lass es dir schmecken, das ging aufs Haus! 🎁';
    } else {
      const summe = korb.reduce((s, i) => s + MENUE[i].cent, 0);
      const neu = Math.floor(summe / 500);
      stempel += neu;
      meldung = neu === 0 ? 'Bestellt! Ab 5 € gibt es einen Stempel.'
        : `Bestellt! ${neu === 1 ? '1 neuer Stempel' : neu + ' neue Stempel'} ☕️`;
    }
    korb = [];
    gratis = false;
    zeichne();
  });
  zeichne();
}

/* ---------- Keller: Goldstaub aus dem Wissensgewölbe ----------
   Derselbe Zauber wie im echten Gewölbe: Der Deckel zerfällt in 2990 Körnchen in seinen Farben,
   am höchsten Punkt wird das Buch getauscht, dann setzt sich der neue Band wieder zusammen. */
{
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const buehne = $('buehne');
  const leinwand = $('goldstaub');
  const g = leinwand.getContext('2d');
  const [X0, Y0, W, H] = [330, 60, 1140, 860]; // Ausschnitt im Bild (1800 × 1000), auf dem gezeichnet wird
  const ECKEN = [[826.1, 588.8], [973.9, 588.8], [992.9, 758.4], [807.1, 758.4]]; // Deckel auf dem Pult
  const SPALTEN = 46;
  const ZEILEN = 65;
  const DECKEL = {
    swift: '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',
    kotlin: 'Uyghf0Q2bjwx7NCJ5MZ73btu0Klfz6ZXx5tIiVMyeD4xdz0xdz0xeT8zeD4xekA0eD8ydT0wdT0wdT0wczsudT4wczsvcjovczswbzcrbjgtazUpbTcrbTYrajQoajQpajQqZzIoZzMpYy8lYy4lYCsjYSsiglErzJ9O27Zo2bNl371x5sh/4ciGUicgfEEzckE2vJxa58qC2LFizqNVx5lJfkQyeD4yczkteT8zdj0weT8ydj4xdT4wd0Aydz8ydj4xd0AydDwvdDwvdDwvdDwvazUqcjwwcjwwbzktbTcrbDYqaDImZjImaDMpZzEoaDMpaDQpZTEoZjIpYSwkXyshazopxphMz6VW17Nj/+7D2r53VCkifUIzbj0w3rtw06xeyaBPe0MveD0xdDoudTsudjwveT8zeUAzeD4yeUE0eEAzdT4wdT4wdT0wdj4xdj4xdz8yczsucTsvcDoucjswbjgsbDYrazUpbDYqbDYqaTUpaDMpaTUqZzMoYy8kYS0kYy4mYCsjXiohYi4lXikhaTgj0qhY2LRl1LNrUykifUM1cD4w17Fj0KdUgUw2bzktcDsvcTswcDsvcDsvcTwwbzwwbzwwcT0xcDwwcT4xcT4ybz0wcD0wbz0xbz0wazotbDsubj0xajgsajkuZzUraDcsZTUqZTUrZDMoZDQpZDMpYjEpYC8mXy4mXy8nXCoiWyojWiojWCkiWisijWIp0qhYzalfUykhf0Y3cT4wzKNZxJdGl2E3dTwtdDssdj0ue0Ezdz0vdz4ve0I0eUIzd0AxeEAxeEAxekIzdT4vczwuczsuekI1czsucj0vcj4wcj0vcDwucDwvbDgsajcqajYpaDMnajYqZzMnZjImZjIlZTInXywhYS0iYjAlXCofYi0oXS0ddUUlyZ5M0KtkUiggfUQ2bz4vyJtGfkUwilM1ekAzeD4xdz0xekAzczsudT4wdT0wdj4xe0Q2eEAzdj4xeUE0eUE0d0Azd0EzdUAycjwucz0wcTsvdD4ycDwvcTwwbzsvaTYpazcqazcsaTQqZTEnZDAlYy8lZTAoYCwkYC0kXCkgWykgYCshXSwdXCohazsowJZGUykifkU2cD4wilI2dTktiFEzeD4xdz0weD4yeD8ydz8ydz8yeEAzeEAzeUE0eEEzeEAzeEEzeEE0d0EzdD4wdUAydT8ycz0wcz0ycDsvbzsubjsubTktbDgsajYqazcsaDMpaTUqZjIoYy8lZTEoYC0lYS4lXCohXSohXiogXCwdYCwkYC4lg1cjUikhfUM1cD4xdDoudzsviVI0dTsvdz0xe0E1eEAzdj4xeUE0dz8yeEAzdz8yeUE0eEAzd0I0dT8xd0I0dkAzdD4wdkAydD8zcT0xcDwwcDwwcT0xcDwwbTksazcrazcsZzMpaDMpZzMpYi8kZDIpXisiXSsiYC0kXCkgXisgWiobXCohXiwjVykhUyojfEM0cD4yczktdzsviFEzdz0xeD8ydz0weEAzeUE0dz8yekI1dj4xeUE0fEU3d0EzeEI0eEI0dT8xd0I0d0Ezcz8xdD8zcT0xdEAzbzsvcDwwbDgrbjotajYqaDMpaTQqaTUrZDEmZjMqZjMqYi8mXywjXisiXisiXSsgXi4eXy0kXCkgViggUikhfkU3cT4yczktdjouiVI0eT8zdz8xeEEyeUEzeUEze0M1eEEye0M1e0M1e0U3ekU3eUQ2eUM1eUM0ekU1eUM0d0M0dEAxcz8xcj4xcj4wcT0vbjstbTksajYpaTUqajYrZzQoZzUpaDYqZjQqYS4kYS8lXisjXCkgXSsgXCscXSsiXCwiVScfUSghfEM1cD4xdDoteDwwilM1eD4x0Kd/06p8wptssIZZ7s6M5MSHonNT1KyFtItgqHleeUQ1m2lGv5NsqYBS0aqBroVZ061/kmpCyKV5u5Rkt41msopjeEUz5seIyqZ8yqh5zqp9yqt8oHhRy6l+pXxUkWNGYS8lXSohXSwhXCscWCceXS0jWCohUSgheEEycD8ydz0xdTsvi1Q2cjoth04z1aJPilQ+wpRR37JWx5NPkVQ4ilY5oXlKg008e0o/ilRArnlJnmpAh1A6wJNIh1Y1361XkWU9z55Zkl44p3VAekcuk2U6hk48d0Iulmg7e0Ixv5FNekUr06pebz8qXywjXCohWioeXS0eXy4lXSwlVCYdUikhekM0cUAzdjwvdz0xiFM0dj4xeUEzfEU2e0Q1ekM0e0M1e0U1fUc2fEc3ekQ1ekY3ekc4fEg4e0Y2ekY2e0g4d0Mzd0M0dUIydEAxc0AydUEzcD0vbjwubTosbDotajgsaTYqZjMnajgsZTMnZTInYC4kYS8mWyohWisfWyscXSsjWikgUiUdUikhekQ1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',
  };
  const farben = (band) => Uint8Array.from(atob(DECKEL[band]), (z) => z.charCodeAt(0));
  const mische = (a, b, f) => a + (b - a) * f;
  const aufDeckel = (u, v) => [0, 1].map((i) => mische(mische(ECKEN[0][i], ECKEN[1][i], u), mische(ECKEN[3][i], ECKEN[2][i], u), v));
  const ton = (px, i) => `rgb(${[.76, .68, .56].map((f, k) => (px[i * 3 + k] * f >> 4 << 4) + 8)})`;

  const stempelbild = (groesse, malen) => {
    const bild = document.createElement('canvas');
    bild.width = bild.height = groesse;
    malen(bild.getContext('2d'), groesse / 2);
    return bild;
  };
  const schein = (stufen) => (x, m) => {
    const verlauf = x.createRadialGradient(m, m, 0, m, m, m);
    stufen.forEach(([ort, farbe]) => verlauf.addColorStop(ort, farbe));
    x.fillStyle = verlauf;
    x.fillRect(0, 0, 2 * m, 2 * m);
  };
  const GLUT = stempelbild(64, schein([[0, 'rgba(255,240,200,1)'], [.3, 'rgba(255,200,110,.55)'], [1, 'rgba(255,170,70,0)']]));
  const LICHT = stempelbild(256, schein([[0, 'rgba(255,214,140,1)'], [.35, 'rgba(255,170,70,.35)'], [1, 'rgba(255,150,50,0)']]));
  const STERN = stempelbild(96, (x, m) => {
    x.drawImage(GLUT, 0, 0, 2 * m, 2 * m);
    x.fillStyle = 'rgba(255,248,220,1)';
    x.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 ? m * .05 : m * (i % 4 ? .22 : .45);
      x.lineTo(m + Math.cos(i * Math.PI / 4) * r, m + Math.sin(i * Math.PI / 4) * r);
    }
    x.fill();
  });
  const stempel = (bild, x, y, r, a) => {
    if (a < .01) return;
    g.globalAlpha = Math.min(1, a);
    g.drawImage(bild, x - r, y - r, 2 * r, 2 * r);
  };

  // Wirbel: drei Goldbahnen mit Sternblitz, dazu Staub, der aus dem Buch aufsteigt
  const [CX, CY, R] = [900, 665, 300];
  const BAHNEN = [{ a: 1, b: .3, kipp: -.18, v: 1.35, ph: 0, d: 3.2 }, { a: 1.18, b: .36, kipp: .22, v: -1.05, ph: 2.1, d: 2.4 }, { a: .82, b: .24, kipp: .05, v: 1.7, ph: 4, d: 2 }];
  const STAUB = Array.from({ length: 500 }, () => ({ w: Math.random() * 7, weit: Math.random() ** .7, hoch: .3 + Math.random() * 1.2, t0: Math.random() * .55, gr: .8 + Math.random() * 1.9, fl: Math.random() * 7, stern: Math.random() < .08 }));
  const aufBahn = (B, w, wachs) => {
    const x = Math.cos(w) * R * B.a * wachs;
    const y = Math.sin(w) * R * B.b * wachs;
    return [CX + x * Math.cos(B.kipp) - y * Math.sin(B.kipp), CY + x * Math.sin(B.kipp) + y * Math.cos(B.kipp)];
  };
  const wirbel = (p, ms) => {
    if (p >= 1) return;
    const aus = Math.max(0, (p - .8) / .2);
    const kraft = Math.min(1, p / .18) * (1 - aus);
    const wachs = .55 + .45 * Math.min(1, p / .35) + aus * .5;
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    stempel(LICHT, CX, CY, R * 1.25, kraft * (.45 + .55 * Math.min(1, p / .6)));
    for (const B of BAHNEN) {
      const kopf = B.ph + B.v * ms / 1000 * 2.2;
      for (let k = 0; k < 40; k += 1) {
        const f = 1 - k / 40;
        const [x1, y1] = aufBahn(B, kopf - Math.sign(B.v) * B.d * k / 40, wachs);
        const [x2, y2] = aufBahn(B, kopf - Math.sign(B.v) * B.d * (k + 1) / 40, wachs);
        stempel(GLUT, x1, y1, 4 + 10 * f, kraft * f * .35);
        g.globalAlpha = 1;
        g.strokeStyle = `rgba(255,${190 + 50 * f | 0},${110 + 90 * f | 0},${kraft * f * .9})`;
        g.lineWidth = 1 + 3.2 * f;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      }
      stempel(STERN, ...aufBahn(B, kopf, wachs), 42, kraft);
    }
    for (const k of STAUB) {
      const q = (p - k.t0) / .6;
      if (q <= 0) continue;
      const f = q % 1;
      const weit = R * (.12 + k.weit * .95) * (.3 + f);
      const a = kraft * Math.sin(Math.PI * f) * (.55 + .45 * Math.sin(ms / 80 + k.fl));
      stempel(k.stern ? STERN : GLUT, CX + Math.cos(k.w + f * 1.5) * weit, CY + Math.sin(k.w + f * 1.5) * weit * .45 - f * R * .55 * k.hoch, k.stern ? 15 + k.gr * 6 : k.gr * 2.2, a);
    }
  };

  // Deckel als Körnchen: s = 0 liegt auf dem Pult, s = 1 schwebt golden in der Luft
  const korn = Array.from({ length: SPALTEN * ZEILEN }, (_, i) => {
    const [x, y] = aufDeckel((i % SPALTEN + .5) / SPALTEN, (Math.floor(i / SPALTEN) + .5) / ZEILEN);
    const w = Math.random() * Math.PI * 2;
    const h = 170;
    return { i, x, y, t0: Math.random() * .55, dx: Math.cos(w) * h * (.3 + Math.random() * .9), dy: Math.sin(w) * h * .2 - h * (.4 + Math.random() * 1.1), dreh: (Math.random() - .5) * 2.4, gr: .7 + Math.random() * .8 };
  });
  const koernchen = (p, zurueck, px) => {
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const fliegend = [];
    for (const k of korn) {
      let s = Math.min(1, Math.max(0, (p - (zurueck ? .55 - k.t0 : k.t0)) / .45));
      if (zurueck) s = 1 - s;
      if (s < .12) { g.fillStyle = ton(px, k.i); g.fillRect(k.x - 2, k.y - 2, 4, 4); } else fliegend.push([k, s]);
    }
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgb(255,205,120)';
    for (const [k, s] of fliegend) {
      const e = s * s * (3 - 2 * s);
      const w = e * k.dreh;
      const b = 4 * k.gr * (1 - .5 * s);
      g.globalAlpha = 1 - .5 * (s - .12) / .88;
      g.fillRect(k.x + k.dx * e * Math.cos(w) - k.dy * e * Math.sin(w) * .3 - b / 2, k.y + k.dy * e + k.dx * e * Math.sin(w) * .3 - b / 2, b, b);
    }
  };

  let laeuft = false;
  const zeige = (band) => {
    buehne.dataset.band = band;
    for (const knopf of document.querySelectorAll('[data-band-knopf]')) knopf.setAttribute('aria-pressed', String(knopf.dataset.bandKnopf === band));
  };
  // ab: 0 = der liegende Band zerfällt zuerst, 1500 = das Buch erscheint nur aus dem Staub
  const zaubere = (ziel, ab = 0) => {
    if (laeuft) return;
    if (ruhig.matches) { zeige(ziel); return; }
    laeuft = true;
    const dichte = Math.min(1.5, devicePixelRatio || 1) * buehne.clientWidth / 1800;
    leinwand.width = W * dichte;
    leinwand.height = H * dichte;
    g.setTransform(dichte, 0, 0, dichte, -X0 * dichte, -Y0 * dichte);
    const alt = farben(buehne.dataset.band);
    const neu = farben(ziel);
    const [HIN, HER] = [1500, 1700];
    let start = null;
    buehne.classList.add('staubt');
    const bild = (jetzt) => {
      start ??= jetzt;
      const ms = jetzt - start + ab;
      g.clearRect(X0, Y0, W, H);
      if (ms >= HIN && buehne.dataset.band !== ziel) zeige(ziel);
      if (ms < HIN) koernchen(ms / HIN, false, alt);
      else if (ms < HIN + HER) koernchen((ms - HIN) / HER, true, neu);
      else buehne.classList.remove('staubt');
      wirbel((ms - ab) / (3700 - ab), ms);
      if (ms < 3700) requestAnimationFrame(bild);
      else { g.clearRect(X0, Y0, W, H); laeuft = false; }
    };
    requestAnimationFrame(bild);
  };

  for (const knopf of document.querySelectorAll('[data-band-knopf]')) knopf.addEventListener('click', () => zaubere(knopf.dataset.bandKnopf));
  $('entdecken').addEventListener('click', () => zaubere(buehne.dataset.band === 'swift' ? 'kotlin' : 'swift'));
  const ersterBlick = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    ersterBlick.disconnect();
    zaubere('swift', 1500);
  }, { threshold: .55 });
  if (!ruhig.matches) buehne.classList.add('staubt'); // leeres Pult, bis das Buch aus dem Staub erscheint
  ersterBlick.observe(buehne);

  // Im Haus steigt derselbe Goldstaub leise aus dem Buch im Keller auf
  const NS = 'http://www.w3.org/2000/svg';
  const wolke = document.createElementNS(NS, 'g');
  wolke.setAttribute('class', 'goldstaub');
  for (let i = 0; i < 34; i += 1) {
    const punkt = document.createElementNS(NS, 'circle');
    punkt.setAttribute('cx', 1290 + (Math.random() - .5) * 50);
    punkt.setAttribute('cy', 912);
    punkt.setAttribute('r', 1.2 + Math.random() * 2.2);
    punkt.style.cssText = `--x:${(Math.random() - .5) * 190}px;--y:${-18 - Math.random() * 62}px;animation-duration:${3.5 + Math.random() * 4}s;animation-delay:${-Math.random() * 8}s`;
    wolke.append(punkt);
  }
  document.querySelector('.zimmer[data-name="keller"]').append(wolke);
}

/* ---------- Kinderzimmer: KAILY zum Ausprobieren ----------
   Regeln wie in der App: Der Schweregrad folgt der Dauer, SOS wartet 5 Sekunden.
   Hier wird nichts gespeichert und nichts gesendet. */
{
  const ZEITRAFFER = 4; // eine Sekunde auf der Seite = vier Sekunden Anfall
  const GRADE = [
    { unter: 10, name: 'Leicht', farbe: '#1f9d45' },
    { unter: 20, name: 'Mittel', farbe: '#f2c500' },
    { unter: 30, name: 'Schwer', farbe: '#f08a24' },
    { unter: Infinity, name: 'Sehr schwer', farbe: '#d3222a' },
  ];
  const app = $('app');
  const sagen = (text) => { $('kailytext').textContent = text; };
  const uhrzeit = (ms) => new Date(ms).toLocaleTimeString('de-DE');

  for (const reiter of app.querySelectorAll('[data-reiter]')) {
    reiter.addEventListener('click', () => {
      app.dataset.seite = reiter.dataset.reiter;
      for (const r of app.querySelectorAll('[data-reiter]')) r.setAttribute('aria-pressed', String(r === reiter));
    });
  }

  let anfang = null;
  let takt = null;
  const dauer = () => Math.floor((Date.now() - anfang) * ZEITRAFFER / 1000);
  $('anfall').addEventListener('click', () => {
    const knopf = $('anfall');
    if (anfang === null) {
      anfang = Date.now();
      $('laufzeit').firstElementChild.textContent = '0';
      takt = setInterval(() => { $('laufzeit').firstElementChild.textContent = dauer(); }, 250);
      sagen('Die Zeit läuft, hier im Zeitraffer. Ein Tipp beendet die Aufnahme.');
    } else {
      const sek = dauer();
      const grad = GRADE.find((g) => sek < g.unter);
      const eintrag = document.createElement('li');
      const zeit = document.createElement('b');
      zeit.textContent = uhrzeit(anfang);
      eintrag.style.setProperty('--grad', grad.farbe);
      eintrag.append(zeit, `Erfasst per Timer, ${sek} Sek. (${grad.name})`);
      $('eintraege').querySelector('.leer')?.remove();
      $('eintraege').prepend(eintrag);
      clearInterval(takt);
      anfang = null;
      sagen(`Eingetragen: ${sek} Sekunden, ${grad.name.toLowerCase()}. Uhrzeit, Dauer und Farbe kommen von allein.`);
    }
    const laeuft = anfang !== null;
    knopf.classList.toggle('laeuft', laeuft);
    knopf.textContent = laeuft ? 'Anfall stoppen' : 'Anfall starten';
    $('laufzeit').hidden = !laeuft;
  });

  let rest = 5;
  let wecker = null;
  const zeigeRest = () => { $('sekunden').textContent = rest; $('rest').style.strokeDashoffset = 5 - rest; };
  const sos = (zustand, knopf, text) => {
    clearInterval(wecker);
    const hatteFokus = app.contains(document.activeElement);
    app.dataset.sos = zustand;
    if (hatteFokus && app.dataset.seite === 'sos') $(knopf).focus({ preventScroll: true });
    sagen(text);
  };
  $('sos-druecken').addEventListener('click', () => {
    rest = 5;
    zeigeRest();
    sos('countdown', 'sos-abbrechen', 'Fünf Sekunden Zeit, falls es ein Versehen war.');
    wecker = setInterval(() => {
      rest -= 1;
      zeigeRest();
      if (rest === 0) sos('alarm', 'sos-stopp', 'In der App sind jetzt die Notfallkontakte informiert, mit Standort. Hier passiert nichts weiter.');
    }, 1000);
  });
  $('sos-abbrechen').addEventListener('click', () => sos('bereit', 'sos-druecken', 'Abgebrochen. Niemand wurde benachrichtigt.'));
  $('sos-stopp').addEventListener('click', () => sos('bereit', 'sos-druecken', 'Alarm beendet.'));
}

/* ---------- Küche: L.E.A. zum Ausprobieren ----------
   Zustände und Sätze wie im Board. Ist L.E.A. unsicher, fragt sie nach, statt etwas Falsches einzutragen. */
{
  const NAMEN = { gut: 'Alles gut', hoert: 'Hört zu', denkt: 'Denkt nach', erinnert: 'Erinnert', notfall: 'Notfall' };
  const ok = $('lea-ok');
  const starter = ['lea-sprechen', 'lea-muell', 'lea-notruf'].map($);
  let danach = null;
  // Zeigt eine Lage. Mit "knopf" wartet L.E.A. auf eine Antwort, sonst sind die drei Startknöpfe frei oder gesperrt.
  const lage = (kreis, text, { bild = 'gut', knopf = '', weiter = null, frei = false } = {}) => {
    document.querySelectorAll('[data-kreis]').forEach((k) => { k.dataset.kreis = kreis; });
    $('board').dataset.bild = bild;
    $('leazustand').textContent = NAMEN[kreis];
    $('leatext').textContent = text;
    starter.forEach((s) => { s.disabled = !frei; });
    ok.hidden = !knopf;
    ok.textContent = knopf;
    danach = weiter;
    if (knopf) ok.focus({ preventScroll: true });
  };
  ok.addEventListener('click', () => danach?.());
  const nach = (ms, tu) => setTimeout(tu, ms);

  $('lea-sprechen').addEventListener('click', () => {
    lage('hoert', 'Du sagst: „Wir brauchen Butter.“');
    nach(1800, () => lage('denkt', 'Verstanden hat sie: „Mutter“.'));
    nach(3600, () => lage('hoert', 'Ich habe „Mutter“ verstanden, meintest du „Butter“?', {
      knopf: 'Ja',
      weiter: () => lage('gut', '„Butter“ wurde zur Einkaufsliste hinzugefügt.', { bild: 'butter', frei: true }),
    }));
  });
  $('lea-muell').addEventListener('click', () => lage('erinnert', 'Abends um halb sieben, wenn es noch keiner bestätigt hat.', {
    bild: 'muell',
    knopf: 'Rausgestellt',
    weiter: () => {
      lage('gut', 'Erledigt. Danach ist Ruhe.', { bild: 'fertig' });
      nach(2500, () => lage('gut', 'Das Board zeigt wieder den Alltag.', { frei: true }));
    },
  }));
  $('lea-notruf').addEventListener('click', () => lage('notfall', 'Am Zimmertablet wurde zwei Sekunden lang der Notruf gehalten. Der Notfall geht allem anderen vor.', {
    knopf: 'Alles gut, beenden',
    weiter: () => lage('gut', 'Der Notruf ist beendet.', { frei: true }),
  }));
}

/* ---------- Zeichentisch: Planless von der Skizze zum fertigen Bildschirm ----------
   0 = Bleistift, 100 = Gerüst, 200 = gestaltet. Dazwischen wischt eine Naht über das Bild,
   wie mit dem Daumen am Handy: nach links geht es weiter. Losgelassen läuft sie ohne Halt zu Ende. */
{
  const wandel = $('wandel');
  const regler = $('reife');
  const schirm = $('schirm');
  const stufen = [...document.querySelectorAll('.stufen li')];
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let stand = 0; // mit Nachkommastellen, sonst ruckelt die Naht in ganzen Schritten
  let fahrt = 0;

  const setze = (v) => {
    stand = Math.min(200, Math.max(0, v));
    const ort = stand % 100;
    const liegt = ort === 0;
    const dran = Math.round(stand / 100);
    wandel.style.setProperty('--v', stand);
    wandel.style.setProperty('--n', stand === 200 ? 0 : 100 - ort);
    // Nahe am Rand blendet der Griff aus, so hüpft er beim Stufenwechsel nicht sichtbar auf die andere Seite.
    wandel.style.setProperty('--griff', liegt ? 1 : Math.min(1, Math.min(ort, 100 - ort) / 12));
    stufen.forEach((s, i) => s.classList.toggle('dran', i === dran));
    regler.value = stand;
    regler.setAttribute('aria-valuetext', stufen[dran].querySelector('button').textContent);
  };
  // tempo in Prozent je Millisekunde: Die Fahrt übernimmt den Schwung des Fingers und läuft weich aus.
  const fahre = (ziel, tempo = 0) => {
    cancelAnimationFrame(fahrt);
    if (ruhig.matches) { setze(ziel); return; }
    const von = stand;
    const dauer = Math.min(650, Math.max(220, tempo ? 3 * Math.abs(ziel - von) / tempo : 650));
    let start = null;
    const bild = (jetzt) => {
      start ??= jetzt;
      const p = Math.min(1, (jetzt - start) / dauer);
      setze(p === 1 ? ziel : von + (ziel - von) * (1 - (1 - p) ** 3));
      if (p < 1) fahrt = requestAnimationFrame(bild);
    };
    fahrt = requestAnimationFrame(bild);
  };
  // In Wischrichtung weiter bis zur nächsten Stufe, ohne Richtung zur näheren.
  const laufAus = (richtung, tempo) => {
    const ziel = richtung > 0 ? Math.ceil(stand / 100) : richtung < 0 ? Math.floor(stand / 100) : Math.round(stand / 100);
    if (ziel * 100 !== stand) fahre(ziel * 100, tempo);
  };
  regler.addEventListener('input', () => { cancelAnimationFrame(fahrt); setze(Number(regler.value)); });
  for (const knopf of document.querySelectorAll('[data-stufe]')) knopf.addEventListener('click', () => fahre(Number(knopf.dataset.stufe)));

  // Finger oder Maus: Die Naht folgt direkt, auch über eine Stufe hinaus.
  let griff = null;
  schirm.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(fahrt);
    griff = { x: e.clientX, zeit: e.timeStamp, tempo: 0 };
    schirm.setPointerCapture(e.pointerId);
  });
  schirm.addEventListener('pointermove', (e) => {
    if (!griff) return;
    const weg = (griff.x - e.clientX) / schirm.clientWidth * 100;
    const ms = Math.max(1, e.timeStamp - griff.zeit);
    if (weg) griff.tempo = griff.tempo * .4 + weg / ms * .6;
    griff.x = e.clientX;
    griff.zeit = e.timeStamp;
    setze(stand + weg);
  });
  for (const ende of ['pointerup', 'pointercancel']) {
    schirm.addEventListener(ende, () => {
      if (!griff) return;
      const { tempo } = griff;
      griff = null;
      laufAus(Math.abs(tempo) > .02 ? Math.sign(tempo) : 0, Math.abs(tempo));
    });
  }

  // Trackpad mit zwei Fingern: folgt ebenso direkt, je Wisch höchstens eine Stufe. Der Nachlauf zählt nicht als neuer Wisch.
  let zug = null;
  let ruhe = 0;
  schirm.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    clearTimeout(ruhe);
    ruhe = setTimeout(() => { const z = zug; zug = null; if (!z.fertig) laufAus(z.richtung, 0); }, 90);
    if (!zug) {
      cancelAnimationFrame(fahrt);
      const richtung = Math.sign(e.deltaX);
      zug = { richtung, ziel: (richtung > 0 ? Math.floor(stand / 100) + 1 : Math.ceil(stand / 100) - 1) * 100, fertig: false };
    }
    if (zug.fertig) return;
    setze(stand + e.deltaX / schirm.clientWidth * 100);
    if ((zug.ziel - stand) * zug.richtung <= 0) { setze(zug.ziel); zug.fertig = true; }
  }, { passive: false });
  setze(0);
}

/* ---------- Zimmer als eigene Ansicht ----------
   Die Adresse entscheidet: #kaily öffnet nur das Kinderzimmer, #start das Haus. So geht auch der Zurück-Knopf,
   und man kann ein einzelnes Zimmer verlinken. */
{
  const wurzel = document.documentElement;
  const titel = document.title;
  const raeume = [...document.querySelectorAll('.zimmerliste a')].map((a) => ({
    id: a.hash.slice(1),
    name: a.querySelector('span').textContent,
    abschnitt: document.querySelector(a.hash),
  }));
  raeume.forEach((r) => { r.abschnitt.classList.add('raum'); r.abschnitt.tabIndex = -1; });
  wurzel.classList.add('raeume');

  const zeige = () => {
    const id = location.hash.slice(1);
    const nr = raeume.findIndex((r) => r.id === id);
    raeume.forEach((r, i) => r.abschnitt.classList.toggle('offen', i === nr));
    $('flur').hidden = nr < 0;
    if (nr < 0) {
      delete wurzel.dataset.raum;
      document.title = titel;
      const ziel = id && document.getElementById(id);
      if (ziel && id !== 'start') ziel.scrollIntoView({ behavior: 'instant' });
      else scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    wurzel.dataset.raum = id;
    const vorher = raeume[(nr + raeume.length - 1) % raeume.length];
    const nachher = raeume[(nr + 1) % raeume.length];
    $('vorher').href = `#${vorher.id}`;
    $('vorher').textContent = vorher.name;
    $('nachher').href = `#${nachher.id}`;
    $('nachher').textContent = `${nachher.name} →`;
    document.title = `${raeume[nr].abschnitt.querySelector('h2').textContent}, Jürgen Mann`;
    scrollTo({ top: 0, behavior: 'instant' });
    raeume[nr].abschnitt.focus({ preventScroll: true });
  };
  // Steht die Adresse schon dort, meldet der Browser keinen Wechsel. Der Menüpunkt soll trotzdem hinführen.
  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (link && link.getAttribute('href') === location.hash) { e.preventDefault(); zeige(); }
  });
  addEventListener('hashchange', () => {
    // Überblenden nur mit Maus: Am Handy soll das Zimmer ohne Wartezeit da sein.
    const weich = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;
    if (!document.startViewTransition || !weich) { zeige(); return; }
    // Bei schnellen Klicks bricht das neue Überblenden das alte ab. Das ist gewollt und kein Fehler.
    const blende = document.startViewTransition(zeige);
    blende.ready.catch(() => {});
    blende.finished.catch(() => {});
  });
  if (location.hash) zeige();
}
