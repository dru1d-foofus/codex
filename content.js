'use strict';
// Shared, idempotent cleanup for the editable draft, preview and reader.
const content = (() => {
  const localImage=/^data:image\/[\w.+-]+(?:;[^,]*)?,/i;
  const safeLink=/^(?:https?:\/\/|mailto:|tel:|#)/i;
  // Match embedded stylesheet rules inside an inert article. Only the filtered
  // inline declarations are copied to the journal. No site stylesheet is installed.
  function applyStyles(temp,styles){
    if(!styles?.length)return;
    const article=temp.content.ownerDocument.createElement('article');
    article.append(temp.content);
    const found=new Map();
    for(const text of styles){
      const sheet=new CSSStyleSheet();
      try{sheet.replaceSync(text);}catch{continue;}
      for(const rule of sheet.cssRules){
        if(!rule.selectorText || !rule.style)continue;
        let nodes;
        try{nodes=article.querySelectorAll(rule.selectorText);}catch{continue;}
        for(const node of nodes){
          if(!found.has(node))found.set(node,[]);
          found.get(node).push(rule.style.cssText);
        }
      }
    }
    for(const [node,rules] of found)node.setAttribute('style',rules.join(' ')+' '+(node.getAttribute('style')||''));
    while(article.firstChild)temp.content.append(article.firstChild);
  }
  function clean(html,previous='',styles){
    const temp=document.createElement('template');
    temp.innerHTML=html;
    applyStyles(temp,styles);
    const prior=new Map();
    if(previous){
      const old=document.createElement('template');
      old.innerHTML=previous;
      for(const img of old.content.querySelectorAll('img[data-original-src]')){
        if(localImage.test(img.getAttribute('src')))prior.set(img.dataset.originalSrc,img.getAttribute('src'));
      }
    }
    for(const img of temp.content.querySelectorAll('img')){
      const source=img.getAttribute('src')||'';
      const url=img.dataset.originalSrc||source;
      img.removeAttribute('srcset');
      if(localImage.test(source))continue;
      if(prior.has(url)){
        img.src=prior.get(url);
        continue;
      }
      const slot=document.createElement('span');
      slot.dataset.missing=img.alt||'';
      if(/^https?:\/\//i.test(url))slot.dataset.originalSrc=url;
      for(const key of ['width','height','title','style','class'])if(img.hasAttribute(key))slot.setAttribute(key,img.getAttribute(key));
      slot.textContent='[Image unavailable'+(img.alt?' — '+img.alt:'')+']';
      img.replaceWith(slot);
    }
    const root=DOMPurify.sanitize(temp.innerHTML,{
      USE_PROFILES:{html:true},RETURN_DOM_FRAGMENT:true,
      FORBID_TAGS:['style','form','input','select','textarea','button','option','template','audio','video','source','track','link','base','meta','noscript'],
      FORBID_ATTR:['autofocus','contenteditable','srcset','background','name','accesskey','tabindex','popover','form','target'],
      ALLOW_DATA_ATTR:false,ADD_ATTR:['data-original-src','data-missing','data-language']
    });
    // Use the browser's CSS parser to retain typography, spacing and table styles
    // without allowing remote resources or positioning over the editor.
    for(const node of root.querySelectorAll('[style]')){
      const css=node.style;
      for(const prop of Array.from(css)){
        if(!/^(?:font|text|white-space|word|letter|line|color|background-color|border|padding|margin|vertical-align|list-style-type|width|height|max-width|min-width|tab-size|direction|writing-mode|float|clear|break|column|columns|hyphens|overflow-wrap|caption-side|table-layout|display)(?:-|$)/.test(prop) ||
          /url\s*\(|image-set\s*\(|var\s*\(|expression\s*\(/i.test(css.getPropertyValue(prop)))css.removeProperty(prop);
      }
      if(css.cssText)node.setAttribute('style',css.cssText);
      else node.removeAttribute('style');
    }
    for(const node of root.querySelectorAll('[id]')){
      if(!node.id.startsWith('article-'))node.id='article-'+node.id;
    }
    for(const a of root.querySelectorAll('a[href]')){
      const href=a.getAttribute('href');
      if(!safeLink.test(href))a.removeAttribute('href');
      else if(href.startsWith('#') && !href.startsWith('#article-'))a.setAttribute('href','#article-'+href.slice(1));
    }
    for(const node of root.querySelectorAll('[src]')){
      if(node.tagName!=='IMG'||!localImage.test(node.getAttribute('src')))node.removeAttribute('src');
    }
    temp.content.replaceChildren(root);
    return temp.innerHTML;
  }
  function escapeText(s){
    return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  }
  function profileLink(url){
    try{
      const parsed=new URL(url);
      return ['http:','https:','mailto:','tel:'].includes(parsed.protocol);
    }catch{return false;}
  }
  function footer(profile){
    const identity=[profile.name,profile.handle].filter(Boolean).map(escapeText).join(' <i></i> ');
    const links=profile.links.filter(([,url])=>profileLink(url)).map(([label,url])=>{
      const account=url.match(/^https?:\/\/(?:www\.)?x\.com\/([a-z0-9_]+)\/?(?:[?#].*)?$/i)?.[1];
      const hint=account?' title="@'+account+'" aria-label="'+escapeText(label)+' profile for @'+account+'"':'';
      return '<a href="'+escapeText(url)+'"'+hint+'>'+escapeText(label||url)+'</a>';
    });
    return '<div class="finis" aria-hidden="true">- --==[ ✦ ]==-- -</div>'+
      (identity?'<p>'+identity+'</p>':'')+(links.length?'<div class="links">'+links.join('')+'</div>':'');
  }
  function aboutPage(profile,prompt,archive){
    return '<article class="about feature"><div class="feature-copy">'+
      '<div class="label rubric">'+prompt+'</div><h1>'+escapeText(profile.name||profile.handle||'About')+'</h1>'+
      '<div class="original biography">'+clean(profile.html)+'</div>'+archive+'</div>'+
      '<div class="ascii">'+scribe()+'</div></article>';
  }
  return {clean,escapeText,localImage,safeLink,profileLink,footer,aboutPage};
})();
