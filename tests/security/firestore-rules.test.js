/* Firestore xavfsizlik qoidalari testlari (firestore.rules).
   Firebase Emulator talab qiladi:  npm run test:rules
   Emulator ishlamayotgan bo'lsa (FIRESTORE_EMULATOR_HOST yo'q) — test o'tkazib yuboriladi.
   Ref: docs/PLAN.md P02 "Qanday tekshiriladi"; docs/RISKS.md R-S1…R-S4. */
'use strict';
const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const EMU = process.env.FIRESTORE_EMULATOR_HOST;
const skip = EMU ? false : 'FIRESTORE_EMULATOR_HOST yo\'q — `npm run test:rules` bilan ishga tushiring';

const ORG_A = 'uidAdminA';      // tashkilot A admini (= tashkilot ID)
const ORG_B = 'uidAdminB';      // tashkilot B admini
const EMP_A = 'uidEmpA';        // tashkilot A xodimi
const EMP_A_OFF = 'uidEmpAOff'; // tashkilot A, faolsizlantirilgan xodim
const SUPER = 'uidSuper';

const ORG_DOC = (over = {}) => ({
  inn: '123456789', phone: '+998901234567', firstName: 'Ali', lastName: 'Valiyev',
  login: 'a.valiyev', employeeCount: 3, plan: 'basic', active: false,
  paymentStatus: 'pending', registeredAt: '2026-11-13', ...over,
});

