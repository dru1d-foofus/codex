const main = document.querySelector('main');
const profile=typeof siteProfile==='undefined'?null:siteProfile;
if(profile)document.getElementById('site-footer').innerHTML=content.footer(profile);
const dialog = document.querySelector('#search-dialog');
const query = document.querySelector('#query');
// Only the built site has individual HTML pages. Keep file:// and the raw
// editor preview usable without a build or an HTTP rewrite rule.
const postPaths = new Map(JSON.parse(document.getElementById('post-paths')?.textContent || '[]'));
const fileMode = location.protocol === 'file:';
const pageSlug = document.body.dataset.post;
if(fileMode && pageSlug)document.querySelector('base').href='../../index.html';
function entryLink(entry) {
  if(!fileMode && postPaths.has(entry.slug))return postPaths.get(entry.slug);
  return (fileMode && pageSlug ? 'index.html' : '')+'#entry/'+encodeURIComponent(entry.slug);
}
function navigate(hash) {
  if(pageSlug)location.assign(new URL((fileMode?'index.html':'')+'#'+hash,document.baseURI));
  else location.hash=hash;
}
const arrow = '<svg viewBox="0 0 30 16" aria-hidden="true"><path d="M1 8h27m-7-6 7 6-7 6"/></svg>';
const quill = '<svg class="quill" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 30 23 9M8 24C7 12 17 4 30 2l-3 9-6 3 4-1q-4 10-17 11Z"/><path d="m13 19 1-7m1 5 5-1"/></svg>';
const ornament = '<div class="divider" aria-hidden="true"><span>✦</span></div>';
const byDate = new Intl.DateTimeFormat('en-US', {dateStyle:'long', timeZone:'UTC'});
const byMonth = new Intl.DateTimeFormat('en-US', {month:'long', year:'numeric', timeZone:'UTC'});

function dateOf(entry) {
  const formatter = entry.date.length === 7 ? byMonth : byDate;
  return `<time datetime="${entry.date}">${formatter.format(new Date(entry.date))}</time>`;
}

function commandPrompt(command) {
  return `<button type="button" class="prompt" aria-label="Open terminal" title="Open terminal"><span>${content.escapeText(profile?.handle||"reader")}@codex</span><b>:</b><em>~</em>$ ${command}<b class="cursor"></b></button>`;
}

function card(entry) {
  return `<a class="card" href="${entryLink(entry)}">
    ${dateOf(entry)}
    <span class="label">[${content.escapeText(entry.type.toLowerCase())}]</span>
    <h3>${entry.title}</h3>
    ${arrow}
  </a>`;
}

function prepareEntry(post) {
  const template = document.createElement('template');
  template.id = 'post-' + post.slug;
  template.innerHTML = content.clean(post.html||'');
  document.body.append(template);
  return {...post, title:content.escapeText(post.title),
    fullTitle:post.fullTitle && content.escapeText(post.fullTitle),
    authors:post.authors?.map(content.escapeText),sources:post.sources||[]};
}
const newestFirst=(a,b)=>b.date.localeCompare(a.date);
const posts=blogPosts.map(prepareEntry).sort(newestFirst);
const otherEntries=works.map(prepareEntry).sort(newestFirst);
const projectsAndTalks=otherEntries.filter(e=>e.type==='Project'||e.type==='Talk');
const entries=[...posts,...otherEntries].sort(newestFirst);
const postTemplate = e => document.getElementById('post-' + e.slug);

function journal() {
  if(!posts.length)return archive();
  const e = posts[0];
  const body = postTemplate(e).content;
  const introduction = content.escapeText((body.querySelector('p') || body).textContent.trim().slice(0,240));
  return `<article class="feature">
    <div class="feature-copy">
      ${commandPrompt('cat latest.md')}
      <h1><a href="${entryLink(e)}">${e.title}</a></h1>
      <div class="meta">${dateOf(e)}<i></i><a href="#about">${authorsOf(e).join(' &amp; ')}</a><i></i>${content.escapeText(e.type)}</div>
      <p>${introduction}</p>
      <a class="cta" href="${entryLink(e)}">${e.excerpt ? 'Publication details' : 'Read post'} ${arrow}</a>
    </div>
    <div class="ascii">${scribe()}</div>
  </article>
  ${ornament}
  <section class="journal-section" aria-labelledby="recent">
    <div class="heading"><h2 id="recent">Projects &amp; Talks</h2><a class="more" href="#archive">view archive ${arrow}</a></div>
    <div class="cards">${projectsAndTalks.map(card).join('')}</div>
  </section>`;
}

