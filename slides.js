'use strict';

// Enhance the original source link without changing the saved entry.
function addTalkSlides(root){
  for(const link of root.querySelectorAll('.prose > .source > a')){
    if(!/\b(slides?|slide ?deck|presentation|deck)\b/i.test(link.textContent))continue;
    let url;
    try{url=new URL(link.href);}catch{continue;}
    if(url.protocol!=='https:' || !/\.pdf$/i.test(url.pathname))continue;
    if(url.hostname==='github.com'){
      const blob=url.pathname.match(/^\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/);
      if(!blob)continue;
      url=new URL('https://raw.githubusercontent.com/'+blob[1]+'/'+blob[2]);
    }
    const deck=document.createElement('talk-slides');
    deck.url=url.href;
    link.replaceWith(deck);
    link.target='_blank';
    link.rel='noopener noreferrer';
    deck.querySelector('.deck-head').append(link);
  }
}

let pdfReady;
function loadPDFReader(){
  if(!pdfReady){
    const worker=new URL('assets/pdf.worker.min.js',document.baseURI).href;
    const script=src=>new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.onload=resolve;
      tag.onerror=reject;
      tag.src=src;
      document.head.append(tag);
    });
    // Local file previews cannot start a module worker. PDF.js can run
    // the same worker code on the main thread in that case.
    pdfReady=Promise.all([
      script('assets/pdf.min.js'),
      location.protocol==='file:' && script(worker)
    ]).then(()=>{
      const pdf=globalThis.pdfjsLib;
      pdf.GlobalWorkerOptions.workerSrc=worker;
      return pdf;
    }).catch(error=>{pdfReady=null;throw error;});
  }
  return pdfReady;
}

customElements.define('talk-slides',class extends HTMLElement {
  connectedCallback(){
    this.innerHTML=`
      <div class="deck-head">
        <button type="button" class="deck-toggle" aria-expanded="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 3h20M4 3v13h16V3M12 16v5m-4 0h8M10 7l5 2.5-5 2.5Z"/></svg>
          <span>View slides</span>
        </button>
      </div>
      <div class="deck-stage" role="group" aria-label="Presentation slides" hidden>
        <canvas role="img" hidden></canvas>
        <div class="deck-controls">
          <button type="button" aria-label="Previous slide" aria-keyshortcuts="ArrowLeft" hidden>←</button>
          <span role="status"></span>
          <button type="button" aria-label="Next slide" aria-keyshortcuts="ArrowRight" hidden>→</button>
          <button type="button" aria-label="Full screen" hidden>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>
          </button>
        </div>
      </div>`;
    this.toggle=this.querySelector('.deck-toggle');
    this.stage=this.querySelector('.deck-stage');
    this.canvas=this.querySelector('canvas');
    this.status=this.querySelector('[role=status]');
    [this.prev,this.next,this.full]=this.querySelectorAll('.deck-controls button');
    this.toggle.onclick=()=>this.active?this.close():this.open();
    this.prev.onclick=()=>this.draw(this.number-1);
    this.next.onclick=()=>this.draw(this.number+1);
    this.full.onclick=async()=>{
      try{
        if(document.fullscreenElement===this.stage)await document.exitFullscreen();
        else await this.stage.requestFullscreen();
      }catch{this.full.hidden=true;}
    };
    this.stage.onfullscreenchange=()=>{
      const expanded=document.fullscreenElement===this.stage;
      this.full.setAttribute('aria-label',expanded?'Exit full screen':'Full screen');
      if(expanded)this.full.focus();
    };
    this.onkeydown=event=>{
      if(!this.active || event.altKey || event.ctrlKey || event.metaKey)return;
      if(event.key==='ArrowRight')this.next.click();
      else if(event.key==='ArrowLeft')this.prev.click();
      else return;
      event.preventDefault();
    };
  }
  disconnectedCallback(){this.close();}
  close(message=''){
    this.active=null;
    this.task?.destroy().catch(()=>{});
    this.task=this.doc=null;
    this.canvas.width=0;
    this.canvas.hidden=this.prev.hidden=this.next.hidden=this.full.hidden=true;
    this.toggle.setAttribute('aria-expanded','false');
    this.toggle.querySelector('span').textContent=message?'Retry':'View slides';
    this.stage.hidden=!message;
    this.status.textContent=message;
  }
  async open(){
    const active=this.active={};
    this.stage.hidden=false;
    this.toggle.setAttribute('aria-expanded','true');
    this.toggle.querySelector('span').textContent='Hide slides';
    this.status.textContent='Loading slides…';
    try{
      const pdf=await loadPDFReader();
      if(this.active!==active)return;
      const task=this.task=pdf.getDocument({url:this.url,disableStream:true,disableAutoFetch:true,rangeChunkSize:524288});
      task.onProgress=({loaded,total})=>{
        if(this.active===active && !this.doc && total)
          this.status.textContent='Loading slides… '+Math.min(100,Math.floor(100*loaded/total))+'%';
      };
      const doc=await task.promise;
      if(this.active!==active)return;
      this.doc=doc;
      this.draw(1);
    }catch{
      if(this.active===active)this.close('Couldn’t load slides. Try the original link above.');
    }
  }
  async draw(number){
    const active=this.active;
    if(!active || active.drawing || !this.doc || number<1 || number>this.doc.numPages)return;
    // Native disabled would drop keyboard focus during each page turn.
    active.drawing=true;
    this.prev.setAttribute('aria-disabled','true');
    this.next.setAttribute('aria-disabled','true');
    this.status.textContent='Loading slide '+number+'…';
    try{
      const page=await this.doc.getPage(number);
      if(this.active!==active)return;
      const size=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:1920/Math.max(size.width,size.height)});
      this.canvas.width=Math.round(viewport.width);
      this.canvas.height=Math.round(viewport.height);
      await page.render({canvas:this.canvas,viewport}).promise;
      if(this.active!==active)return;
      page.cleanup();
      this.number=number;
      this.status.textContent='Slide '+number+' / '+this.doc.numPages;
      this.canvas.setAttribute('aria-label',this.status.textContent);
      this.canvas.hidden=false;
      this.prev.hidden=this.next.hidden=this.doc.numPages===1;
      active.drawing=false;
      this.prev.setAttribute('aria-disabled',String(number===1));
      this.next.setAttribute('aria-disabled',String(number===this.doc.numPages));
      this.full.hidden=!document.fullscreenEnabled;
    }catch{
      if(this.active===active)this.close('Couldn’t display this slide. Try the original link above.');
    }
  }
});