describe('firestore.rules', { skip }, () => {
  let rut, env;
  // P20 (SEC-02): mijoz ro'yxatdan o'tishda yuboradigan hujjat — ORG_DOC + rozilik (versiya va SERVER vaqti)
  const serverTime = () => { const fb = require('firebase/compat/app'); require('firebase/compat/firestore'); return (fb.default || fb).firestore.FieldValue.serverTimestamp(); };
  const ORG_NEW = (over = {}) => ({ ...ORG_DOC(), consentVersion: '2026-11-21', consentAt: serverTime(), ...over });

  before(async () => {
    rut = require('@firebase/rules-unit-testing');
    // Kutilgan PERMISSION_DENIED xabarlari test chiqishini to'ldirmasin
    try { require('firebase/firestore').setLogLevel('silent'); } catch { /* ixtiyoriy */ }
    const [host, port] = EMU.split(':');
    env = await rut.initializeTestEnvironment({
      projectId: 'demo-noaniqlik',
      firestore: {
        rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firestore.rules'), 'utf8'),
        host, port: Number(port),
      },
    });
  });

  after(async () => { if (env) await env.cleanup(); });

  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc(`organizations/${ORG_A}`).set(ORG_DOC({ active: true, paymentStatus: 'paid', planExpiry: '2026-12-13' }));
      await db.doc(`organizations/${ORG_B}`).set(ORG_DOC({ login: 'b.org', inn: '987654321' }));
      await db.doc(`employees/${EMP_A}`).set({ orgId: ORG_A, name: 'Emp A', role: 'r', phone: '', login: 'e.a', createdAt: '2026-11-13', active: true });
      await db.doc(`employees/${EMP_A_OFF}`).set({ orgId: ORG_A, name: 'Emp Off', role: 'r', phone: '', login: 'e.off', createdAt: '2026-11-13', active: false });
    });
  });

  const anon  = () => env.unauthenticatedContext().firestore();
  const as    = (uid, claims) => env.authenticatedContext(uid, claims).firestore();
  const superDb = () => as(SUPER, { superadmin: true });

  /* ── Anonim ─────────────────────────────────────────── */
  test('anonim: tashkilot hujjatini o\'qish rad etiladi', async () => {
    await rut.assertFails(anon().doc(`organizations/${ORG_A}`).get());
  });
  test('anonim: tashkilotlar ro\'yxatini o\'qish rad etiladi', async () => {
    await rut.assertFails(anon().collection('organizations').get());
  });
  test('anonim: xodimlar ro\'yxatini o\'qish rad etiladi', async () => {
    await rut.assertFails(anon().collection('employees').get());
  });
  test('anonim: login bo\'yicha qidirish rad etiladi', async () => {
    await rut.assertFails(anon().collection('organizations').where('login', '==', 'a.valiyev').get());
  });
  test('anonim: yozish rad etiladi', async () => {
    await rut.assertFails(anon().doc('organizations/x').set(ORG_DOC()));
  });
  test('noma\'lum kolleksiya: rad etiladi (default deny)', async () => {
    await rut.assertFails(as(ORG_A).doc('anything/else').get());
    await rut.assertFails(as(ORG_A).doc('anything/else').set({ a: 1 }));
  });

  /* ── Tashkilotlar orasida ajratish ──────────────────── */
  test('admin o\'z tashkilotini o\'qiydi', async () => {
    await rut.assertSucceeds(as(ORG_A).doc(`organizations/${ORG_A}`).get());
  });
  test('boshqa tashkilotni o\'qish rad etiladi (admin)', async () => {
    await rut.assertFails(as(ORG_A).doc(`organizations/${ORG_B}`).get());
  });
  test('boshqa tashkilotni o\'qish rad etiladi (xodim)', async () => {
    await rut.assertFails(as(EMP_A).doc(`organizations/${ORG_B}`).get());
  });
  test('faol xodim o\'z tashkilotini o\'qiydi; faolsizlantirilgan xodim o\'qiy olmaydi', async () => {
    await rut.assertSucceeds(as(EMP_A).doc(`organizations/${ORG_A}`).get());
    await rut.assertFails(as(EMP_A_OFF).doc(`organizations/${ORG_A}`).get());
  });
  test('oddiy foydalanuvchi barcha tashkilotlar ro\'yxatini ololmaydi', async () => {
    await rut.assertFails(as(ORG_A).collection('organizations').get());
  });
  test('admin faqat o\'z xodimlarini ro\'yxatlaydi', async () => {
    await rut.assertSucceeds(as(ORG_A).collection('employees').where('orgId', '==', ORG_A).get());
    await rut.assertFails(as(ORG_B).collection('employees').where('orgId', '==', ORG_A).get());
    await rut.assertFails(as(ORG_A).collection('employees').get());
  });
  test('xodim o\'z hujjatini o\'qiydi, hamkasbinikini o\'qiy olmaydi', async () => {
    await rut.assertSucceeds(as(EMP_A).doc(`employees/${EMP_A}`).get());
    await rut.assertFails(as(EMP_A).doc(`employees/${EMP_A_OFF}`).get());
  });

  /* ── O'zini aktivlashtirish ─────────────────────────── */
  test('admin o\'zini aktivlashtira olmaydi (active)', async () => {
    await rut.assertFails(as(ORG_B).doc(`organizations/${ORG_B}`).update({ active: true }));
  });
  test('admin paymentStatus / plan / planExpiry ni o\'zgartira olmaydi', async () => {
    const db = as(ORG_B);
    await rut.assertFails(db.doc(`organizations/${ORG_B}`).update({ paymentStatus: 'paid' }));
    await rut.assertFails(db.doc(`organizations/${ORG_B}`).update({ plan: 'pro' }));
    await rut.assertFails(db.doc(`organizations/${ORG_B}`).update({ planExpiry: '2099-01-01' }));
  });
  test('admin faqat tarif so\'rovini yubora oladi (requestedPlan)', async () => {
    await rut.assertSucceeds(as(ORG_B).doc(`organizations/${ORG_B}`).update({ requestedPlan: 'pro' }));
    await rut.assertFails(as(ORG_B).doc(`organizations/${ORG_B}`).update({ requestedPlan: 'free-forever' }));
  });
  test('ro\'yxatdan o\'tishda active:true bilan yaratish rad etiladi', async () => {
    await rut.assertFails(as('uidNew').doc('organizations/uidNew').set(ORG_NEW({ active: true })));
    await rut.assertFails(as('uidNew').doc('organizations/uidNew').set(ORG_NEW({ paymentStatus: 'paid' })));
    await rut.assertFails(as('uidNew').doc('organizations/uidNew').set(ORG_NEW({ planExpiry: '2099-01-01' })));
    await rut.assertFails(as('uidNew').doc('organizations/uidNew').set(ORG_NEW({ plan: 'pro' })));
  });
  test('ro\'yxatdan o\'tish: faqat o\'z UID\'i bilan, nofaol holatda', async () => {
    await rut.assertSucceeds(as('uidNew').doc('organizations/uidNew').set(ORG_NEW()));
    await rut.assertFails(as('uidNew').doc('organizations/someoneElse').set(ORG_NEW()));
  });
  /* ── P20 (SEC-02): rozilik — faqat consentVersion va consentAt (server vaqti); boshqa yangi maydon yo'q ── */
  test('rozilik: consentVersion + consentAt (server vaqti) bilan ro\'yxatdan o\'tiladi; ularsiz — rad etiladi', async () => {
    await rut.assertSucceeds(as('uidC1').doc('organizations/uidC1').set(ORG_NEW()));
    await rut.assertFails(as('uidC2').doc('organizations/uidC2').set(ORG_DOC()));                                  // rozilik yo'q
    const { consentAt, ...noAt } = ORG_NEW();
    await rut.assertFails(as('uidC3').doc('organizations/uidC3').set(noAt));                                       // vaqt yo'q
    const { consentVersion, ...noVersion } = ORG_NEW();
    await rut.assertFails(as('uidC4').doc('organizations/uidC4').set(noVersion));                                  // versiya yo'q
  });
  test('rozilik: vaqt faqat server vaqti (mijoz sanasi / satri rad etiladi); versiya — YYYY-MM-DD satri', async () => {
    await rut.assertFails(as('uidC5').doc('organizations/uidC5').set(ORG_NEW({ consentAt: new Date('2020-01-01T00:00:00Z') })));
    await rut.assertFails(as('uidC5').doc('organizations/uidC5').set(ORG_NEW({ consentAt: '2026-11-21T10:00:00Z' })));
    await rut.assertFails(as('uidC5').doc('organizations/uidC5').set(ORG_NEW({ consentVersion: 'yes' })));
    await rut.assertFails(as('uidC5').doc('organizations/uidC5').set(ORG_NEW({ consentVersion: 20261121 })));
    await rut.assertFails(as('uidC5').doc('organizations/uidC5').set(ORG_NEW({ consentVersion: true })));
  });
  test('rozilik bilan birga boshqa yangi maydon (IP, qurilma, email) yozib bo\'lmaydi', async () => {
    for (const extra of [{ consentIp: '10.0.0.1' }, { userAgent: 'x' }, { email: 'a@b.c' }, { consent: true }]) {
      await rut.assertFails(as('uidC6').doc('organizations/uidC6').set(ORG_NEW(extra)));
    }
  });
  test('rozilik maydonlarini tashkilot admini keyin o\'zgartira olmaydi; o\'zi o\'qiy oladi', async () => {
    await rut.assertSucceeds(as('uidC7').doc('organizations/uidC7').set(ORG_NEW()));
    await rut.assertFails(as('uidC7').doc('organizations/uidC7').update({ consentVersion: '2030-01-01' }));
    await rut.assertFails(as('uidC7').doc('organizations/uidC7').update({ consentAt: serverTime() }));
    await rut.assertSucceeds(as('uidC7').doc('organizations/uidC7').get());
    await rut.assertFails(as(ORG_A).doc('organizations/uidC7').get());                                             // boshqa tashkilot ko'rmaydi
  });
  test('parol / xesh maydonlari yozilmaydi', async () => {
    await rut.assertFails(as('uidNew').doc('organizations/uidNew').set(ORG_NEW({ passwordHash: 'x' })));
    await rut.assertFails(as(ORG_A).doc('employees/uidX').set({ orgId: ORG_A, name: 'X', login: 'x.x', active: true, rawPwd: 'secret' }));
    await rut.assertFails(superDb().doc(`organizations/${ORG_A}`).update({ rawPwd: 'x' }));
  });
  test('admin o\'z tashkilotini o\'chira olmaydi', async () => {
    await rut.assertFails(as(ORG_A).doc(`organizations/${ORG_A}`).delete());
  });

  /* ── Xodimlarni boshqarish ──────────────────────────── */
  test('faol tashkilot admini xodim qo\'shadi', async () => {
    await rut.assertSucceeds(as(ORG_A).doc('employees/uidNewEmp').set({
      orgId: ORG_A, name: 'New Emp', role: 'm', phone: '', login: 'n.emp', createdAt: '2026-11-13', active: true }));
  });
  test('nofaol tashkilot admini xodim qo\'sha olmaydi', async () => {
    await rut.assertFails(as(ORG_B).doc('employees/uidNewEmp').set({
      orgId: ORG_B, name: 'New Emp', login: 'n.emp', active: true }));
  });
  test('boshqa tashkilotga xodim qo\'shish / uning xodimini o\'zgartirish rad etiladi', async () => {
    await rut.assertFails(as(ORG_B).doc('employees/uidNewEmp').set({ orgId: ORG_A, name: 'X', login: 'x.x', active: true }));
    await rut.assertFails(as(ORG_B).doc(`employees/${EMP_A}`).update({ active: false }));
    await rut.assertFails(as(ORG_B).doc(`employees/${EMP_A}`).delete());
  });
  test('xodim o\'zini boshqa tashkilotga ko\'chira / qayta faollashtira olmaydi', async () => {
    await rut.assertFails(as(EMP_A).doc(`employees/${EMP_A}`).update({ orgId: ORG_B }));
    await rut.assertFails(as(EMP_A_OFF).doc(`employees/${EMP_A_OFF}`).update({ active: true }));
  });
  test('admin xodimni o\'chiradi va authCleanup yozuvini qoldiradi (batch)', async () => {
    const db = as(ORG_A);
    const b = db.batch();
    b.delete(db.doc(`employees/${EMP_A}`));
    b.set(db.doc(`authCleanup/${EMP_A}`), { orgId: ORG_A, login: 'e.a', reason: 'deleted', at: '2026-11-13' });
    await rut.assertSucceeds(b.commit());
  });
  test('authCleanup: boshqa tashkilot xodimi uchun yoki xodim o\'chirilmasdan yozish rad etiladi', async () => {
    const dbB = as(ORG_B);
    await rut.assertFails(dbB.doc(`authCleanup/${EMP_A}`).set({ orgId: ORG_B, login: 'e.a', reason: 'deleted', at: 'x' }));
    await rut.assertFails(as(ORG_A).doc(`authCleanup/${EMP_A}`).set({ orgId: ORG_A, login: 'e.a', reason: 'deleted', at: 'x' }));
    await rut.assertFails(as(ORG_A).collection('authCleanup').get());
  });

  /* ── config/plans — narxlar (boshqaruv paneli yozadi, sayt o'qiydi) ── */
  test('config/plans: hamma o\'qiydi, hech kim yozmaydi; boshqa config hujjati yopiq', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('config/plans').set({ basic: { priceMonthly: 99000, maxUsers: 5 } }); });
    await rut.assertSucceeds(anon().doc('config/plans').get());
    await rut.assertFails(anon().doc('config/plans').set({ basic: { priceMonthly: 1, maxUsers: 5 } }));
    await rut.assertFails(as(ORG_A).doc('config/plans').set({ basic: { priceMonthly: 1, maxUsers: 5 } }));
    await rut.assertFails(superDb().doc('config/plans').delete());
    await rut.assertFails(anon().doc('config/other').get());
    await rut.assertFails(anon().collection('config').get());
  });

  /* ── stats/site — tashrif hisoblagichi (egasi qarori 2026-12-10; src/ui/visits/) ── */
  const inc = n => { const fb = require('firebase/compat/app'); require('firebase/compat/firestore'); return (fb.default || fb).firestore.FieldValue.increment(n); };
  test('stats/site: anonim foydalanuvchi o\'qiydi va faqat +1 qo\'shadi (birinchi yozuv hujjatni yaratadi)', async () => {
    const db = anon();
    await rut.assertSucceeds(db.doc('stats/site').set({ visitors: inc(1), views: inc(1) }, { merge: true }));
    await rut.assertSucceeds(db.doc('stats/site').set({ visitors: inc(0), views: inc(1) }, { merge: true }));
    await rut.assertSucceeds(db.doc('stats/site').set({ visitors: inc(1), views: inc(1) }, { merge: true }));
    const snap = await db.doc('stats/site').get();
    assert.deepEqual(snap.data(), { visitors: 2, views: 3 });
  });
  test('stats: +2, kamaytirish, ixtiyoriy qiymat, yangi maydon, boshqa hujjat, ro\'yxat va o\'chirish rad etiladi', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('stats/site').set({ visitors: 10, views: 20 }); });
    const db = anon();
    await rut.assertFails(db.doc('stats/site').set({ visitors: inc(2), views: inc(1) }, { merge: true }));
    await rut.assertFails(db.doc('stats/site').set({ visitors: inc(-1), views: inc(1) }, { merge: true }));
    await rut.assertFails(db.doc('stats/site').set({ visitors: 1000000, views: 1000000 }));
    await rut.assertFails(db.doc('stats/site').set({ visitors: inc(1), views: inc(1), ip: '1.2.3.4' }, { merge: true }));
    await rut.assertFails(db.doc('stats/site').set({ visitors: 10.5, views: 20 }));
    await rut.assertFails(db.doc('stats/other').set({ visitors: 1, views: 1 }));
    await rut.assertFails(db.doc('stats/other').get());
    await rut.assertFails(db.collection('stats').get());
    await rut.assertFails(db.doc('stats/site').delete());
    await rut.assertFails(as(ORG_A).doc('stats/site').delete());
    await rut.assertSucceeds(superDb().doc('stats/site').delete());
  });
  test('stats/site: src/ui/visits REST so\'rovi (documents:commit, increment) qoidadan o\'tadi; +2 rad etiladi', async () => {
    const M = await import(path.join(__dirname, '..', '..', 'src/ui/visits/model.js'));
    const base = `http://${EMU}`;
    const url = u => u.replace(M.REST_ORIGIN, base);
    const post = body => fetch(url(M.commitUrl('demo-noaniqlik')), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await post(M.commitBody('demo-noaniqlik', { visitor: true, view: true }))).status, 200);
    assert.equal((await post(M.commitBody('demo-noaniqlik', { visitor: false, view: true }))).status, 200);
    const bad = M.commitBody('demo-noaniqlik', { visitor: true, view: true });
    bad.writes[0].transform.fieldTransforms[0].increment.integerValue = '2';
    assert.equal((await post(bad)).status, 403);
    const r = await fetch(url(M.docUrl('demo-noaniqlik')));
    assert.equal(r.status, 200);
    assert.deepEqual(M.fromRest(await r.json()), { visitors: 1, views: 2 });
  });
  test('stats/site: yaratishda faqat 0 yoki 1', async () => {
    await rut.assertFails(anon().doc('stats/site').set({ visitors: 500, views: 900 }));
    await rut.assertFails(anon().doc('stats/site').set({ views: 1 }));
  });

  /* ── Super-admin (custom claim) ─────────────────────── */
  test('super-admin barcha tashkilotlarni ko\'radi va aktivlashtiradi', async () => {
    await rut.assertSucceeds(superDb().collection('organizations').get());
    await rut.assertSucceeds(superDb().doc(`organizations/${ORG_B}`).update({
      active: true, paymentStatus: 'paid', plan: 'standard', planExpiry: '2026-12-13' }));
    await rut.assertSucceeds(superDb().collection('authCleanup').get());
  });
  test('claim false yoki yo\'q bo\'lsa super-admin huquqi yo\'q', async () => {
    await rut.assertFails(as(SUPER, { superadmin: false }).collection('organizations').get());
    await rut.assertFails(as(SUPER).collection('organizations').get());
    await rut.assertFails(as(SUPER, { superadmin: 'true' }).doc(`organizations/${ORG_B}`).update({ active: true }));
  });
});
