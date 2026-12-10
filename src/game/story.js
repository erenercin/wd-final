// Bölüm akışı. B1: giriş -> alt yol -> hazırlık (Bekçi). B2: orta yol + üst iç yol + kahve. B3: DK (yakında).
import { spawnZombie } from '../entities/zombie.js';
import { spawnPickup } from '../entities/pickups.js';
import { PLAZA_HAZ, BARRIERS, JUNCTION } from '../world/layout.js';

const CHECKPOINT = 'isik-checkpoint';

export function createStory(ctx) {
  const { scene, player, ui, barriers, interact, endGame } = ctx;
  const S = { chapter: 1, triggers: [], marks: [], bekci: null };

  const once = (check, run) => S.triggers.push({ check, run, done: false });
  const mark = (id, x, z, color = '#ffd45a') => { S.marks = S.marks.filter((m) => m.id !== id); S.marks.push({ id, x, z, color }); };
  const unmark = (id) => (S.marks = S.marks.filter((m) => m.id !== id));
  const near = (x, z, r) => Math.hypot(player.pos.x - x, player.pos.z - z) < r;

  // ---------- eşyalar ----------
  const can = (x, z) => spawnPickup(scene, 'can', x, z, () => {
    player.hp = Math.min(player.maxHp, player.hp + 35); ui.setHp(player.hp, player.maxHp); ui.toast('+35 Can');
  });
  const fis = (x, z) => spawnPickup(scene, 'fis', x, z, () => {
    player.fis++; ui.setFis(player.fis);
    player.hp = Math.min(player.maxHp, player.hp + 8); ui.setHp(player.hp, player.maxHp);
    ui.toast(['Yemekhane fişi! (+8 can)', 'Bir fiş daha. Mercimek çorbası garanti.', 'Fiş! Zengin oluyoruz kanka.'][player.fis % 3]);
  });

  // ---------- B1 ----------
  function setupChapter1() {
    S.chapter = 1;
    // balta: güvenlik kulübesinin önünde, E ile alınır
    const axe = spawnPickup(scene, 'balta', -116.8, 2.4, null, { auto: false, y: 0.5 });
    mark('balta', axe.x, axe.z);
    interact.add({
      x: axe.x, z: axe.z, r: 2.2, label: 'Yangın baltasını al',
      enabled: () => !player.hasAxe,
      use: () => {
        axe.onTake = null; ctx.takePickup(axe);
        player.giveAxe(); ui.setWeapon('Yangın baltası'); unmark('balta');
        ui.dialog([
          'Sen|Kulübede kimse yok... ama yangın baltası duvardan sökülmüş, yerde duruyor.',
          'Sen|Normalde bunu almam. Ama bu sessizlik hiç normal değil.',
          'Sen|Hazırlık binasına bir bakayım. Alt yoldan inersem 5 dakika.',
        ], () => { ui.objective('Alt yoldan hazırlık binasına git'); mark('haz', PLAZA_HAZ.x, PLAZA_HAZ.z); });
      },
    });

    // zombiler: alt yol + küçük binalar arası
    const b1 = [[-101, 20], [-97, 34], [-88, 56], [-78, 66], [-58, 71], [-38, 68], [-18, 74], [2, 70], [22, 68], [42, 73],
      [62, 70], [-62, 46], [-32, 44], [0, 47], [30, 45], [50, 38], [100, 68], [-34, 41], [-6, 51], [24, 50]];
    for (const [x, z] of b1) spawnZombie(scene, x, z, { sight: 16 });

    can(-104.5, 30); can(-22, 50.5); can(52, 58);
    fis(-70, 50.5); fis(10, 51.5); fis(112, 64); fis(-104, 8);

    // bariyerler (kavşak)
    const oB = barriers.orta;
    interact.add({
      x: oB.x, z: oB.z, r: 4, label: 'Orta yol bariyeri',
      enabled: () => !oB.open,
      use: () => {
        if (!player.items.has('kumanda')) {
          ui.dialog(['Sen|Kilitli. Elektrikli bariyer bu, kumandasız açılmaz.', 'Sen|Kumanda güvenlikteydi herhalde... güvenlik nerede peki?']);
          return;
        }
        oB.openNow(); player.items.delete('kumanda'); ui.setKey(null); unmark('bariyer');
        ui.toast('Bariyer açıldı!');
        startChapter2();
      },
    });
    const uB = barriers.ust;
    interact.add({
      x: uB.x, z: uB.z, r: 4, label: 'Üst yol bariyeri', enabled: () => !uB.open,
      use: () => ui.dialog(['Sen|Bu da kilitli. Üst yol DK binasına çıkıyor.', 'Sen|Oraya sonra bakarım. Önce aşağıyı halledeyim.']),
    });

    ui.objective('Güvenlik kulübesine bak');
    ui.dialog([
      'Sen|Sabah 9 dersi, servis yine geç kaldı. Klasik.',
      'Sen|...Bir dakika. Kapıda güvenlik yok, bariyer kırılmış.',
      'Sen|Kampüs bu kadar sessiz olmaz. Kantinden bile ses gelmiyor.',
      'Sen|Kulübeye bir bakayım.',
    ]);

    // Bekçi: hazırlık meydanına girince
    once(() => player.hasAxe && near(PLAZA_HAZ.x, PLAZA_HAZ.z, 20), () => {
      unmark('haz');
      const bk = spawnZombie(scene, 80, 61, {
        boss: true, name: 'Bekçi', hp: 14, dmg: 18, speed: 3.1, sight: 60, scale: 1.35,
        shirt: 0x1f2d4a, pants: 0x1a2235, skin: 0x93a47e, hat: true,
        onDeath: (z) => {
          ui.boss(null);
          ui.toast('Bekçi düştü!');
          const sg = spawnPickup(scene, 'pompali', z.pos.x + 1.5, z.pos.z, () => {
            player.giveShotgun(); ui.setWeapon('Pompalı  [1] balta  [2] pompalı');
            ctx.spawnDog(PLAZA_HAZ.x + 12, PLAZA_HAZ.z - 2);
            ui.dialog([
              'Sen|Bekçinin pompalısı! Kimlik kartı soracağına bununla kendini korusaydın abi.',
              'Köpek|HAV! HAV HAV!',
              'Sen|Sen... kampüsün köpeği! Hazırlığın önünde saklanıyormuşsun.',
              'Sen|Tamam oğlum, beraber takılırız. Zombileri sen kokla, ben vururum.',
            ]);
          });
          const k = spawnPickup(scene, 'kumanda', z.pos.x, z.pos.z, () => {
            player.items.add('kumanda'); ui.setKey('Bariyer kumandası'); unmark('kumanda');
            ui.dialog([
              'Sen|Bekçinin belinden bariyer kumandası düştü.',
              'Sen|Kusura bakma abi. Kimlik kartımı sormana gerek yoktu ama...',
              'Sen|Bununla kavşaktaki orta yol bariyerini açabilirim.',
            ], () => { ui.objective('Kavşağa dön, orta yol bariyerini aç'); mark('bariyer', oB.x, oB.z); });
          });
          mark('kumanda', k.x, k.z);
        },
      });
      S.bekci = bk;
      ui.dialog([
        'Bekçi|KİMLİK... KAAARTIII...',
        'Sen|Abi kartım var, bak, cüzdanda... tamam, anladım. Sen de onlardan birisin.',
        'Bekçi|GRRRAAAH!',
      ]);
    });
  }

  // ---------- B2: orta yol + Bina 3 içi (hoca) ----------
  const big = (x, z, extra = {}) => spawnZombie(scene, x, z, {
    bulk: 1.6, scale: 1.45, bald: true, skin: 0x8e8e88, shirt: 0x8e8e88, pants: 0x7a5a32,
    hp: 9, dmg: 16, speed: 2.3, sight: 22, ...extra,
  });
  function startChapter2() {
    S.chapter = 2;
    sessionStorage.setItem(CHECKPOINT, '2');
    const b2 = [[-70, 20], [-50, 18], [-30, 21], [-10, 19], [10, 20], [30, 18], [50, 21], [70, 19], [88, 10], [106, -2],
      [112, -24], [-60, -13], [-40, -14], [0, -14], [40, -15], [75, -22], [92, -34], [86, -14], [-25, 0], [27, 1],
      [104, -30], [-10, -13]];
    for (const [x, z] of b2) spawnZombie(scene, x, z, { sight: 18, speed: 2.7 + Math.random() * 0.8 });
    big(0, 14);
    can(-25, 3); can(27, -3); can(94, -12); can(60, -16);
    fis(-45, 21); fis(15, 17); fis(90, -13); fis(-80, -6);

    ui.dialog([
      'Sen|Açıldı! Orta yol fakülte binalarına gidiyor.',
      'Sen|Bina 3\'te ışık yanıyor... İçeride biri var!',
    ], () => { ui.objective('Orta yoldan Bina 3\'e git'); mark('bina3', 54, 10); });

    const I = ctx.interior;
    interact.add({ x: 54, z: 8.6, r: 3.2, label: 'Bina 3\'e gir', enabled: () => !S.inside, use: enterB3 });
    interact.add({ x: I.exitDoor.x, z: I.exitDoor.z, r: 2.4, label: 'Dışarı çık', enabled: () => S.inside, use: () => {
      S.inside = false; ctx.teleport(54, 12, 0);
    } });

    const dB = barriers.ustDogu;
    interact.add({
      x: dB.x, z: dB.z + 3, r: 4, label: 'Doğu bariyeri', enabled: () => !dB.open,
      use: () => {
        if (!player.items.has('kart')) { ui.dialog(['Sen|Kilitli. Kart okuyuculu bariyer bu.', 'Sen|DK\'ya giriş kartı lazım.']); return; }
        dB.openNow(); player.items.delete('kart'); ui.setKey(null); unmark('dogu'); ui.toast('Bariyer açıldı!');
        startChapter3();
      },
    });

    once(() => S.chapter === 2 && near(94, -16, 12), () => {
      ui.dialog(['Sen|Kahve... masalar devrilmiş, çaylar soğumuş.', 'Sen|Doğudaki bariyer üst yola, oradan da DK\'ya çıkıyor.']);
    });
  }

  function enterB3() {
    S.inside = true; unmark('bina3');
    const I = ctx.interior;
    ctx.teleport(I.entry.x, I.entry.z, Math.PI);
    if (S.hocaFound) return;
    S.hocaFound = true;
    const hc = ctx.spawnHoca(I.entry.x + 4, I.entry.z - 10);
    for (const [dx, dz] of [[-6, -9], [-2, -10], [6, -6], [-8, -4]]) spawnZombie(scene, I.entry.x + dx, I.entry.z + dz, { sight: 30 });
    ui.dialog([
      'Hoca|Evladım! Sınıfa böyle dalınmaz ama... tam zamanında geldin!',
      'Sen|Hocam?! Elinizde balta mı var?',
      'Hoca|Yangın dolabından aldım. Otuz yıllık hocayım, zombi mi korkutacak beni. Vur şunlara!',
    ]);
    once(() => S.inside && !zombiesInside(), () => {
      hc.following = true;
      player.items.add('kart'); ui.setKey('DK kartı');
      ui.dialog([
        'Hoca|Pff... Bu dönem herkese AA veriyorum, yeter ki hayatta kalın.',
        'Sen|Hocam bu iş nereden çıktı?',
        'Hoca|Her şey DK\'da başladı. Rektör bey dün gece bir "deney" toplantısı yaptı...',
        'Hoca|Al, bu benim DK kartım. Doğudaki bariyeri açar. Ben de seninle geliyorum.',
        'Köpek|HAV!',
        'Hoca|Köpek de geliyor tabii. En çalışkan öğrencim o.',
      ], () => { ui.objective('Dışarı çık, doğudaki bariyeri kartla aç'); mark('dogu', BARRIERS.ustDogu.a[0] + 5.5, -47); });
    });
  }
  const zombiesInside = () => ctx.zombies().some((z) => z.alive && z.pos.z > 250);

  // ---------- B3: üst yol + DK önü + M4 ----------
  function startChapter3() {
    S.chapter = 3;
    for (const [x, z] of [[0, -41], [20, -44], [40, -48], [60, -51], [80, -55], [100, -58], [10, -55], [30, -55],
      [60, -80], [80, -75], [95, -85], [70, -88], [-30, -40], [-50, -34]]) spawnZombie(scene, x, z, { sight: 22, speed: 3 + Math.random() * 0.6 });
    big(30, -52); big(85, -80);
    can(70, -56); can(0, -50); fis(50, -70);
    const m4 = spawnPickup(scene, 'm4', 26, -58, () => {
      player.giveM4(); ui.setWeapon('[1] balta  [2] pompalı  [3] M4'); unmark('m4');
      ui.dialog([
        'Sen|M4?! Kampüste bunun ne işi var?',
        'Hoca|Güvenlik amirinin "acil durum" dolabı. Rektörün emriyle konmuş... demek biliyordu.',
        'Sen|Basılı tut, tarar. Tamam, hazırım.',
      ], () => { ui.objective('DK binasının kapısına git'); mark('dk', 12, -60); });
    });
    mark('m4', m4.x, m4.z);
    ui.dialog([
      'Hoca|Üst yol. Buradan DK\'ya çıkılır.',
      'Sen|Otoparkın orası kaynıyor... Şu iri olanlara dikkat.',
    ], () => ui.objective('Üst yoldan DK otoparkına çık, silah bul'));
    interact.add({
      x: 12, z: -61.5, r: 3.5, label: 'DK binasına gir', enabled: () => S.chapter === 3,
      use: () => {
        if (!player.hasM4) { ui.dialog(['Hoca|Böyle girmeyelim evladım. Otoparkta bir şey parlıyordu, ona bak.']); return; }
        ui.dialog([
          'Hoca|İşte DK. Rektör yukarıda, son katta.',
          'Sen|Hazırım hocam.',
          'Hoca|Ben de. Bu sefer derse geç kalan o.',
        ], () => { sessionStorage.removeItem(CHECKPOINT); endGame('BÖLÜM 3 BİTTİ', 'Final: Rektör. Çok yakında...'); });
      },
    });
  }
  // checkpoint'ten devam (B2'de ölürsen)
  function setupFromCheckpoint() {
    setupChapter1Lite();
    barriers.orta.openNow();
    player.giveAxe(); player.giveShotgun(); ui.setWeapon('[1] balta  [2] pompalı');
    player.pos.set(JUNCTION.x + 2, 0, JUNCTION.z);
    ctx.spawnDog(JUNCTION.x, JUNCTION.z + 2);
    startChapter2();
  }
  function setupChapter1Lite() {
    const uB = barriers.ust;
    interact.add({
      x: uB.x, z: uB.z, r: 4, label: 'Üst yol bariyeri', enabled: () => !uB.open,
      use: () => ui.dialog(['Sen|Kilitli. Doğudan dolaşmam lazım.']),
    });
    for (const [x, z] of [[-97, 34], [-60, 70], [20, 68]]) spawnZombie(scene, x, z, { sight: 16 });
  }

  S.start = () => {
    if (sessionStorage.getItem(CHECKPOINT) === '2') setupFromCheckpoint();
    else setupChapter1();
  };

  S.update = () => {
    if (ui.dialogOpen) return;
    for (const t of S.triggers) if (!t.done && t.check()) { t.done = true; t.run(); break; }
    if (S.bekci && S.bekci.alive) ui.boss('BEKÇİ', S.bekci.hp / S.bekci.maxHp);
  };

  return S;
}