function archive(selected = '') {
  const types = [...new Set(['','Post','Project','Talk',...otherEntries.map(e=>e.type)])];
  if(!types.includes(selected))selected='';
  const filterLabel=type=>['Post','Project','Talk'].includes(type)?type+'s':type||'All entries';
  const shown = entries.filter(e => selected === '' || e.type === selected);
  return `<section class="archive">
    <h1>Archive</h1>
    <div class="filters" role="group" aria-label="Filter by type">${types.map(type =>
      `<button data-type="${content.escapeText(type)}" aria-pressed="${type === selected}">${content.escapeText(filterLabel(type))}</button>`).join('')}
    </div>
    <div class="cards" aria-live="polite">${shown.map(card).join('')}</div>
  </section>`;
}

function about() {
  if(!profile)return '<h1>About</h1><p>Could not load profile.js. Check the journal folder or restart the local editor.</p>';
  return content.aboutPage(profile,commandPrompt('whoami'),'<a class="cta" href="#archive">Archive '+arrow+'</a>');
}

function authorsOf(e) {
  return e.authors || [content.escapeText(profile?.name||'')];
}

function publicEntryURL(entry) {
  const canonical=document.querySelector('link[rel="canonical"]');
  if(pageSlug===entry.slug && canonical)return canonical.href;
  const site='https://codex.dru1d.ninja/';
  if(postPaths.has(entry.slug))return site+postPaths.get(entry.slug);
  // Raw editor previews lack the generated path map. Use the original
  // bookmark for unusual slugs whose published directory is a hash.
  const folder={Post:'posts',Talk:'talks',Project:'projects'}[entry.type];
  if(folder && /^[a-z0-9][a-z0-9-]{0,94}$/.test(entry.slug) && !/^(?:con|prn|aux|nul|com\d|lpt\d)$/.test(entry.slug)){
    return site+folder+'/'+entry.slug+'/';
  }
  return site+'#entry/'+encodeURIComponent(entry.slug);
}

function enableCopyLink(entry) {
  const button=main.querySelector('.copy-link');
  if(!button)return;
  const label=button.querySelector('span');
  const manual=main.querySelector('.manual-link');
  const field=manual.querySelector('input');
  const url=publicEntryURL(entry);
  let timer;
  button.onclick=async()=>{
    clearTimeout(timer);
    try{
      await navigator.clipboard.writeText(url);
      manual.hidden=true;
      label.textContent='Copied!';
      clearTimeout(timer);
      timer=setTimeout(()=>{label.textContent='Copy link';},2000);
    }catch{
      if(!button.isConnected)return;
      label.textContent='Copy link';
      field.value=url;
      manual.hidden=false;
      field.focus();
      field.select();
    }
  };
}

function article(e) {
  const group = e.type === 'Post' ? posts : otherEntries;
  const next = group.length > 1 ? group[(group.indexOf(e) + 1) % group.length] : null;
  const authors = authorsOf(e);
  return `<article class="reading">
    <div class="entry-meta">
      <div class="label">${content.escapeText(e.type)} <i></i> ${dateOf(e)}</div>
      <button class="copy-link" type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>
        <span aria-live="polite" aria-atomic="true">Copy link</span>
      </button>
    </div>
    <label class="manual-link" hidden>Copy this link manually<input type="text" readonly></label>
    <h1>${e.fullTitle || e.title}</h1>
    <p class="byline">${authors.join(' <i></i> ')}${authors.length === 1 && profile?.handle && authors[0] === content.escapeText(profile.name) ? ' <i></i> '+content.escapeText(profile.handle) : ''}</p>
    <div class="prose">
      ${e.venue ? `<div class="label rubric">${quill}${content.escapeText(e.venue)}</div>` : ''}
      ${e.detail ? `<p class="detail">${content.escapeText(e.detail)}</p>` : ''}
      ${e.html ? `<div class="original">${postTemplate(e).innerHTML}</div>` : ''}
      ${e.sources.length ? `<div class="source">
        ${e.sources.filter(([,url])=>content.safeLink.test(url)).map(([name,url]) => `<a href="${content.escapeText(url)}">${content.escapeText(name)} ↗</a>`).join('')}
      </div>` : ''}
    </div>
    ${ornament}
    <div class="next"><a href="#archive">All entries</a>${next ? `<a class="more" href="${entryLink(next)}">${next.title} ${arrow}</a>` : '<a href="#journal">Journal</a>'}</div>
  </article>`;
}

