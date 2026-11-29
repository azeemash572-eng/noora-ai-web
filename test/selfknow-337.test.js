// 3.3.7: every shipped JS file parses; live self-knowledge facts reach every provider; APK ships what Pages ships.
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../core.js');

test('3.3.7: every shipped .js file parses (3.3.6 shipped a SyntaxError in the What\'s-new text)', () => {
  const files = ['app.js', 'core.js', 'update.js', 'tools.js', 'net.js', 'sw.js'];
  for (const d of ['builder', 'reel', 'scan', 'extensions']) { const p = path.join(root, d); if (fs.existsSync(p)) fs.readdirSync(p).filter((f) => f.endsWith('.js')).forEach((f) => files.push(d + '/' + f)); }
  for (const f of files) { assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f + ' must parse'); }
});

test('3.3.7: version bump and build number', () => {
  assert.equal(C.VERSION, '3.3.8'); assert.equal(C.BUILD, 96); assert.equal(read('VERSION').trim(), '3.3.8');
});

test('selfFacts: version, Khushbo default voice, other voices, provider/model, where to switch', () => {
  const f = C.selfFacts({ version: '3.3.7', build: 95, platform: 'android', voice: 'Aoede', voiceOn: true, provider: 'Pollinations (free)', model: 'openai' });
  assert.match(f, /Astra 3\.3\.7 \(build 95\) in the Android app/);
  assert.match(f, /"Khushbo"/); assert.match(f, /Gemini voice Aoede/); assert.match(f, /Stonic feel/);
  assert.match(f, /Zephyr, Kore, Leda/);
  assert.match(f, /Pollinations \(free\) — model openai/); assert.match(f, /openai-fast/);
  assert.match(f, /Default mind: Astra Brain/); assert.match(f, /Astra Brain was busy or unreachable and Pollinations \(free\) is answering/);
  assert.match(C.selfFacts({ provider: 'Pollinations (free)', brainOn: false }), /Astra Brain is off and Pollinations/);
  assert.match(f, /Settings → Models & API keys/); assert.match(f, /Roman Urdu with feminine grammar/); assert.match(f, /no asterisks/);
  const z = C.selfFacts({ voice: 'Zephyr', voiceOn: true, provider: 'Groq', model: 'openai/gpt-oss-120b' });
  assert.match(z, /"Zephyr"/); assert.match(z, /Khushbo \(Gemini Aoede, the default\)/); assert.match(z, /Groq — model openai\/gpt-oss-120b/);
  assert.doesNotMatch(z, /openai-fast/);
  assert.match(C.selfFacts({ voiceOn: false }), /switch is OFF/);
});

test('selfFacts is injected for Brain, Server proxy, keyed providers, Pollinations and the on-device model', () => {
  const a = read('app.js');
  assert.match(a, /payload\.context = selfFactsFor\('Astra Brain/);
  assert.match(a, /selfFactsFor\('your own Server proxy'/);
  assert.match(a, /const selfNote = selfFactsFor\(provName, model\)/);
  assert.match(a, /const pollMsgs = sysAppend\(fallbackMsgs, selfFactsFor\('Pollinations \(free\)'/);
  assert.match(a, /selfFacts: selfFactsFor\('the small on-device model/);
  assert.match(a, /C\.selfQuestionReply\(text/);
  assert.match(C.systemPromptCompact({ selfFacts: C.selfFacts({ provider: 'x' }) }), /LIVE FACTS ABOUT YOURSELF/);
});

test('selfQuestionReply: offline honest Roman Urdu answers, feminine, no asterisks', () => {
  const v = C.selfQuestionReply('Darling tumhari default awaz kon c hai', { version: '3.3.7', voice: 'Aoede', voiceOn: true });
  assert.match(v, /Khushbo/); assert.doesNotMatch(v, /\*/);
  const m = C.selfQuestionReply('Astra tumhara default mind kon sa hai', { version: '3.3.7' });
  assert.match(m, /Astra Brain/); assert.match(m, /offline/); assert.doesNotMatch(m, /\*/);
  assert.equal(C.selfQuestionReply('mausam kaisa hai', {}), null);
});

test('update path: Android check reads version.json on Pages; APK bundles the same web files', () => {
  const u = read('update.js'); assert.match(u, /version\.json/);
  const vj = JSON.parse(read('version.json'));
  assert.ok(vj.version && vj.apk && vj.build);
  assert.match(vj.apk, /releases\/download\/v[0-9.]+\/Astra-[0-9.]+\.apk$/);
});

test('brain server: Android WebView origin (null) is allowed and live model is told to Gemini', () => {
  const p = '/workspace/astra-brain/server.mjs'; if (!fs.existsSync(p)) return;
  const s = fs.readFileSync(p, 'utf8');
  assert.match(s, /\+ ",null"\)\.split/);
  assert.match(s, /ANSWERING RIGHT NOW: this reply is produced by Gemini model/);
  assert.match(s, /j\.context\.slice\(0, 4500\)/);
});
