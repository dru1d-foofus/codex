'use strict';
// Highlight only the displayed copy. Keep each imported block's markup intact on save.
const codeBlocks=(()=>{
  const originals=new WeakMap();
  const names={cpp:'C++',csharp:'C#',javascript:'JavaScript',typescript:'TypeScript',powershell:'PowerShell',
    bash:'Bash',shell:'Shell session',plaintext:'Plain text',xml:'HTML / XML',python:'Python',css:'CSS',
    x86asm:'x86 assembly',armasm:'ARM assembly',sql:'SQL',yaml:'YAML',json:'JSON',php:'PHP',http:'HTTP',ini:'INI / TOML'};
  const label=lang=>names[lang]||lang.charAt(0).toUpperCase()+lang.slice(1);
  const languages=hljs.listLanguages().sort((a,b)=>label(a).localeCompare(label(b)));
  function language(pre){
    for(const n of [pre,pre.querySelector('code')]){
      if(!n)continue;
      const tag=n.dataset.language||n.getAttribute('lang')||n.className.match(/(?:^|\s)(?:language|lang|highlight)-([^\s]+)/i)?.[1]||'';
      if(/(?:^|\s)(?:nohighlight|no-highlight)(?:\s|$)/i.test(n.className))return 'plaintext';
      if(!tag)continue;
      const alias=({'c++':'cpp','c#':'csharp','sh':'bash',ps1:'powershell'})[tag.toLowerCase()]||tag;
      const found=hljs.getLanguage(alias);
      if(found)return languages.find(name=>hljs.getLanguage(name)===found);
    }
    return 'auto';
  }
  function text(pre){
    const copy=pre.cloneNode(true);
    for(const br of copy.querySelectorAll('br'))br.replaceWith('\n');
    for(const row of copy.querySelectorAll('div,li,p'))if(row.nextSibling)row.append('\n');
    return copy.textContent;
  }
  function paint(pre,value,lang){
    const result=lang==='auto'?hljs.highlightAuto(value,['javascript','typescript','python','powershell','bash','c','cpp','csharp','go','rust','java','xml','css','sql','json','yaml','diff','ruby','php','x86asm']):
      hljs.highlight(value,{language:lang,ignoreIllegals:true});
    const code=document.createElement('code');
    code.className='hljs';
    code.innerHTML=result.value;
    pre.replaceChildren(code);
    pre.dataset.syntax=label(result.language||'plaintext');
  }
  function render(root,editable=false){
    for(const pre of root.querySelectorAll('pre:not([role="img"]):not(.scribe)')){
      if(originals.has(pre)||pre.querySelector('img,figure,table,[data-missing]'))continue;
      const orig=pre.cloneNode(true);
      originals.set(pre,orig);
      paint(pre,text(orig),language(orig));
      if(editable){
        pre.contentEditable='false';
        pre.title='Edit code block';
        pre.tabIndex=0;
        pre.setAttribute('role','button');
      }
    }
  }
  async function copyText(code,value){
    try{
      await navigator.clipboard.writeText(value);
      return true;
    }catch{
      // Some browsers disallow the async clipboard for local files.
      const focused=document.activeElement;
      const field=document.createElement('textarea');
      field.value=value;
      field.readOnly=true;
      field.style.cssText='position:fixed;left:-10000px;top:0;opacity:0';
      document.body.append(field);
      field.select();
      try{
        if(document.execCommand('copy'))return true;
      }catch{}finally{
        field.remove();
        focused?.focus({preventScroll:true});
      }
      // Leave just the code selected for manual copying.
      getSelection().selectAllChildren(code);
      return false;
    }
  }
  function renderPublished(root){
    render(root);
    for(const pre of root.querySelectorAll('pre[data-syntax]')){
      if(!originals.has(pre)||pre.parentElement.classList.contains('code-listing'))continue;
      const listing=document.createElement('div');
      listing.className='code-listing';
      const bar=document.createElement('div');
      bar.className='code-bar';
      const lang=document.createElement('span');
      lang.textContent=pre.dataset.syntax;
      const button=document.createElement('button');
      button.type='button';
      button.className='copy-code';
      button.setAttribute('aria-label','Copy '+pre.dataset.syntax+' code to clipboard');
      button.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20"><rect x="7" y="7" width="10" height="11" rx="1.5"/><path d="M4.5 13H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 2h7.5A1.5 1.5 0 0 1 13 3.5V5"/></svg>';
      const status=document.createElement('span');
      status.setAttribute('role','status');
      status.textContent='Copy';
      button.append(status);
      let reset;
      button.onclick=async()=>{
        const ok=await copyText(pre.querySelector('code'),text(originals.get(pre)));
        clearTimeout(reset);
        status.textContent=ok?'Copied!':(/Mac/i.test(navigator.platform)?'Press ⌘C':'Press Ctrl+C');
        reset=setTimeout(()=>{status.textContent='Copy';},ok?1800:5000);
      };
      bar.append(lang,button);
      pre.before(listing);
      listing.append(bar,pre);
    }
  }
  function serialize(root){
    const clone=root.cloneNode(true);
    const blocks=root.querySelectorAll('pre');
    clone.querySelectorAll('pre').forEach((pre,i)=>{
      const orig=originals.get(blocks[i]);
      if(orig)pre.replaceWith(orig.cloneNode(true));
    });
    return clone.innerHTML;
  }
  function original(pre){return originals.get(pre)||pre;}
  return {render,renderPublished,serialize,language,text,paint,original,languages,label};
})();
