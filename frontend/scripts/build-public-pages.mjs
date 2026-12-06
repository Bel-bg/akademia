// Pages publiques statiques (lisibles sans connexion) : catalogue /cours/, une page par module, /confidentialite/, sitemap.xml et robots.txt.
// Elles servent deux buts : faire connaître Akademia sur Google et fournir le contenu public dont les régies publicitaires ont besoin.
// Lancé automatiquement avant « npm run dev » et « npm run build » (voir package.json). Sortie dans public/ (ignorée par Git).
//
// Variables d'environnement (toutes facultatives) :
//   SITE_URL ou VERCEL_PROJECT_PRODUCTION_URL : adresse publique du site (sitemap, liens canoniques)
//   VITE_API_BASE_URL : adresse de l'API (par défaut /api)
//   ADSENSE_CLIENT (ca-pub-…) et ADSENSE_SLOT : active Google AdSense, uniquement après consentement du visiteur
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modulesDir = path.join(root, 'content', 'modules');
const out = path.join(root, 'public');
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/+$/, '');
const api = (process.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const adsClient = /^ca-pub-\d+$/.test(process.env.ADSENSE_CLIENT || '') ? process.env.ADSENSE_CLIENT : '';
const adsSlot = /^\d+$/.test(process.env.ADSENSE_SLOT || '') ? process.env.ADSENSE_SLOT : '';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (text, max) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' '));
  return `${cut.slice(0, end > max * 0.6 ? end : max).replace(/[,;:\s]+$/, '')}…`;
};

