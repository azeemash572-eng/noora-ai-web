// 3.3.8: web search is real on every path (Brain Google Search grounding, other providers get fed results); never "I can't search".
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../core.js');

test('3.3.8 version + build', () => { assert.equal(C.VERSION, '3.3.8'); assert.equal(C.BUILD, 96); assert.equal(read('VERSION').trim(), '3.3.8'); });

test('needsWebSearch: explicit search words, factual / who-what questions, not chit-chat', () => {
  const yes = ['Stonic AI kya hai jo Vehari ke bande ne Windows ke liye banai, search kr k btao', 'search kr k mje btao', 'Pakistan ka PM kaun hai', 'Who is the CEO of OpenAI', 'iPhone 17 ki price kitni hai', 'dhoondo Lalamusa ka mausam', 'Stonic AI kya hai?', 'latest news about Gaza'];
  const no = ['hi', 'Assalam o alaikum', 'kaise ho darling', 'I love you', 'mujhe tumhari yaad aa rahi hai', 'ok', 'Darling tumhari default awaz kon c hai', 'Astra tumhara default mind kon sa hai', 'write a poem about rain', 'call Ali', 'thanks'];
  yes.forEach((t) => assert.equal(C.needsWebSearch(t), true, t));
  no.forEach((t) => assert.equal(C.needsWebSearch(t), false, t));
});

test('searchQuery: a bare "search kr k btao" borrows the previous question', () => {
  const turns = [{ role: 'user', text: 'Stonic AI, the Windows AI made by a guy from Vehari Pakistan' }, { role: 'model', text: 'Mujhe pata nahi' }, { role: 'user', text: 'search kr k mje btao' }];
  assert.match(C.searchQuery(turns), /Stonic AI/);
  assert.equal(C.searchQuery([{ role: 'user', text: 'Pakistan ka PM kaun hai' }]), 'Pakistan ka PM kaun hai');
});

test('selfFacts: Web ON says she can search; Web OFF says so honestly', () => {
  assert.match(C.selfFacts({ provider: 'Astra Brain', webOn: true }), /Web search: ON — you CAN search the web for real/);
  assert.match(C.selfFacts({ provider: 'Groq', webOn: true }), /never say you cannot search the internet/);
  assert.match(C.selfFacts({ webOn: false }), /Web search: OFF right now/);
});

test('app wiring: Brain gets search flag, other providers get webContext, sources shown as links, LiveSearch goes through chat', () => {
  const a = read('app.js');
  assert.match(a, /payload\.search = 'auto'/);
  assert.match(a, /async webContext\(messages\)/);
  assert.match(a, /C\.BRAIN_URL \+ '\/search'/);
  assert.match(a, /wctx = await this\.webContext\(messages\)/);
  assert.match(a, /citations: \(r\.citations && r\.citations\.length\) \? r\.citations : \(wctx \? wctx\.citations : \[\]\)/);
  assert.match(a, /chat\(text, lang, false, false, \{ forceSearch: true \}\)/);
  assert.match(a, /search: \(S\.webSearchOn !== false/);
  assert.match(a, /webOn: S\.webSearchOn !== false/);
});

test('brain server: google_search grounding, free fallback, /search, never-refuse persona', () => {
  const p = '/workspace/astra-brain/server.mjs'; if (!fs.existsSync(p)) return;
  const s = fs.readFileSync(p, 'utf8');
  assert.match(s, /tools = \[\{ google_search: \{\} \}\]/);
  assert.match(s, /wantSearch = j\.search === true \|\| j\.search === "auto"/);
  assert.match(s, /export async function freeSearch/);
  assert.match(s, /html\.duckduckgo\.com/); assert.match(s, /en\.wikipedia\.org\/w\/api\.php/);
  assert.match(s, /req\.url === "\/search"/);
  assert.match(s, /WEB SEARCH IS ON/); assert.match(s, /never say you cannot search the internet/);
  assert.match(s, /sources: await finishSources/);
});
