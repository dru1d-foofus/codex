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
  function render(root,editable=false,beforeWidth=50){
    for(const block of root.querySelectorAll('div.code-comparison')){
      if(originals.has(block)||block.children.length!==2||!Array.from(block.children).every(n=>n.matches('pre')))continue;
      if(block.querySelector('img,figure,table,[data-missing]'))continue;
      originals.set(block,block.cloneNode(true));
      renderComparison(block,editable,beforeWidth);
    }
    for(const pre of root.querySelectorAll('pre:not([role="img"]):not(.scribe)')){
      if(originals.has(pre)||pre.closest('[data-comparison]')||pre.querySelector('img,figure,table,[data-missing]'))continue;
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
      if(code)getSelection().selectAllChildren(code);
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
      const button=copyButton('Copy '+pre.dataset.syntax+' code to clipboard',text(originals.get(pre)),pre.querySelector('code'));
      bar.append(lang,button,fullscreenButton(listing));
      pre.before(listing);
      listing.append(bar,pre);
    }
  }
  function fullscreenButton(block){
    const button=document.createElement('button');
    button.type='button';
    button.className='code-fullscreen';
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path/></svg>';
    const icon=button.querySelector('path');
    let overlay,spacer;
    function update(open){
      button.title=open?'Exit full screen':'Full screen';
      button.setAttribute('aria-label',button.title);
      icon.setAttribute('d',open?'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
      if(!open){
        spacer?.remove();
        spacer=null;
      }
      if(button.isConnected)button.focus({preventScroll:true});
    }
    block.onfullscreenchange=()=>update(document.fullscreenElement===block);
    button.onclick=async()=>{
      if(overlay){overlay.close();return;}
      if(document.fullscreenElement===block){await document.exitFullscreen();return;}
      if(spacer)return;
      // Keep the article's height stable while the listing is in the top layer.
      spacer=document.createElement('div');
      const style=getComputedStyle(block);
      spacer.style.height=block.offsetHeight+'px';
      spacer.style.marginBlock=style.marginBlock;
      block.before(spacer);
      if(document.fullscreenEnabled && block.requestFullscreen){
        try{await block.requestFullscreen();return;}catch{/* Use a viewport dialog below. */}
      }
      // In browsers without element fullscreen, move the same controls into
      // a modal so copying, the split position and keyboard focus still work.
      if(!block.isConnected){update(false);return;}
      overlay=document.createElement('dialog');
      overlay.className='code-screen';
      overlay.setAttribute('aria-label',block.hasAttribute('data-comparison')?'Code comparison':'Code block');
      block.before(overlay);
      overlay.append(block);
      overlay.onclose=()=>{
        overlay.replaceWith(block);
        overlay=null;
        update(false);
      };
      overlay.showModal();
      update(true);
    };
    update(false);
    return button;
  }
  function copyButton(description,value,code){
    const button=document.createElement('button');
    button.type='button';
    button.className='copy-code';
    button.setAttribute('aria-label',description);
    button.title=description;
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20"><rect x="7" y="7" width="10" height="11" rx="1.5"/><path d="M4.5 13H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 2h7.5A1.5 1.5 0 0 1 13 3.5V5"/></svg>';
    const status=document.createElement('span');
    status.setAttribute('role','status');
    status.textContent='Copy';
    button.append(status);
    let reset;
    button.onclick=async()=>{
      const ok=await copyText(code,value);
      if(!code){
        const manual=button.closest('[data-comparison]').querySelector('textarea');
        manual.hidden=ok;
        if(!ok){
          manual.value=value;
          manual.focus();
          manual.select();
        }
      }
      clearTimeout(reset);
      button.classList.toggle('copied',ok);
      status.textContent=ok?'Copied!':(/Mac/i.test(navigator.platform)?'Press ⌘C':'Press Ctrl+C');
      reset=setTimeout(()=>{button.classList.remove('copied');status.textContent='Copy';},ok?1800:5000);
    };
    return button;
  }
  function makeBlock(before,lang,after){
    function listing(value){
      const pre=document.createElement('pre');
      const code=document.createElement('code');
      code.textContent=value;
      if(lang!=='auto'){
        pre.dataset.language=lang;
        code.className='language-'+lang;
      }
      pre.append(code);
      return pre;
    }
    if(after===undefined)return listing(before);
    const block=document.createElement('div');
    block.className='code-comparison';
    block.append(listing(before),listing(after));
    return block;
  }

  // Hirschberg's longest common subsequence keeps memory linear in the
  // number of lines. Pair replacements in each gap between matching lines.
  function alignLines(left,right){
    const pairs=[];
    function lengths(a,b){
      const row=new Uint32Array(b.length+1);
      for(const line of a){
        let diagonal=0;
        for(let i=0;i<b.length;i++){
          const above=row[i+1];
          row[i+1]=line===b[i]?diagonal+1:Math.max(row[i],above);
          diagonal=above;
        }
      }
      return row;
    }
    function match(i,end,j,stop){
      while(i<end && j<stop && left[i]===right[j])pairs.push([i++,j++]);
      let tail=0;
      while(i<end && j<stop && left[end-1]===right[stop-1]){end--;stop--;tail++;}
      if(i<end && j<stop){
        if(end-i===1){
          const found=right.indexOf(left[i],j);
          if(found!==-1 && found<stop)pairs.push([i,found]);
        }else{
          const mid=(i+end)>>1;
          const b=right.slice(j,stop);
          const prefix=lengths(left.slice(i,mid),b);
          const suffix=lengths(left.slice(mid,end).reverse(),b.reverse());
          let split=0,best=0;
          for(let k=0;k<=b.length;k++){
            const score=prefix[k]+suffix[b.length-k];
            if(score>best){best=score;split=k;}
          }
          if(best){
            match(i,mid,j,j+split);
            match(mid,end,j+split,stop);
          }
        }
      }
      for(let k=0;k<tail;k++)pairs.push([end+k,stop+k]);
    }
    match(0,left.length,0,right.length);
    const rows=[];
    let i=0,j=0;
    pairs.push([left.length,right.length]);
    for(const [a,b] of pairs){
      while(i<a || j<b)rows.push([i<a?i++:null,j<b?j++:null,true]);
      if(i<left.length)rows.push([i++,j++,false]);
    }
    return rows;
  }

  // Highlight the complete source first so multiline strings and comments
  // retain their colors across line breaks and alignment gaps.
  function highlightedLines(pre,source){
    paint(pre,source,language(pre));
    const code=pre.firstChild;
    const lines=[document.createDocumentFragment()];
    const walker=document.createTreeWalker(code,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      node.data.split('\n').forEach((part,i)=>{
        if(i)lines.push(document.createDocumentFragment());
        if(!part)return;
        let token=document.createTextNode(part);
        for(let span=node.parentNode;span!==code;span=span.parentNode){
          const copy=span.cloneNode(false);
          copy.append(token);
          token=copy;
        }
        lines.at(-1).append(token);
      });
    }
    return lines;
  }
  function renderComparison(block,editable,beforeWidth){
    const panes=Array.from(block.children);
    const sources=panes.map(text);
    // A final newline terminates the last row. It isn't an extra blank row.
    const rows=alignLines(...sources.map(s=>s?s.replace(/\n$/,'').split('\n'):[]));
    block.dataset.comparison='';
    const bar=document.createElement('div');
    bar.className='diff-bar';
    const split=document.createElement('div');
    split.className='diff-split';
    const counts=[0,0];
    panes.forEach((pre,side)=>{
      const lines=highlightedLines(pre,sources[side]);
      pre.className='diff-pane';
      pre.removeAttribute('data-syntax');
      pre.setAttribute('aria-label',side?'After':'Before');
      const code=pre.firstChild;
      code.replaceChildren();
      for(const row of rows){
        const line=document.createElement('span');
        const index=row[side];
        line.className='diff-row';
        if(index===null)line.classList.add('diff-gap');
        else{
          line.dataset.line=index+1;
          if(row[2]){
            line.classList.add(side?'added':'removed');
            counts[side]++;
          }
          line.append(lines[index]);
        }
        code.append(line);
      }
      split.append(pre);
    });
    block.replaceChildren(bar,split);
    if(editable){
      block.contentEditable='false';
      block.title='Edit code diff';
      block.tabIndex=0;
      block.setAttribute('role','button');
      bar.textContent='Before −'+counts[0]+'  /  After +'+counts[1]+'  ·  Edit diff';
      return;
    }
    const manual=document.createElement('textarea');
    manual.readOnly=manual.hidden=true;
    manual.setAttribute('aria-label','Select and copy code manually');
    block.append(manual);
    const divider=document.createElement('div');
    divider.className='diff-divider';
    divider.tabIndex=0;
    divider.setAttribute('role','slider');
    divider.setAttribute('aria-label','Before pane width');
    divider.setAttribute('aria-valuemin','0');
    divider.setAttribute('aria-valuemax','100');
    divider.title='Drag to resize · Double-click to center';
    divider.innerHTML='<span aria-hidden="true">↔</span>';
    split.append(divider);
    const presets=[100,50,0].map((value,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=['Before','Both','After'][i];
      if(i!==1){
        const count=document.createElement('span');
        count.textContent=(i?' +':' −')+counts[i===2?1:0];
        button.append(count);
      }
      button.onclick=()=>resize(value);
      return button;
    });
    bar.append(copyButton('Copy before code',sources[0]),...presets,copyButton('Copy after code',sources[1]),fullscreenButton(block));
    let width;
    function resize(percent){
      width=Math.min(100,Math.max(0,Math.round(percent)));
      split.style.setProperty('--before',width+'%');
      panes[0].hidden=width===0;
      panes[1].hidden=width===100;
      divider.setAttribute('aria-valuenow',width);
      divider.setAttribute('aria-valuetext',width+'% before, '+(100-width)+'% after');
      presets.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===(width===100?0:width===0?2:1))));
    }
    divider.onpointerdown=e=>{
      if(e.button!==0)return;
      divider.setPointerCapture(e.pointerId);
      divider.focus({preventScroll:true});
    };
    divider.onpointermove=e=>{
      if(!divider.hasPointerCapture(e.pointerId))return;
      const box=split.getBoundingClientRect();
      resize(100*(e.clientX-box.left)/split.clientWidth);
    };
    divider.ondblclick=()=>resize(50);
    divider.onkeydown=e=>{
      const step=e.shiftKey?10:5;
      const values={ArrowLeft:width-step,ArrowDown:width-step,ArrowRight:width+step,ArrowUp:width+step,Home:0,End:100,Enter:50};
      if(!Object.hasOwn(values,e.key))return;
      e.preventDefault();
      resize(values[e.key]);
    };
    resize(beforeWidth);
  }
  function serialize(root){
    const clone=root.cloneNode(true);
    const blocks=root.querySelectorAll('pre,div.code-comparison');
    clone.querySelectorAll('pre,div.code-comparison').forEach((pre,i)=>{
      const orig=originals.get(blocks[i]);
      if(orig)pre.replaceWith(orig.cloneNode(true));
    });
    return clone.innerHTML;
  }
  function original(pre){return originals.get(pre)||pre;}
  return {render,renderPublished,serialize,language,text,paint,original,languages,label,makeBlock};
})();