const viewer=document.getElementById('image-viewer');
const stage=document.getElementById('image-stage');
const fullImage=document.getElementById('image-full');
const zoom=document.getElementById('image-zoom');
const imageLink=document.getElementById('image-link');

function setImageZoom(actual){
  viewer.classList.toggle('actual-size',actual);
  zoom.textContent=actual?'Fit':'100%';
  zoom.setAttribute('aria-label',actual?'Fit image to screen':'View image at full resolution');
  stage.scrollTo(0,0);
}

function showImage(img){
  const caption=img.closest('figure')?.querySelector('figcaption')?.textContent.trim();
  const link=img.closest('a[href]')?.getAttribute('href');
  imageLink.hidden=!link || link.startsWith('#');
  if(!imageLink.hidden)imageLink.href=link;
  else imageLink.removeAttribute('href');
  fullImage.alt=img.alt;
  document.getElementById('image-caption').textContent=caption||img.alt;
  document.getElementById('image-size').textContent='';
  setImageZoom(false);
  fullImage.src=img.currentSrc||img.src;
  viewer.showModal();
}

fullImage.onload=()=>{
  document.getElementById('image-size').textContent=fullImage.naturalWidth+' × '+fullImage.naturalHeight;
};
zoom.onclick=()=>setImageZoom(!viewer.classList.contains('actual-size'));
fullImage.onclick=event=>{
  const rect=fullImage.getBoundingClientRect();
  const x=(event.clientX-rect.left)/rect.width;
  const y=(event.clientY-rect.top)/rect.height;
  zoom.click();
  if(viewer.classList.contains('actual-size')){
    stage.scrollTo(x*fullImage.width-stage.clientWidth/2,y*fullImage.height-stage.clientHeight/2);
  }
};
document.getElementById('image-close').onclick=()=>viewer.close();
viewer.addEventListener('click',event=>{
  if(event.target===viewer||event.target===stage)viewer.close();
});
viewer.addEventListener('close',()=>{
  if(!viewer.open)fullImage.removeAttribute('src');
});

function enableImageViewer(postBody){
  for(const img of postBody.querySelectorAll('img[src]')){
    img.tabIndex=0;
    img.setAttribute('role','button');
    img.setAttribute('aria-haspopup','dialog');
    img.setAttribute('aria-label',img.alt?'Enlarge image — '+img.alt:'Enlarge image');
    img.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      event.stopPropagation();
      showImage(img);
    });
    img.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){
        event.preventDefault();
        if(!event.repeat)showImage(img);
      }
    });
  }
}

function render() {
  if (dialog.open) dialog.close();
  if(viewer.open)viewer.close();
  document.querySelector('#console[open]')?.close();
  const page = location.hash.slice(1) || 'journal';
  let slug=pageSlug;
  if(page.startsWith('entry/')){
    try{slug=decodeURIComponent(page.slice(6));}catch{slug=page.slice(6);}
    if(!fileMode && postPaths.has(slug)){
      location.replace(new URL(postPaths.get(slug),document.baseURI));
      return;
    }
  }
  const entry = entries.find(e => slug===e.slug);
  const active = page === 'about' || page === 'archive' ? page : 'journal';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + active) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  main.innerHTML = entry ? article(entry) : active === 'about' ? about() : active === 'archive' ? archive(history.state?.filter) : journal();
  if(entry)enableCopyLink(entry);
  if(entry?.type==='Talk')window.addTalkSlides?.(main);
  const postBody=main.querySelector('.reading .prose > .original, .about .biography');
  if(postBody){
    codeBlocks.renderPublished(postBody);
    enableImageViewer(postBody);
  }
  const title = main.querySelector('h1').textContent;
  document.title = !entry && active === 'journal' ? 'Dru1d’s Codex'+(profile?.name?' — '+profile.name:'') : title + ' — Dru1d’s Codex';
}

