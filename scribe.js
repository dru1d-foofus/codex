// The scribe is a text drawing. Each strip starts at the middle and runs
// right. Mirror the strokes, then layer the skull, open folio and hands.
function scribe() {
  const width = 89, height = 37, axis = 44;
  const grid = Array.from({length:height},()=>Array(width).fill(null));
  function ink(x,y,c,tone) {
    if (grid[y] && x>=0 && x<width) grid[y][x] = {c,tone};
  }
  function line(x,y,row,tone) {
    [...row].forEach((c,i)=>ink(x+i,y,c,typeof tone==='function' ? tone(c,i) : tone));
  }
  const pair = {'/':'\\','\\':'/','<':'>','>':'<','(':')',')':'(','[':']',']':'[','{':'}','}':'{','`':"'", "'":'`'};
  function reflect(row) {
    return [...row].reverse().map(c=>pair[c]||c).join('');
  }
  function both(y,rows,tone) {
    rows.forEach((half,i)=>{
      const row = reflect(half.slice(1)) + half;
      line(axis-half.length+1,y+i,row,(c,n)=>tone(c,Math.abs(half.length-1-n),i));
    });
  }
  let seed=17;
  function random() { seed=seed*16807%2147483647;return seed/2147483647; }
  // Distant stars and a double halo, inscribed on the terminal cell grid.
  for(let n=0;n<145;n++)ink(Math.floor(random()*width),Math.floor(random()*30), " .:.'+*"[Math.floor(random()*7)],'dust');
  for(let y=0;y<33;y++) for(let x=0;x<width;x++){
    const dx=x-axis,dy=(y-16)*1.68,r=Math.hypot(dx,dy);
    const a=Math.atan2(dy,dx);
    if(Math.abs(r-25.5)<.54 || Math.abs(r-22.8)<.5) ink(x,y,Math.abs(dy)>21?'.':Math.abs(dy)<9?'|':dy*dx>0?'/':'\\','brass');
    if(r>26 && r<31 && Math.abs(Math.sin(a*32))<.14)ink(x,y,r>28?'.':'+','dust');
    if(Math.abs(r-24)<.9 && Math.abs(Math.sin(a*16))<.23)ink(x,y,'*','shine');
  }
  for(const [x,y] of [[10,8],[70,4],[78,14],[17,17],[38,1],[4,19],[84,7]]){
    line(x-2,y,'--+--','brass');
    ink(x,y-1,'|','brass'); ink(x,y+1,'|','brass'); ink(x,y,'*','shine');
  }
  const cloth=(c,n,y)=>'_|/\\-+^<>='.includes(c)?'edge':'#%&8'.includes(c)?'vermilion':":;.".includes(c)?'shade':'cloak';
  both(2,[
    "___",
    "===--.._",
    "#%%##+=-.`-.",
    "*+*##%##*=-. `.",
    "---=+*#%%%#*-. \\",
    "__ `-.:+*#%%#*: \\",
    "   `-. \\:*#%%#*;.\\",
    "      \\ \\:=*%%##+.\\",
    "       `.\\:+*%%#*: \\",
    "         \\|:+#%%#+. \\",
    "          \\ +*#%%#*:.\\",
    "           \\ +#%%##+. |",
    "            | *#%%#*:.|",
    "            | +#%%%#*:.\\",
    "            | *%%%#*+:.|",
    "            /+#%%##+:. |",
    "           /+*%%##+::./",
    "          |:*%%#*=:.-'\\",
    "         /+*%%*=:.-'+*.\\__",
    "        /+*##+:.-' .+%%#*: `--.._",
    "       /+#*=-'  .:-+*#%%#*+=:.   `-.",
    "      /+*-' .:-=#*:.  `*%%#*+=-.    \\",
    "     /-'.:-=*##%%#*=:.. `*%%##*+-. \\ \\",
    "   .'.:-+*#%%#*=:.. \\:.   `+*%%%#+:.\\ |",
    "  /-=*#%%##*=-:. .   |:.   |:*#%%#*:| \\",
    ".:++##%%#+=-..  /   /      /:+*%%#*+|  |",
    "##%%#*=:.     /   .:   .  |:-*%%#*=:\\  |",
    "%##+:.       /  .:::  /: / +#%%##+::|  /",
    "+-:.        /  .:;.  /  /:+####*=-.:|.'",
    "           /    .   | .:*%%##*=-..:/",
    "          /        /+*##***+=-:.-'"
  ],cloth);
  // Bone, hollow eyes and teeth
  const bone=c=>'@#%MW'.includes(c)?'bone':c==='o'?'eyes':":;,.".includes(c)?'umber':'vellum';
  const face=[
    "      .-======-.      ",
    "    .+#%@@@@@@%#=.    ",
    "   /#@@@%@@%#@@@%#\\   ",
    "  /%@@#%@@%:@@@@%#+\\  ",
    "  |@@@%@@@@#@%@@@%*|  ",
    "  |#@@%%%%#%#%%%%@#|  ",
    "  |%+`    \\#/    '+|  ",
    "  :#   o  :%:  o  #;  ",
    "  .%#.__.##^##.__.#:  ",
    "  |%@@%#@/   \\@##@%|  ",
    "   `-#@@%\\_ _/%@#-'   ",
    "     |#%#######%|     ",
    "     :#|H|H|H|H#;     ",
    "      \\#|H|H|H#/      ",
    "       `+###*+'       "
  ];
  face.forEach((row,i)=>line(axis-Math.floor(row.length/2)+row.search(/\S/),9+i,row.trim(),bone));
  // An open book, lettering and the hands at its edges
  both(24,[
    "                 __...---..__",
    "        __..---''  _..---.._ `-. ",
    " __..-''   __..--'' _ ._  _  `-.\\",
    "|" + "  _..---''   _ .  __   ._ ...  \\|",
    "|.'    __ _ .  _..__  := --    .\\|",
    "|  ---.  -~--  -=  .:=   _.  .--.|",
    "| ..   -  ___...  __..  _.  -.__ |",
    "|  .--   ._  .--'    ___..--''''-+",
    "|    ___...---'''''''__..---====='",
    "|.-''__..---=========---'''",
    "+==='''",
    "v"
  ],(c,n,y)=>n===0||y>=8?'brass':c==='|'||c==='\\'||c==='/'||c==='`'||y<3?'bone':'vellum');
  const hands=['  .--._',' /#%--.`.', ' |%%--._|', ' \\#%--._)', '  `+#+-' ];
  hands.forEach((row,i)=>{line(72,28+i,row,bone);line(width-72-row.length,28+i,reflect(row),bone)});
  return '<pre class="scribe" role="img" aria-label="ASCII art of a hooded skeletal scribe reading an open manuscript under a ring of stars">'+grid.map(row=>{
    let html='',last='';
    for(const cell of row){
      const {c,tone}=cell||{c:' ',tone:''};
      if(tone!==last && c!==' '){
        if(last)html+='</span>';
        if(tone)html+='<span class="'+tone+'">';
        last=tone;
      }
      html+=c==='&'?'&amp;':c==='<'?'&lt;':c;
    }
    return html+(last?'</span>':'');
  }).join('\n')+'</pre>';
}