function excerpt(md) {
  const paragraphs = md
    .replace(/```[\s\S]*?```/g, '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#|>|\||[-*]\s|\d+\.\s|:::|!\[)/.test(p))
    .map((p) => p.replace(/\s*:?\s*-{3,}\s*$/, '').replace(/\*\*?([^*]+)\*\*?/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' '));
  return clip(paragraphs.slice(0, 2).join(' ').replace(/\s*:\s*$/, ''), 700);
}

const modules = [];
for (const entry of fs.readdirSync(modulesDir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
  const dir = path.join(modulesDir, entry.name);
  const metaFile = path.join(dir, 'module.json');
  if (!fs.existsSync(metaFile)) continue;
  const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  const first = meta.chapters?.[0];
  const firstFile = first && path.join(dir, 'chapters', first.file);
  const quizFile = path.join(dir, 'quiz.json');
  modules.push({
    id: meta.id || entry.name,
    meta,
    excerpt: firstFile && fs.existsSync(firstFile) ? excerpt(fs.readFileSync(firstFile, 'utf8')) : '',
    questions: fs.existsSync(quizFile) ? JSON.parse(fs.readFileSync(quizFile, 'utf8')).filter((q) => q.q && Array.isArray(q.options) && Number.isInteger(q.answer)).slice(0, 3) : [],
    flashcards: fs.existsSync(path.join(dir, 'flashcards.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'flashcards.json'), 'utf8')).length : 0,
    quizCount: fs.existsSync(quizFile) ? JSON.parse(fs.readFileSync(quizFile, 'utf8')).length : 0,
  });
}
modules.sort((a, b) => a.meta.title.localeCompare(b.meta.title, 'fr'));

const css = `
:root{--bg:#FBF7EF;--card:#fff;--ink:#241616;--muted:#786666;--line:#EBE0DC;--soft:#FFE5E0;--brand:#FF574A;--deep:#D6382C;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#0B1020;--card:#141B30;--ink:#EAEFFA;--muted:#9AA6C2;--line:#27314D;--soft:#1D2744;--brand:#FF7266;--deep:#B8352B}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Nunito","Segoe UI",system-ui,sans-serif}
a{color:var(--brand)}h1,h2,h3{font-family:"Baloo 2","Nunito",system-ui,sans-serif;line-height:1.15;margin:0}
header.top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;max-width:960px;margin:0 auto;padding:14px 20px}
header.top .logo{font:800 24px "Baloo 2","Nunito",sans-serif;color:var(--ink);text-decoration:none}header.top .sp{flex:1}
main{max-width:960px;margin:0 auto;padding:8px 20px 48px}
.btn{display:inline-block;border-radius:999px;padding:10px 20px;font-weight:800;text-decoration:none;background:var(--brand);color:#fff;box-shadow:0 4px 0 var(--deep)}
.btn.soft{background:var(--soft);color:var(--ink);box-shadow:0 4px 0 var(--line)}
.card{background:var(--card);border:1px solid var(--line);border-radius:28px;padding:22px;margin:18px 0;box-shadow:0 6px 18px rgb(0 0 0/.05)}
.hero{padding:26px 0 6px}.hero h1{font-size:clamp(28px,5vw,44px)}.hero p{font-size:18px;color:var(--muted);max-width:640px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.chip{background:var(--soft);border-radius:999px;padding:4px 12px;font-weight:800;font-size:13px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.grid a.card{margin:0;color:inherit;text-decoration:none;display:block}.grid a.card:hover{border-color:var(--brand)}
.grid h3{font-size:20px;margin:6px 0}.muted{color:var(--muted)}
ol.ch{padding-left:0;list-style:none;margin:10px 0 0}ol.ch li{padding:10px 0;border-bottom:1px solid var(--line)}ol.ch li:last-child{border:0}ol.ch b{color:var(--brand)}
details{border:1px solid var(--line);border-radius:18px;padding:12px 16px;margin:10px 0}summary{cursor:pointer;font-weight:800}
.ad,.partner{margin:18px 0;padding:10px;border:1px dashed var(--line);border-radius:18px;text-align:center}.ad small,.partner small{display:block;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em;font-weight:800}
.partner a{display:flex;gap:14px;align-items:center;text-align:left;color:inherit;text-decoration:none}.partner img{width:56px;height:56px;border-radius:16px;object-fit:cover}
footer{max-width:960px;margin:0 auto;padding:20px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}footer a{margin-right:14px}
#consent{position:fixed;left:12px;right:12px;bottom:12px;max-width:560px;margin:0 auto;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:16px;box-shadow:0 10px 30px rgb(0 0 0/.25);z-index:9}
#consent p{margin:0 0 10px;font-size:14px}#consent button{border:0;border-radius:999px;padding:8px 18px;font:800 14px inherit;cursor:pointer;margin-right:8px;background:var(--soft);color:var(--ink)}#consent button.yes{background:var(--brand);color:#fff}
`;

const script = `(function(){
var API=${JSON.stringify(api)},CLIENT=${JSON.stringify(adsClient)};
try{if(navigator.doNotTrack!=='1'){var b=JSON.stringify({path:location.pathname});if(!(navigator.sendBeacon&&navigator.sendBeacon(API+'/analytics/hit',b)))fetch(API+'/analytics/hit',{method:'POST',body:b,keepalive:true})}}catch(e){}
var box=document.getElementById('partner');
if(box){fetch(API+'/partners/slot?placement=public',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
if(!d||!d.partner)return;var p=d.partner,a=document.createElement('a');a.href=API+'/partners/'+encodeURIComponent(p.id)+'/click';a.target='_blank';a.rel='sponsored noopener noreferrer';
if(p.imageUrl){var i=document.createElement('img');i.src=p.imageUrl;i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';a.appendChild(i)}
var t=document.createElement('div'),h=document.createElement('strong'),x=document.createElement('div');h.textContent=p.title;x.textContent=p.text;x.className='muted';t.appendChild(h);t.appendChild(x);a.appendChild(t);
box.appendChild(a);box.hidden=false}).catch(function(){})}
if(!CLIENT)return;
function loadAds(){if(window.__adsLoaded)return;window.__adsLoaded=1;var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+CLIENT;document.head.appendChild(s);
document.querySelectorAll('.adsbygoogle').forEach(function(el){el.parentNode.hidden=false;try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}})}
var c=null;try{c=localStorage.getItem('akademia:ads-consent')}catch(e){}
if(c==='yes')return loadAds();if(c==='no')return;
var bar=document.createElement('div');bar.id='consent';bar.setAttribute('role','dialog');bar.setAttribute('aria-label','Publicités et cookies');
bar.innerHTML='<p>Akademia affiche des publicités pour rester gratuite. Elles utilisent des cookies de Google. Acceptes-tu qu’ils soient utilisés ? Détails dans la <a href="/confidentialite/">politique de confidentialité</a>.</p><button class="yes" type="button">Accepter</button><button class="no" type="button">Refuser</button>';
document.body.appendChild(bar);
function done(v){try{localStorage.setItem('akademia:ads-consent',v)}catch(e){}bar.remove();if(v==='yes')loadAds()}
bar.querySelector('.yes').onclick=function(){done('yes')};bar.querySelector('.no').onclick=function(){done('no')};
})();`;

const adBlock = adsClient && adsSlot
  ? `<div class="ad" hidden><small>Publicité</small><ins class="adsbygoogle" style="display:block" data-ad-client="${adsClient}" data-ad-slot="${adsSlot}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`
  : '';
const partnerBlock = '<div class="partner" id="partner" hidden><small>Partenaire</small></div>';

function page({ title, description, urlPath, body, jsonld }) {
  const url = site ? `${site}${urlPath}` : '';
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
${url ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="fr_FR">
<meta name="theme-color" content="#FF574A"><link rel="icon" type="image/svg+xml" href="/favicon.svg">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<style>${css}</style></head><body>
<header class="top"><a class="logo" href="/bienvenue">Akademia</a><nav class="sp"><a href="/cours/">Cours</a></nav><a class="btn soft" href="/connexion?mode=in">Se connecter</a><a class="btn" href="/connexion?mode=up">S’inscrire</a></header>
<main>${body}</main>
<footer><a href="/bienvenue">Accueil</a><a href="/cours/">Cours</a><a href="/confidentialite/">Confidentialité et cookies</a><a href="/contact">Contact</a><p>© ${new Date().getFullYear()} Akademia. Cours, QCM et défis pour réussir à l’université.</p></footer>
<script>${script}</script></body></html>`;
}

const write = (rel, content) => {
  const file = path.join(out, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};
fs.rmSync(path.join(out, 'cours'), { recursive: true, force: true });
fs.rmSync(path.join(out, 'confidentialite'), { recursive: true, force: true });

const urls = ['/bienvenue', '/cours/', '/confidentialite/', '/contact'];

// ---- Pages module
for (const m of modules) {
  const { meta } = m;
  const minutes = (meta.chapters || []).reduce((n, c) => n + (c.minutes || 0), 0);
  const chapters = (meta.chapters || []).map((c) => `<li><b>${esc(c.number)}</b> ${esc(c.title)}${c.minutes ? ` <span class="muted">· ${c.minutes} min</span>` : ''}<div class="muted">${esc(c.summary || '')}</div></li>`).join('');
  const questions = m.questions.map((q, i) => `<details><summary>${i + 1}. ${esc(q.q)}</summary><ul>${q.options.map((o, k) => `<li>${k === q.answer ? '<b>' : ''}${esc(o)}${k === q.answer ? ' ✓</b>' : ''}</li>`).join('')}</ul>${q.explain ? `<p class="muted">${esc(q.explain)}</p>` : ''}</details>`).join('');
  const others = modules.filter((o) => o.id !== m.id).slice(0, 4).map((o) => `<a class="card" href="/cours/${esc(o.id)}/"><div>${esc(o.meta.emoji || '')}</div><h3>${esc(o.meta.title)}</h3><span class="muted">${esc(o.meta.level || '')}</span></a>`).join('');
  const desc = clip(`${meta.description || meta.subtitle || meta.title}`.replace(/\s+/g, ' '), 155);
  const body = `
<div class="hero"><div class="chips"><span class="chip">${esc(meta.emoji || '📘')} ${esc(meta.level || 'Cours')}</span>${meta.estimatedHours ? `<span class="chip">≈ ${esc(meta.estimatedHours)} h d’étude</span>` : ''}<span class="chip">${(meta.chapters || []).length} chapitres</span>${m.quizCount ? `<span class="chip">${m.quizCount} questions de QCM</span>` : ''}${m.flashcards ? `<span class="chip">${m.flashcards} cartes mémoire</span>` : ''}</div>
<h1>${esc(meta.title)}</h1><p>${esc(meta.description || meta.subtitle || '')}</p><a class="btn" href="/connexion?mode=up">Étudier ce cours gratuitement</a></div>
${adBlock}
<section class="card"><h2>Programme du cours</h2><ol class="ch">${chapters}</ol>${minutes ? `<p class="muted">Durée de lecture cumulée : environ ${minutes} minutes.</p>` : ''}</section>
${m.excerpt ? `<section class="card"><h2>Extrait du premier chapitre</h2><p>${esc(m.excerpt)}</p><a href="/connexion?mode=up">Lire la suite sur Akademia →</a></section>` : ''}
${questions ? `<section class="card"><h2>Teste-toi : 3 questions du QCM</h2><p class="muted">Clique sur une question pour voir la réponse et l’explication.</p>${questions}<p><a class="btn soft" href="/connexion?mode=up">S’entraîner sur tout le QCM</a></p></section>` : ''}
${partnerBlock}${adBlock}
<section><h2>Autres cours</h2><div class="grid" style="margin-top:12px">${others}</div></section>`;
  write(`cours/${m.id}/index.html`, page({
    title: `${meta.title} — cours, QCM et fiches | Akademia`, description: desc, urlPath: `/cours/${m.id}/`, body,
    jsonld: { '@context': 'https://schema.org', '@type': 'Course', name: meta.title, description: meta.description || meta.subtitle || meta.title, inLanguage: 'fr', provider: { '@type': 'Organization', name: 'Akademia', ...(site ? { sameAs: site } : {}) } },
  }));
  urls.push(`/cours/${m.id}/`);
}

// ---- Catalogue
write('cours/index.html', page({
  title: 'Cours, QCM et fiches de révision gratuits | Akademia',
  description: `Découvre ${modules.length} cours universitaires avec QCM, cartes mémoire, épreuves corrigées et défis : informatique de gestion, réseaux, bases de données, cybersécurité…`,
  urlPath: '/cours/',
  body: `<div class="hero"><h1>Les cours d’Akademia</h1><p>${modules.length} cours universitaires, chacun avec son QCM, ses cartes mémoire et ses épreuves corrigées. Lis le programme, teste-toi, puis étudie gratuitement.</p></div>${adBlock}${partnerBlock}
<div class="grid">${modules.map((m) => `<a class="card" href="/cours/${esc(m.id)}/"><div style="font-size:28px">${esc(m.meta.emoji || '📘')}</div><h3>${esc(m.meta.title)}</h3><p class="muted">${esc(clip(m.meta.subtitle || m.meta.description || '', 110))}</p><span class="chip">${esc(m.meta.level || 'Cours')}</span></a>`).join('')}</div>`,
}));

// ---- Confidentialité (à relire et compléter par l'éditeur du site)
write('confidentialite/index.html', page({
  title: 'Confidentialité et cookies | Akademia',
  description: 'Quelles données Akademia collecte, pourquoi, et comment gérer tes choix (cookies, publicités, suppression du compte).',
  urlPath: '/confidentialite/',
  body: `<div class="hero"><h1>Confidentialité et cookies</h1><p>Dernière mise à jour : ${new Date().toLocaleDateString('fr-FR')}.</p></div>
<section class="card"><h2>Données de ton compte</h2><p>Quand tu t’inscris, Akademia enregistre ton adresse e-mail, ton pseudo, ton cursus (programme et année) et ta progression (XP, badges, résultats). Ces données servent uniquement à faire fonctionner ton compte, le classement et les notifications que tu choisis d’activer. Tu peux demander la suppression de ton compte à tout moment via la page <a href="/contact">Contact</a>.</p></section>
<section class="card"><h2>Mesure d’audience</h2><p>Akademia compte les pages vues sans cookie et sans donnée personnelle : seule l’adresse de la page est envoyée, aucune adresse IP ni identifiant n’est conservée. Le réglage « Ne pas suivre » de ton navigateur est respecté.</p></section>
<section class="card"><h2>Journal d’activité de ton compte</h2><p>Quand tu es connecté, Akademia enregistre les pages que tu consultes et le temps actif que tu y passes (onglet visible, avec interaction), avec l’heure. Aucune adresse IP ni information sur ton navigateur n’est conservée dans ce journal. Il sert à comprendre comment les cours sont utilisés, à t’accompagner et à protéger la plateforme. Il n’est visible que par l’administration d’Akademia, il est conservé 90 jours puis effacé, et il est supprimé en même temps que ton compte.</p></section>
<section class="card"><h2>Publicités et partenaires</h2><p>Pour rester gratuite, Akademia peut afficher des publicités. Sur les pages publiques, les publicités de Google (AdSense) ne sont chargées qu’<b>après ton accord</b> : elles utilisent des cookies. Tu peux refuser ; tu pourras supprimer ton choix en effaçant les données du site dans ton navigateur. Dans l’application, des encarts « Partenaire » signalent des offres de partenaires locaux ; ils ne sont jamais affichés pendant un quiz ou un examen et ne reçoivent aucune donnée sur toi.</p></section>
<section class="card"><h2>Tes droits</h2><p>Tu peux demander l’accès, la correction ou la suppression de tes données en nous écrivant depuis la page <a href="/contact">Contact</a>.</p></section>
<p class="muted">Texte à relire et compléter (raison sociale, adresse de contact, base légale, autorité de protection des données du Bénin) avant la mise en production.</p>`,
}));

// ---- Sitemap et robots
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /centre\nDisallow: /api/\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`);
if (site) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(site + u)}</loc></url>`).join('\n')}\n</urlset>\n`);
else fs.rmSync(path.join(out, 'sitemap.xml'), { force: true });

console.log(`Pages publiques : ${modules.length} cours + catalogue + confidentialité${site ? ' + sitemap' : ' (SITE_URL absent : pas de sitemap)'}${adsClient && adsSlot ? ', AdSense activé après consentement' : ', sans AdSense'}`);