main.addEventListener('click', event => {
  const anchor=event.target.closest('.original a[href^="#article-"]');
  if(anchor){
    event.preventDefault();
    document.getElementById(anchor.getAttribute('href').slice(1))?.scrollIntoView();
    return;
  }
  const button = event.target.closest('[data-type]');
  if (!button) return;
  const selected = button.dataset.type;
  history.replaceState({filter:selected}, '');
  main.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-pressed', b === button));
  main.querySelector('.cards').innerHTML = entries.filter(e => selected === '' || e.type === selected).map(card).join('');
});

function search() {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  const matches = entries.filter(e => {
    const text = [e.title,e.fullTitle,e.detail,e.type,e.date,byMonth.format(new Date(e.date)),
      e.venue,...authorsOf(e),...e.sources.map(([label]) => label),postTemplate(e)?.content.textContent].join(' ').toLowerCase();
    return terms.every(t => text.includes(t));
  });
  dialog.querySelector('.status').textContent = matches.length ? matches.length + (matches.length === 1 ? ' entry' : ' entries') : 'No entries found. Try a different title, topic or year.';
  dialog.querySelector('.results').innerHTML = matches.map(e =>
    `<a href="${entryLink(e)}"><div><strong>${e.title}</strong><div class="meta">${content.escapeText(e.type)}<i></i>${dateOf(e)}</div></div>${arrow}</a>`
  ).join('');
}

function showSearch() {
  query.value = '';
  search();
  dialog.showModal();
  dialog.scrollTop = 0;
  query.focus();
}

document.querySelector('#search-button').addEventListener('click', showSearch);
query.addEventListener('input', search);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter') dialog.querySelector('.results a')?.click();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('#close-search, a')) dialog.close();
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    dialog.close();
  }
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});
window.addEventListener('hashchange', () => {
  render();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
});
render();


// Local commands only. All navigation maps to existing journal links.
const terminal = document.querySelector('#console');
const cmd = document.querySelector('#cmd');
const log = document.querySelector('#history');
const helpText = 'ls             list entries\ncat <number>   read an entry\ncat latest.md  open latest entry\nsearch <text>  find entries\nwhoami         about me\narchive        open archive\nhome           return to journal\nclear          clear screen\nexit           close terminal';
function printLine(text) {
  const line = document.createElement('div');
  line.textContent = text;
  log.append(line);
  log.scrollTop = log.scrollHeight;
}
function openTerminal() {
  if (!log.children.length) {
    printLine('Dru1d’s Codex / local reader');
    printLine(helpText);
  }
  terminal.showModal();
  cmd.focus();
  log.scrollTop = log.scrollHeight;
}
document.querySelector('#console-button').onclick = openTerminal;
main.addEventListener('click', e => {
  if (e.target.closest('.prompt')) openTerminal();
});
document.querySelector('#close-console').onclick = () => terminal.close();
terminal.addEventListener('click', e => {
  if (e.target === terminal) terminal.close();
});
document.querySelector('#shell').addEventListener('submit', e => {
  e.preventDefault();
  const text = cmd.value.trim();
  const [verb,...args] = text.toLowerCase().split(/\s+/);
  cmd.value = '';
  if (!verb) return;
  printLine('$ ' + text);
  function go(hash) {
    terminal.close();
    navigate(hash);
  }
  switch (verb) {
    case 'help': return printLine(helpText);
    case 'ls':
      return entries.forEach((entry,i) => printLine('['+(i+1)+'] '+entry.title));
    case 'cat': {
      const item = args[0] === 'latest.md' ? posts[0] : entries[Number(args[0])-1];
      return item ? go('entry/' + encodeURIComponent(item.slug)) : printLine('Use ls, then cat followed by an entry number.');
    }
    case 'search':
      terminal.close();
      showSearch();
      query.value = args.join(' ');
      return search();
    case 'home': return go('journal');
    case 'archive': return go('archive');
    case 'whoami':
    case 'about': return go('about');
    case 'clear': return log.replaceChildren();
    case 'exit': return terminal.close();
    default: printLine('Unknown command. Type help to see the list.');
  }
});
document.addEventListener('keydown', event => {
  if(document.fullscreenElement||event.target.closest?.('.manual-link,.code-screen'))return;
  if (viewer.open || dialog.open || terminal.open || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const page = {'1':'journal','2':'archive','3':'about'}[event.key];
  if (page) navigate(page);
  if (event.key === '~' || event.key === '`' || event.key === '/') {
    event.preventDefault();
    if (event.key === '/') showSearch();
    else openTerminal();
  }
});



