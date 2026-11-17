const assert = require('node:assert/strict'),
  http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'),
  shots = process.env.CF_SCREENSHOTS;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let p = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (p === root) p = path.join(root, 'index.html');
  if (!p.startsWith(root + path.sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    res.setHeader(
      'Content-Type',
      {
        '.js': 'text/javascript',
        '.json': 'application/json',
        '.css': 'text/css',
        '.html': 'text/html',
        '.svg': 'image/svg+xml',
        '.ogg': 'audio/ogg',
      }[path.extname(p)] || 'application/octet-stream',
    );
    res.end(fs.readFileSync(p));
  } catch {
    res.writeHead(404);
    res.end('missing');
  }
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const args = [
    '--no-sandbox',
    '--no-zygote',
    '--single-process',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ];
  const browser = await chromium.launch({
    headless: true,
    args,
    ...(process.env.CF_CHROMIUM ? { executablePath: process.env.CF_CHROMIUM } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
    errors = [],
    failed = [];
  let tests = 0;
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) failed.push(r.status() + ' ' + r.url());
  });
  const check = async (name, fn) => {
    await fn();
    tests++;
    console.log('PASS', name);
  };
  const val = (fn) => page.evaluate(fn);
  async function level(id, source) {
    await page.evaluate(([id, source]) => __game.loadLevel(id, null, source, false), [id, source]);
  }
  async function aim(id) {
    return page.evaluate(async (id) => {
      const T = await import('/js/libs/three.module.js'),
        g = __game,
        p = g.player;
      let o;
      g.loader.root.traverse((x) => {
        if (
          x.userData.itemId === id ||
          x.userData.dialogueId === id ||
          x.userData.event === id ||
          x.userData.goto === id
        )
          o = x;
      });
      if (!o) throw new Error('Missing target ' + id);
      const c = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
      if (o.userData.interactType === 'npc') {
        c.x = o.position.x;
        c.z = o.position.z;
        c.y =
          o.position.y +
          ({
            npc_keeper: 1.63,
            npc_maid: 1.58,
            npc_healer: 1.45,
            npc_stranger: 1.68,
            npc_villager: 1.64,
          }[o.userData.model] || 1.5);
      }
      for (const a of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.1, -2.1, 2.65, -2.65, Math.PI]) {
        const x = c.x + Math.sin(a) * 1.85,
          z = c.z + Math.cos(a) * 1.85;
        if (Math.abs(x) > p.bound || Math.abs(z) > p.bound) continue;
        if (
          p.collidersCache.some(
            (b) =>
              x > b.min.x - 0.35 &&
              x < b.max.x + 0.35 &&
              z > b.min.z - 0.35 &&
              z < b.max.z + 0.35 &&
              b.min.y < 1.7 &&
              b.max.y > 0.12,
          )
        )
          continue;
        p.setPosition(x, 1.7, z, 0);
        g.camera.lookAt(c);
        p.yaw = g.camera.rotation.y;
        p.pitch = g.camera.rotation.x;
        p.updateCamera();
        g.camera.updateMatrixWorld(true);
        const hit = g.interaction.castRay();
        if (hit === o) return hit.userData;
      }
      throw new Error('No clear walkable approach to ' + id);
    }, id);
  }
  async function lock() {
    await page.waitForTimeout(100);
    for (let i = 0; i < 7; i++) {
      if (await val(() => __game.player.locked)) return;
      assert.equal(await val(() => __game.pause.open), false, 'No unexpected pause');
      await page.mouse.click(720, 450);
      await page.waitForTimeout(280);
    }
    assert.equal(
      await val(() => __game.player.locked),
      true,
      'Pointer lock must return after a deliberate click',
    );
  }
  async function collect(id) {
    await lock();
    const ud = await aim(id);
    assert.equal(ud?.itemId, id, 'Item must be reachable by ray: ' + id);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(260);
    assert.equal(await val(() => __game.inspect.active), true);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(100);
  }
  async function talk(id, nodes) {
    await lock();
    const ud = await aim(id);
    assert.equal(ud?.dialogueId, id);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => __game.dialogue.data);
    for (const node of nodes)
      await page.evaluate((node) => {
        const d = __game.dialogue;
        const i = d.currentOptions.findIndex((o) => o.next === node);
        if (i < 0) throw new Error('Node inaccessible ' + node);
        d.choose(i);
      }, node);
  }
  async function closeDialogue() {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
  }
  async function photo(name) {
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: path.join(shots, name + '.png') });
    }
  }
  try {
    await page.goto(base + '/?debug');
    await page.waitForFunction(() => window.__gameReady, { timeout: 60000 });
    await photo('menu');
    await check('Menu settings return to the menu', async () => {
      await page.click('#menu-settings');
      await page.keyboard.press('Escape');
      assert.equal(await val(() => __game.settings.open), false);
      assert.equal(await page.locator('#main-menu').isVisible(), true);
    });
    await page.click('#menu-new');
    await page.waitForFunction(() => !__game.loading);
    await lock();
    await check('Pointer lock does not rotate the view on entry', async () => {
      assert.equal(await val(() => __game.player.pitch), 0);
    });
    await photo('alley');
    await check('Walking and walls use real collision resolution', async () => {
      await val(() => {
        const p = __game.player;
        p.setPosition(0, 1.7, 0, 0);
        p.keys.KeyW = true;
        for (let i = 0; i < 70; i++) p.update(0.05);
        p.keys = {};
      });
      const p = await val(() => __game.player.pos.toArray());
      assert.ok(p[2] > -9.6 && p[2] < -7.5);
    });
    await check('Inspection needs a second press and freezes withdrawal', async () => {
      await aim('alley_bottle_1');
      await page.keyboard.press('KeyE');
      const n = await val(() => __game.systems.toshnota);
      await page.waitForTimeout(400);
      assert.equal(await val(() => __game.inspect.active), true);
      assert.equal(await val(() => __game.systems.toshnota), n);
      await photo('inspect');
      await page.keyboard.press('KeyE');
      assert.equal(await val(() => __game.resources.flaskGlotki), 3);
    });
    await check('A full flask leaves the other bottle in the world', async () => {
      await collect('alley_bottle_2');
      assert.equal(await val(() => __game.inspect.active), true);
      assert.equal(await val(() => __game.state.hasItem('alley_bottle_2')), false);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      assert.equal(await val(() => __game.pause.open), false);
    });
    await check('Partial pickup keeps the remainder', async () => {
      await val(() => {
        __game.resources.flaskGlotki = 2;
      });
      await collect('alley_bottle_2');
      assert.equal(await val(() => __game.resources.flaskGlotki), 3);
      assert.equal(await val(() => __game.state.data.resourceLeft.alley_bottle_2), 2);
      assert.equal(await val(() => __game.state.hasItem('alley_bottle_2')), false);
    });
    await collect('alley_tobacco_1');
    await check('Pipe spends resources once and suppresses infection for 30 seconds', async () => {
      await lock();
      await val(() => {
        __game.systems.setInfection(70);
        __game.systems.pipeCooldown = 0;
      });
      const t = await val(() => __game.resources.tobaccoCount);
      await page.keyboard.down('KeyG');
      await page.waitForTimeout(300);
      await page.keyboard.up('KeyG');
      assert.equal(await val(() => __game.resources.tobaccoCount), t - 1);
      assert.ok((await val(() => __game.systems.calmRemaining)) > 29);
      assert.equal(await page.locator('#infection-edge').evaluate((e) => e.style.opacity), '0');
      await val(() => __game.systems.setInfection(0));
    });
    await check('Settings Escape returns to pause without closing both', async () => {
      await page.keyboard.press('Escape');
      assert.equal(await val(() => __game.pause.open), true);
      const n = await val(() => __game.systems.toshnota);
      await page.click('#pause-settings');
      await page.keyboard.press('Escape');
      assert.equal(await val(() => __game.pause.open), true);
      assert.equal(await val(() => __game.settings.open), false);
      await page.waitForTimeout(300);
      assert.equal(await val(() => __game.systems.toshnota), n);
      await page.keyboard.press('Escape');
    });
    await check('A sip at the crisis boundary takes effect before the crisis check', async () => {
      await val(() => {
        const s = __game.systems;
        s.toshnota = 99.99;
        s.flaskCooldown = 0;
        __game.resources.flaskGlotki = 3;
        s.useFlask();
        s.update(0.05);
      });
      assert.equal(await val(() => __game.systems.inCrisis), false);
      assert.ok((await val(() => __game.systems.toshnota)) < 100);
    });
    await check('Withdrawal crisis consumes the flask, wakes and allows recovery', async () => {
      await val(() => {
        const s = __game.systems;
        s.flaskReduceAmount = 0;
        s.flaskAnimating = false;
        s.flaskCooldown = 0;
        __game.resources.flaskGlotki = 2;
        s.toshnota = 100;
        s.update(0.05);
      });
      assert.equal(await val(() => __game.systems.inCrisis), true);
      assert.equal(await val(() => __game.resources.flaskGlotki), 0);
      await val(() => {
        const s = __game.systems;
        s.updateCrisis(2.1);
        s.updateCrisis(3.1);
        s.updateCrisis(0.9);
      });
      assert.equal(await val(() => __game.systems.inCrisis), false);
      assert.equal(await val(() => __game.systems.hangover), true);
      await lock();
    });
    await check('Load restores resources and effects before the first autosave', async () => {
      await val(() => {
        __game.player.setPosition(0, 1.7, 0, 0);
        __game.systems.toshnota = 47;
        __game.systems.hangover = true;
        __game.resources.flaskGlotki = 1;
        __game.autoSave();
      });
      await page.reload();
      await page.waitForFunction(() => window.__gameReady);
      await page.click('#menu-continue');
      await page.waitForFunction(() => !__game.loading);
      assert.ok(Math.abs((await val(() => __game.systems.toshnota)) - 47) < 0.5);
      assert.equal(await val(() => __game.systems.hangover), true);
      assert.equal(await val(() => __game.resources.flaskGlotki), 1);
      const s = await val(() => JSON.parse(localStorage.getItem('black_flask_save_v1')));
      assert.equal(s.toshnota, 47);
      assert.equal(s.playerPos.z, 0);
    });
    await check('Doors enforce story conditions', async () => {
      await level('village', 'tavern');
      await lock();
      const target = await aim('mill');
      assert.equal(target?.goto, 'mill');
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(100);
      assert.equal(await val(() => __game.state.getLevel()), 'village');
    });
    await level('tavern');
    await photo('tavern');
    await check('Job is awarded through the keeper dialogue', async () => {
      await talk('tavern_keeper', ['work', 'accept']);
      assert.equal(await val(() => __game.state.flag('job_accepted')), true);
      await closeDialogue();
    });
    await collect('note_01');
    await level('village', 'tavern');
    await photo('village');
    await collect('well_key');
    await collect('note_03');
    await level('mill', 'village');
    await photo('mill');
    await collect('note_02');
    await check('Chest uses the key, infection begins, and escape reaches act 3', async () => {
      await lock();
      assert.equal((await aim('open_box'))?.event, 'open_box');
      await page.keyboard.press('KeyE');
      assert.equal(await val(() => __game.state.flag('box_opened')), true);
      await page.evaluate(() => __game.goto('village'));
      assert.equal(await val(() => __game.state.getLevel()), 'tavern');
      assert.equal(await val(() => __game.state.getAct()), 3);
    });
    await level('village');
    await talk('village_healer', ['truth']);
    await closeDialogue();
    await level('house');
    await photo('house');
    await collect('note_04');
    await collect('note_05');
    await collect('lighter');
    await collect('house_fuel');
    await check('Reading the father letter unlocks the swamp', async () => {
      await page.keyboard.press('Tab');
      assert.equal(await val(() => __game.inventory.open), true);
      await val(() =>
        __game.inventory.openReader(__game.inventory.items.find((x) => x.id === 'note_04')),
      );
      await photo('letter');
      assert.equal(await val(() => __game.state.flag('father_truth')), true);
      await page.keyboard.press('Escape');
      assert.equal(await val(() => __game.inventory.open), true);
      assert.equal(await val(() => __game.inventory.readerOpen), false);
      await page.keyboard.press('Escape');
    });
    for (const [id, source] of [
      ['swamp', 'village'],
      ['monastery', 'swamp'],
      ['catacombs', 'monastery'],
      ['heart', 'catacombs'],
    ]) {
      await level(id, source);
      await photo(id);
      await check(id + ' spawn is clear of all colliders', async () => {
        const overlaps = await val(() => {
          const p = __game.player;
          return p.collidersCache
            .filter(
              (b) =>
                p.pos.x > b.min.x - 0.34 &&
                p.pos.x < b.max.x + 0.34 &&
                p.pos.z > b.min.z - 0.34 &&
                p.pos.z < b.max.z + 0.34 &&
                b.min.y < 1.7 &&
                b.max.y > 0.12,
            )
            .map((b) => ({ min: b.min.toArray(), max: b.max.toArray() }));
        });
        assert.deepEqual(overlaps, []);
      });
      if (id === 'swamp') {
        await collect('note_06');
        await talk('swamp_stranger', ['truth']);
        await closeDialogue();
      }
      if (id === 'monastery') {
        await collect('note_07');
        await talk('monastery_monk', ['truth']);
        await closeDialogue();
      }
      if (id === 'catacombs') {
        await collect('note_08');
        await talk('catacombs_stranger', ['last']);
        await closeDialogue();
      }
    }
    await check('Eight notes and all key dialogues unlock destruction', async () => {
      assert.equal(await val(() => __game.story.noteCount()), 8);
      assert.equal(await val(() => __game.story.canDestroy()), true);
      await lock();
      assert.equal((await aim('heart'))?.event, 'heart');
      await page.keyboard.press('KeyE');
      assert.equal(await page.locator('#ending-buttons button').first().isEnabled(), true);
      await page.keyboard.press('Escape');
    });
    await check('Acceptance remains available when evidence is missing', async () => {
      await val(() => {
        __game.state.data.pickedItems.note_08 = false;
        __game.showHeart();
      });
      assert.equal(await page.locator('#ending-buttons button').first().isDisabled(), true);
      assert.equal(await page.locator('#ending-buttons button').nth(1).isEnabled(), true);
      await page.keyboard.press('Escape');
      await val(() => (__game.state.data.pickedItems.note_08 = true));
    });
    await check(
      'The destruction epilogue heals the player and keeps a pre-choice save',
      async () => {
        await val(() => __game.showHeart());
        await page.locator('#ending-buttons button').first().click();
        await page.waitForFunction(
          () => document.getElementById('ending-kicker').textContent === 'КОНЕЦ · ПАМЯТЬ',
        );
        assert.equal(await val(() => __game.systems.infection), 0);
        assert.equal(await val(() => document.pointerLockElement), null);
        assert.equal(
          await val(() => JSON.parse(localStorage.getItem('black_flask_save_v1')).levelId),
          'heart',
        );
        await photo('ending_destroy');
      },
    );
    await check('Acceptance epilogue works after continuing the same save', async () => {
      await page.locator('#ending-buttons button').click();
      await page.click('#menu-continue');
      await page.waitForFunction(() => !__game.loading);
      await val(() => __game.showHeart());
      await page.locator('#ending-buttons button').nth(1).click();
      await page.waitForFunction(
        () => document.getElementById('ending-kicker').textContent === 'КОНЕЦ · СОГЛАСИЕ',
      );
      await photo('ending_accept');
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(failed, []);
    console.log(`PASS ${tests} browser scenarios; no JavaScript or HTTP errors`);
    if (process.env.CF_REPORT)
      fs.writeFileSync(
        process.env.CF_REPORT,
        JSON.stringify(
          { passed: true, scenarios: tests, errors, failed, chromium: await browser.version() },
          null,
          2,
        ),
      );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exitCode = 1;
});
