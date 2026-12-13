// Original 32-pixel scenery and inventory art. All coordinates are in pixels.
// Sprites are drawn once, then reused as standalone SVGs on the board and in menus.
const Tiles = (() => {
  const N = 32, ink = '#242135', paper = '#fff7d8', white = '#fffeef';
  const mist = '#cfdeea', steel = '#62718c', navy = '#36425e';
  const lemon = '#ffdd64', orange = '#ee8a37', red = '#cb4146', wine = '#7c354c';
  const mint = '#78f8bb', teal = '#329b99';
  let pixels;

  // The small drawing kit snaps polygons and lines to whole pixels.
  function box(c,x,y,w=1,h=1) {
    for (let i=Math.max(0,y); i<Math.min(N,y+h); i++)
      pixels[i].fill(c,Math.max(0,x),Math.max(0,Math.min(N,x+w)));
  }
  function dot(c,...points) {
    for(let i=0;i<points.length;i+=2) box(c,points[i],points[i+1]);
  }
  function line(c,x,y,u,v,width=1) {
    const n = Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++)
      box(c, Math.round(x+(u-x)*i/n), Math.round(y+(v-y)*i/n),width,width);
  }
  function shape(c,...p) {
    for(let y=0;y<N;y++){
      const hits=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const v=p[i+1], w=p[j+1];
        if((v>y)!==(w>y)) hits.push(Math.round(p[i]+(y+.5-v)*(p[j]-p[i])/(w-v)));
      }
      hits.sort((a,b)=>a-b);
      for(let h=1;h<hits.length;h+=2) box(c,hits[h-1],y,hits[h]-hits[h-1]);
    }
  }
  function slab(c,x,y,w,h,r=1) {
    box(c,x+r,y,w-r*2,h);
    box(c,x,y+r,w,h-r*2);
  }
  function oval(c,x,y,w,h){
    for(let i=0;i<h;i++){
      const q = Math.round(.5*w*(1-Math.sqrt(1-((i+.5)*2/h-1)**2)));
      box(c,x+q,y+i,w-2*q);
    }
  }
  function stroke(c) {
    const src=pixels.map(row=>row.slice());
    for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
      if(src[y][x]) continue;
      if(src[y][x-1]||src[y][x+1]||src[y-1]?.[x]||src[y+1]?.[x]) box(c,x,y);
    }
  }
  // Merge runs of the same colour so a whole sprite uses just a few SVG paths.
  function svg(draw,kind) {
    pixels=Array.from({length:N},()=>Array(N).fill(null));
    draw();
    if(kind) stroke(ink);
    if(kind==='item') stroke('#fff6b7');
    const paths=new Map(), cells=new Map();
    for(let y=0;y<N;y++) for(let x=0;x<N;){
      const c=pixels[y][x];
      if(!c) { x++; continue; }
      let end=x+1;
      while(end<N&&pixels[y][end]===c) end++;
      const key=c+'-'+x+'-'+end, above=cells.get(key);
      if(above && above[1]+above[3]===y) above[3]++;
      else {
        const run=[x,y,end-x,1];
        cells.set(key,run);
        if(!paths.has(c)) paths.set(c,[]);
        paths.get(c).push(run);
      }
      x=end;
    }
    let result='<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 32 32" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">';
    if(kind==='prop') result+='<path fill="#221935" opacity=".24" d="M5 25h22v1h3v3h-3v1H5v-1H2v-3h3z"/>';
    for(const [c,runs] of paths){
      const d=runs.map(([x,y,w,h])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z').join('');
      result+='<path fill="'+c+'" d="'+d+'"/>';
    }
    return result+'</svg>';
  }

  // Woven runners cross the two reading areas in the 10 × 10 library.
  function carpet(col,row){
    box('#b26352',0,0,32,32);
    for(let i=0;i<4;i++){
      for(let j=0;j<4;j++){
        const x=i*8+3,y=j*8+3;
        dot('#bd715a',x,y,x-1,y+1,x+1,y+1,x,y+2);
      }
    }
    const side=(a,vertical)=>{
      const edge=(d,c,w)=>vertical?box(c,a?32-d-w:d,0,w,32):box(c,0,a?32-d-w:d,32,w);
      edge(0,'#834451',1); edge(1,'#e6a262',2); edge(4,'#d38d5c',1);
    };
    if(col!==1) side(col===2,true);
    if(row!==1) side(row===2,false);
  }

  // The same square always gets the same little scuffs, grain or pebbles.
  function floor(k,z){
    const x=3+z*11%21,y=4+z*5%19;
    if(k===0){
      const sand=['#e9bd78','#eac07c','#edc47f','#e8bb75'][z%4];
      box(sand,0,0,N,N);
      box('#dea967',x,y,4); box('#f7d594',x+2,y-1,3);
      box('#f5cf8f',27-x,30-y,3); box('#dca563',30-x,29-y,2);
      dot('#dca563',x-2,y+2,5+x,23-y,22-x,18);
      if(z%4===0) {
        box('#d39b59',x,y+2,6); box('#d39b59',x+1,y,4,2);
        box('#ffdf9e',x+1,y,3); box('#efc781',x+1,y+1,4);
      }
      if(z===3||z===8||z===14){
        const a=z===3?4:21,b=z===8?6:24;
        line('#aa9d4e',a,b,a+2,b+2); line('#aa9d4e',a+5,b-1,a+3,b+2);
        box('#c6af55',a+2,b-2,1,4); box('#d9a35e',a+1,b+3,5);
        dot('#fff0ac',a-2,b+2,a+6,b+1);
      }
    } else if(k===1){
      const wood=['#c88c62','#cd9266','#d59766','#cf9164'];
      for(let t=0;t<4;t++){
        const a=(t*5+z*9)%23+2,b=t*8;
        box(wood[(t*3+z)%4],0,b,32,8);
        box('#e0a678',0,b,32); box('#b57b58',0,b+7,32);
        box('#bd815b',a,b+4,5); box('#e6a972',a-2,b+3,8);
        if(t===z%4) box('#ac7457',a+3,b,1,7);
      }
    } else {
      const [base,lit,dark,fleck]=[
        ['#d5c7ab','#e7dac0','#b7afa0','#cbbea6'],
        ['#b8838d','#d39791','#996f82','#ae7b8b'],
        ['#547a88','#688c97','#425f75','#5c8291']
      ][k-2];
      box(base,0,0,32,32); box(lit,0,0,32); box(lit,0,0,1,32);
      box(dark,0,31,32); box(dark,31,0,1,32);
      box(fleck,x,y,4); box(fleck,24-x,28-y,3);
      if(k===3){
        shape('#c88a89',1,1,15,1,1,15); shape('#bf878d',17,1,21,1,1,21,1,17);
        box('#805f79',1,1,2,2); box('#e1a16d',1,1);
      }
      if(k===4 && z%4===1){
        for(let i=0;i<3;i++) line(fleck,12+4*i,2,2,12+4*i,2);
      }
    }
  }

  // Morning on the hillside
  function grass(x,y){
    line('#336347',x,y-2,x+2,y); line('#336347',x+5,y-3,x+3,y);
    box('#71ac42',x+2,y-4,1,4); dot('#c8dc5e',x+2,y-4,x+5,y-3);
  }
  function crown(x,y,w,h,p){
    const [deep,mid,light,tip]=p;
    oval(deep,x,y,w,h);
    oval(mid,x,y,w-1,h-3);
    oval(light,x+1,y,w-4,Math.ceil(h/2));
    box(tip,x+3,y+1,Math.floor(w/3)); box(tip,x+2,y+2,2);
    box(mid,x+3,y+Math.floor(h/2)-2,2,2);
    box(light,x+w-5,y+Math.floor(h/2)+1,2);
    box(light,x+w-3,y+Math.floor(h/2),2);
    box(deep,x+w-4,y+h-5,2);
  }
  const leaves=['#20494a','#327b4b','#72aa42','#bad755'];
  const sunLeaves=['#28664a','#56a448','#94c943','#dfeb68'];
  function tree(){
    oval('#50753e',4,24,24,5); oval('#8baf43',4,23,22,4);
    shape('#522f32',10,16,22,16,20,23,21,25,24,27,18,27,16,29,13,27,8,28,12,24,12,20);
    shape('#935335',13,19,18,19,17,23,19,26,15,25,14,28,13,26,11,26,13,23);
    box('#ce8140',13,22,1,3); box('#542d2d',15,24,1,3);
    grass(5,27); grass(21,28);
    oval('#1a4544',3,6,26,17);
    crown(2,11,14,11,leaves); crown(17,10,13,12,leaves);
    crown(9,13,14,11,leaves); crown(13,4,15,12,leaves);
    crown(4,5,14,12,sunLeaves); crown(10,1,14,12,sunLeaves);
    dot('#fff192',7,9,8,7,14,3,20,6,5,14,12,16,24,12);
    dot('#194641',8,19,24,18,15,21,16,20,21,10);
  }
  function rock(){
    shape('#4f4b61',2,20,6,11,13,6,21,6,27,11,30,20,27,25,19,28,8,27,3,24);
    shape('#797588',2,20,6,11,13,6,21,6,27,11,27,17,23,21,20,25,9,25,4,22);
    shape('#a29a9c',3,19,7,10,13,6,21,6,25,10,20,16,18,23,9,23);
    shape('#d4c3ac',6,13,13,6,21,6,22,9,16,14,10,15);
    shape('#eedcc1',7,12,13,6,21,6,17,8,13,8);
    shape('#635d70',19,19,23,14,24,11,25,16,23,17,21,22);
    line('#716a78',12,14,14,17); line('#716a78',14,17,13,21);
    box('#ffedc7',10,10,3); box('#c3b8ab',7,18,2);
    oval('#686174',2,23,8,4); box('#b7aaa1',4,23,4);
    grass(23,27); grass(4,24);
  }
  function trunk(){
    line('#653534',16,15,20,6,4); line('#b96937',16,15,20,6,2);
    line('#613133',20,8,26,8,2); box('#ffc369',20,6,3);
    slab('#5b3332',2,11,27,15,3); slab('#91462e',2,11,27,12,3);
    slab('#ba6735',3,11,23,7,2); box('#e89245',5,12,17,2);
    box('#713b2d',7,16,15); box('#d67d38',3,19,21);
    box('#672f2b',9,21,9); box('#6e332c',14,13,3);
    oval('#68332d',17,11,13,15); oval('#fdc269',18,12,11,12);
    oval('#b76636',20,14,8,9); oval('#f5ac52',21,15,6,7);
    box('#b95d30',23,17,2,3); line('#733c2a',18,15,21,17);
    grass(5,27); grass(9,26);
    oval('#396946',10,7,7,4); box('#97bd48',10,7,4);
  }
  function bush(){
    oval('#346e4a',3,16,26,10); crown(1,13,13,12,leaves);
    crown(17,12,14,12,leaves); crown(8,9,14,15,sunLeaves);
    grass(6,26); grass(21,26);
    for(const [x,y] of [[6,19],[15,14],[23,18]]) {
      box('#b5363c',x,y,3,3); box('#ff773c',x,y,2,2); box(paper,x,y);
    }
  }
  function slope(){
    shape('#975937',2,22,12,10,24,6,30,9,30,16,19,25,7,27,2,25);
    shape('#c47c42',2,22,12,10,24,6,30,9,30,13,18,22,7,24);
    shape('#ecaa57',2,21,12,10,24,6,30,9,21,14,17,19,9,22);
    for(let i=0;i<3;i++){
      const x=7+6*i,y=21-5*i;
      line('#a86b3f',x,y,x+4,y-1); box('#f7cb73',x+1,y-2,4);
    }
    grass(4,17); grass(12,10); grass(24,20);
  }

  // Library furniture and books
  function spines(x,y,n,shift=0){
    const bindings=[['#cf5e46','#ff9c5a'],['#2f8586','#62b69a'],['#d0924e','#ffc760'],['#674467','#ae6d89'],['#4775a2','#79abcc']];
    for(let i=0;i<n;i++){
      const a=i*3+x,b=(i+shift)%5,h=6+[1,0,2,0,1][b];
      const [shade,light]=bindings[b];
      box(shade,a,y-h,3,h); box(light,a,y-h,2,h-1);
      box(shade,a,y-h+1,2); box(paper,a,y-3,2);
    }
  }
  function shelf(){
    box('#58313b',3,5,26,23); box('#3c2430',5,7,22,18);
    box('#935133',3,5,2,21); box('#ae6140',26,5,2,21);
    spines(6,15,5,3); spines(22,15,1);
    spines(6,25,2); spines(16,25,3,2);
    box('#ba7540',4,15,23,2); box('#ffc16b',4,15,23);
    box('#703836',2,26,28,3); box('#dc8743',2,26,28); box('#a25631',3,27,25);
    box('#763731',2,4,28,3); box('#d78747',2,4,28,2);
    box('#f1a652',3,3,26,2); box('#ffd383',4,2,24,2);
    box('#ffe19b',3,5,12);
  }
  function volume(x,y,w,h,binding,light){
    slab(ink,x,y,w,h);
    box(binding,x+1,y+1,w-2,h-2);
    box(light,x+2,y+1,w-3);
    box(paper,x+5,y+2,w-6,h-4); box('#c69870',x+6,y+h-3,w-7);
    box(lemon,x+2,y+3,2); box(ink,x+4,y+1,1,h-2);
  }
  function books(){
    volume(4,20,24,8,'#a44340','#f57b4f');
    volume(3,14,21,7,'#478990','#79c99a');
    volume(8,8,21,7,'#784777','#c88895');
    shape('#ba665c',9,9,12,5,27,5,28,9); box('#ec9a73',12,5,15);
    box('#fbbb76',16,6,6,2); box(red,20,10,3,5);
    line('#d57e55',20,10,20,14);
  }
  function stairs(){
    for(let i=0;i<4;i++){
      const x=6-i,y=5+5*i,w=20+i*2;
      box('#644852',x,y,w,7); box('#a67457',x,y,w,5);
      box('#f0bb76',x,y,w,3); box('#ffdc95',x,y+2,w);
      box('#835255',x+2,y+4,1,2);
    }
    for(const x of [2,28]){
      box('#50333b',x,15,2,13); box('#ce8851',x,16,1,9);
      box('#50333b',x<5?5:25,3,2,7);
      line('#763f33',x,14,x<5?5:25,2,2);
      line('#ffc461',x,14,x<5?5:25,2);
    }
  }
  function divider(){
    box('#3c3346',4,22,24,4); box('#513641',6,24,2,4); box('#513641',24,24,2,4);
    box('#854437',3,6,26,17); box('#d59455',4,6,24,16); box('#673739',5,7,22,14);
    for(let i=0;i<5;i++){
      const x=6+i*4;
      box('#a15839',x,8,3,12); box('#db8545',x,8,1,12);
    }
    box('#733536',2,4,28,3); box('#fbb65e',2,4,28);
    box('#df8747',4,22,24);
    box('#592f38',8,9,16,10); box('#eebf74',9,10,14,8);
    box('#894639',11,12,10); box('#894639',13,15,6);
  }

  // Seminar room
  function leg(x,y,h){
    box(ink,x,y,3,h); box(steel,x,y,2,h-2); box(mist,x,y,1,h-2);
  }
  function desk(){
    leg(4,15,13); leg(25,15,13); leg(7,12,10); leg(22,12,10);
    box('#67414a',4,15,24,6); box('#a86641',5,17,22,3);
    slab('#562f33',2,10,28,8); slab('#ac683d',2,9,28,7);
    shape('#e39e57',2,12,5,5,27,5,30,12,30,14,2,14);
    box('#ffd889',3,13,26); box('#ffe399',5,5,22);
    box('#c17b4d',6,9,6); box('#ffc379',9,8,7);
    box(steel,16,7,8,5); box(white,16,7,8,4);
    box(teal,17,8,5); box(steel,17,9,4);
    line('#704354',7,11,12,10); dot(lemon,7,11);
  }
  function sheets(x,y,w,h){
    box(navy,x,y,w,h); box(mist,x+1,y+1,w-2,h-2);
    for(let i=1;i<6;i+=2) box('#8c99b1',x+2,y+h-i-1,w-3);
    box(white,x+1,y+1,w-3,h-6);
    box(steel,x+3,y+3,w-7); box('#a5bfd0',x+3,y+5,w-8); box('#a5bfd0',x+3,y+7,w-10);
    box('#9fb1cc',x+w-4,y+1,3,2); box(navy,x+w-4,y+3,3);
  }
  function papers(){
    sheets(10,4,17,15); sheets(2,8,16,16); sheets(12,12,17,16);
    box(orange,13,21,15,2); box(lemon,13,21,15);
    box(red,22,19,2,8); box('#ff8265',22,19,1,8);
    line(red,6,14,7,15); line(red,7,15,11,11);
  }
  function easel(){
    for(const x of [6,23]){leg(x,17,11); box(ink,x-2,27,7,2); box(steel,x-1,27,5);}
    box(navy,7,23,17,2); box(steel,8,23,15);
  }
  function whiteboard(){
    easel();
    slab(navy,2,3,28,19); box(steel,3,4,26,17); box(mist,3,3,26);
    box('#dce9ec',4,5,24,14); box(white,4,5,23,13);
    box(teal,6,7,10); box(teal,6,9,8);
    line(steel,6,12,12,12); box(steel,6,14,4);
    box('#b1ccd5',17,9,1,7); box('#b1ccd5',17,15,9);
    line(red,18,14,20,11); line(red,20,11,22,12); line(red,22,12,25,8);
    box(red,23,8,3); box(red,25,8,1,3);
    box(orange,7,19,4); box(teal,12,19,4);
  }
  function seat(x,y){
    leg(x+1,y+12,9);leg(x+10,y+12,9);
    box(navy,x+1,y+4,12,9);box('#678aac',x+3,y+6,8,6);
    slab(ink,x,y,14,9,2); slab('#375378',x+1,y+1,12,7);
    slab('#5987ac',x+1,y+1,12,5); box('#99c9da',x+2,y+1,10);
    box('#35537b',x+4,y+3,6,2);
    slab(ink,x,y+11,14,6); slab('#3f5274',x+1,y+12,12,4);
    box('#7cade0',x+1,y+12,12,2);
  }
  function chairs(){ seat(15,3); seat(2,8); }
  function partition(){
    box(navy,3,4,26,21); box(steel,3,4,26,2); box('#a4bbc7',4,4,24);
    box('#658ba8',5,6,22,17); box('#8fb5bb',6,6,20,16);
    shape('#a6c7c4',6,6,20,6,6,20); shape('#a6c7c4',11,22,26,7,26,11,15,22);
    box(steel,15,6,2,17);
    for(const x of [4,24]) {box(navy,x,24,4,4);box(steel,x-1,27,6);}
    box(steel,5,23,22); box(lemon,18,8,6,6); box(orange,18,13,6);
    box('#ad7254',19,9,4); box('#ad7254',19,11,3);
  }

  // Sunset exhibition hall
  function print(x,y,w,h){
    box('#452f59',x,y,w,h);
    box('#ea5970',x+1,y+1,w-2,h-2);
    oval('#ffbd42',x+4,y+2,8,8); box('#ffe379',x+6,y+4,4);
    const a=x+w-1,b=y+h-1;
    shape('#964370',x+1,b-4,x+6,b-9,x+9,b-6,a,b-11,a,b,x+1,b);
    shape('#523561',x+1,b-1,x+8,b-7,x+11,b-5,a,b-9,a,b,x+1,b);
    box(white,x+3,b-4,8); box('#ffad8c',x+3,b-2,6);
    dot(paper,a-3,y+4,a-5,y+6);
  }
  function panel(){
    box('#422b48',3,26,26,3); box('#876182',5,26,22);
    box('#53335b',5,3,22,23); box('#ca7d73',6,4,20,21);
    print(7,5,18,19); box('#ffa370',5,2,22,2);
    box('#ffdc92',6,2,20); box('#ffda91',7,24,18);
  }
  function pillar(){
    slab('#483852',5,21,22,7); slab('#a26977',5,21,22,5);
    box('#eba575',6,22,20); box('#68385e',8,6,16,18);
    box('#ad6681',9,6,13,18); box('#d48480',10,6,8,18);
    box('#ffa776',10,7,2,16); box('#edad95',15,11,1,6);
    box('#7c3e5c',8,7,16,3); box('#96566e',7,7,18,2);
    slab('#64355a',5,3,22,5); box('#dc806b',6,4,20,3);
    box('#ffdb8f',6,3,20); box('#ffac6f',7,2,18); box('#ffd48c',7,6,15);
  }
  function stand(){
    box('#663050',4,14,24,14); box('#aa4663',5,15,21,12);
    for(let i=0;i<4;i++) box('#da6263',6+i*5,18,3,8);
    box('#fa985f',4,17,24,3); box('#ffc766',4,18,24);
    slab('#5b3651',2,11,28,6); box('#e59468',3,11,26,4); box('#ffdf91',3,14,26);
    box('#692a4d',5,4,3,9); box('#692a4d',24,4,3,9);
    box('#9e395a',3,3,26,5);
    for(let i=0;i<5;i++){
      const c=i%2?paper:'#ff7855';
      slab(c,3+i*5,3,5,6); box(i%2?'#ffbf70':'#bd345a',4+i*5,8,3);
    }
    box('#ffd88c',4,2,24); box(lemon,11,11,10,3); box('#a75e52',12,12,8);
  }

  // Foam can silence a speaker and free the aisle.
  function speaker(){
    slab(ink,6,2,20,27,2); slab('#7d558a',7,3,18,24,2);
    box('#bf97bc',9,3,14); box('#432c59',8,6,16,20);
    oval(ink,12,5,8,7); oval(orange,13,6,6,5); oval(lemon,14,6,4,3);
    oval(ink,8,11,16,15); oval('#c04969',9,12,14,13);
    oval('#552344',11,14,10,9); oval(orange,13,16,6,5);
    box(lemon,14,16,4,2);
    for(const x of [2,28]){
      box(lemon,x,13,2,8); box(orange,x===2?4:26,11,2,2); box(orange,x===2?4:26,21,2,2);
    }
  }

  // Night platform
  function gate(){
    for(const x of [2,22]){
      slab(navy,x,4,8,24); box(steel,x+1,8,6,17); box(mist,x+1,5,6,4);
      box('#4ed4ee',x+2,6,4,2); box('#a5c9de',x+1,10,2,14);
    }
    slab(ink,5,11,22,11); box(wine,6,12,20,9); box(red,6,12,20,7);
    box('#ff8766',6,12,20);
    line(white,13,13,17,17,2); line(white,13,17,17,13,2);
  }
  function rail(){
    box(navy,2,6,28,21);box('#3b4b63',3,7,26,18);
    for(let x=4;x<28;x+=6) {
      box('#282e49',x,7,4,18);box('#58637e',x,7,3,17);box('#82889c',x,7,1,17);
    }
    for(let y of [9,20]){
      box(ink,1,y,30,5);box(steel,1,y,30,3);
      box(mist,1,y,30);box('#9ba3b3',1,y+1,30);
      for(let x=4;x<29;x+=6) box(navy,x,y+2,2);
    }
  }
  function sign(){
    leg(6,14,14); leg(23,14,14);
    box(steel,4,27,7); box(steel,21,27,7);
    slab(navy,2,6,28,16); box('#9aadbc',3,6,26);
    box('#212741',3,8,26,12); box('#e8374b',3,18,26,2);
    box('#ffdb4a',6,10,6,6); box('#533347',8,11,2,4);
    box(white,15,12,10,2); line(white,21,9,24,12,2); line(white,21,15,24,12,2);
  }
  function fence(){
    box(navy,3,8,26,16); box('#536c8a',4,9,24,14);
    for(let x=4;x<27;x+=4){box('#344861',x,8,2,15);box('#788e9e',x,8,1,15);}
    for(const x of [3,14,25]){leg(x,6,22);box('#eb6554',x,9,3,2);}
    for(const y of [6,19]){box(navy,2,y,28,4);box('#8fa2b3',2,y,28,2);box(mist,2,y,28);}
    box('#73efe1',3,6,10); box('#73efe1',18,6,10);
  }
  function caseBag(x,y,w,h,c,lit,trim){
    const mid=x+Math.floor(w/2);
    box(navy,mid-3,y-5,2,5); box(navy,mid+2,y-5,2,5);
    box(mist,mid-3,y-4,1,4); box(mist,mid+2,y-4,1,4);
    box(ink,mid-4,y-6,9,2); box(steel,mid-3,y-6,7);
    for(const a of [x+2,x+w-5]) {box(ink,a,y+h-1,3,3); box(steel,a+1,y+h);}
    slab(ink,x,y,w,h,2); slab(c,x+1,y+1,w-2,h-2,2);
    slab(lit,x+2,y+1,w-5,h-4); box(paper,x+3,y+1,w-7);
    for(let a=x+4;a<x+w-4;a+=4) box(c,a,y+4,2,h-9);
    box(trim,x+1,y+5,w-2,2); box(ink,mid-1,y+4,3,4); box(lemon,mid,y+5,1,2);
  }
  function luggage(){
    caseBag(3,10,15,17,'#335e97','#529dc8',navy);
    caseBag(16,13,13,14,'#943954','#db5e55',wine);
  }
  function commuter(x,y,hair,coat){
    box(ink,x+1,y+10,3,5); box(ink,x+6,y+10,3,5);
    slab(ink,x-1,y+5,12,8,2); slab(coat,x,y+6,10,6);
    box(mist,x+4,y+7,2,4);
    slab(ink,x,y,10,9,2); slab('#cd835e',x+1,y+1,8,7);
    box('#ffce9c',x+2,y+3,6,4); slab(hair,x+1,y,8,5);
    box(hair,x+1,y+3,2,3); box(hair,x+7,y+3,2,3); dot(ink,x+3,y+5,x+6,y+5);
  }
  function crowd(){
    commuter(4,6,'#765053','#4178a0'); commuter(18,4,'#313147','#c87251');
    commuter(11,14,'#78534e','#358b96');
  }

  // Shared interaction markers
  function exit(){
    slab('#123952',4,2,24,26,2);
    box('#10826b',5,3,22,24); box('#104746',8,6,16,21);
    box('#07585a',9,8,14,17); box('#109374',9,22,14,5); box('#23c790',9,24,14,3);
    box('#36e993',5,3,22,3); box('#bdffc0',6,3,20);
    for(const x of [5,24]){
      box('#26be96',x,4,3,23); box('#80ffab',x,5,2,21); box('#eeffe6',x,5,1,21);
    }
    box('#0d504c',3,26,26,4); box(mint,4,26,24,2);box(white,5,26,22);
    box('#139479',5,29,22); box('#aaffc4',9,24,14);
    for(let i=0;i<6;i++) box(mint,15-i,9+i,i*2+2,3);
    for(let i=0;i<6;i++) box(white,15-i,8+i,i*2+2,2);
    box(mint,13,14,6,7); box(white,14,13,4,7); box(white,13,20,6);
    for(const [x,y] of [[2,9],[29,20],[21,3]]){
      box(white,x-1,y,3);box(white,x,y-1,1,3);
    }
  }
  function barrier(){
    leg(5,7,20);leg(24,7,20); box(navy,3,26,7,2);box(navy,22,26,7,2);
    for(let y of [8,17]){
      box(ink,2,y,28,7); box(lemon,2,y,28,6);
      for(let x=3;x<28;x+=8) shape(red,x,y+6,x+4,y,x+8,y,x+4,y+6);
      box('#ffec8b',2,y,28); dot(ink,6,y+3,25,y+3);
    }
    oval(red,13,3,6,5);box(lemon,14,4,3,2);
  }
  function trap(){
    oval(wine,2,12,28,14);oval(orange,3,12,26,12);oval('#642f56',5,13,22,10);
    oval('#341f44',7,14,18,8);
    for(let x=8;x<24;x+=5){line('#c76265',x,15,x+5,20);line('#e98252',x,20,x+5,15);}
    box(ink,12,3,8,11);box(lemon,14,4,4,6); box(lemon,14,11,4,2);
  }

  // Portable items use a light outer rim so they remain recognisable above the scenery.
  function breakfast(){
    // A pineapple bun and a carton of tea peeking from a paper sack
    box(ink,18,6,8,12); box('#35a395',19,7,6,9);
    box(paper,19,6,6,2); box('#83ddbf',20,8,3,6); box(ink,21,3,2,3);
    box(red,22,3,1,3); box(red,23,3,3);
    oval(wine,5,5,15,15); oval(orange,6,6,13,13); oval(lemon,7,6,11,10);
    for(let a of [9,13]){
      line(orange,a,7,a+5,13); line(orange,a+3,7,a-2,13);
    }
    box(paper,10,7,4);
    shape('#904139',5,12,27,12,25,28,7,28);
    shape('#ffb64e',5,12,23,12,21,26,7,26);
    shape('#d9672e',23,12,27,12,25,26,21,26);
    box(ink,5,12,22); box('#ffdf72',6,13,20,2);
    oval(red,10,16,9,9); box(white,13,18,3,5); box(white,12,18,5,2);
    box(orange,8,16,1,8);box('#ffca62',23,15,1,8);
  }
  function stone(){
    shape('#484663',4,19,8,11,14,7,21,7,27,13,28,21,21,25,10,25,4,22);
    shape('#777a9a',4,19,8,11,14,7,21,7,26,13,24,19,18,23,10,23,5,21);
    shape('#949abb',4,19,8,11,14,7,20,7,20,14,15,21,9,21);
    shape('#d1dcde',8,12,14,7,20,7,22,10,18,14,12,14);
    box(white,14,8,5);box(white,11,10,3);
    box('#c3c9db',8,17,3); line('#4d526a',20,14,23,12);
    line('#4d526a',20,14,20,16);box(steel,10,19,2);
    box(white,24,4,1,5);box(white,22,6,5);
  }
  function branch(){
    line('#7e412a',4,24,22,6,4); line('#be692e',4,24,22,6,2);
    line('#f5a64e',5,23,21,7);
    line('#8e4d2e',12,17,10,7,3); line('#e6903d',12,17,10,7);
    line('#844025',14,17,24,16,3);line('#d47938',15,17,25,16);
    oval('#fbca6e',4,24,3,3);
    shape('#246346',15,12,15,7,20,3,26,3,25,9,20,12);
    shape('#82c744',15,10,16,6,21,3,26,3,20,8);
    line('#f0ec75',18,6,21,4);
    shape('#63a837',8,12,4,8,4,4,9,5,12,9,12,12);
    box('#cded5f',5,5,3,2);
  }
  function book(){
    slab(wine,5,5,22,22,2); box('#e06a43',6,24,20,2);
    box(paper,9,20,16,5);box('#d2a679',10,22,15);
    slab('#8a253d',5,4,22,17); box('#d13743',9,4,17,15);
    box('#ff7e61',7,4,19); box('#fb6754',6,5,1,13);
    box(lemon,6,7,3,2); box(lemon,6,15,3,2);
    box(lemon,11,7,13,10); box('#a6223d',12,8,11,8);
    box(paper,14,10,7,2); box(paper,15,13,5);
    box(teal,18,21,4,7); box(mint,18,21,1,6);
  }
  function assignments(){
    sheets(4,9,21,18); sheets(7,5,21,19);
    box(teal,12,4,10,4);box('#74dfca',13,4,8);
    line(red,16,14,18,16,2); line(red,18,16,23,10,2);
  }
  function cart(){
    leg(5,8,17); leg(23,6,19);
    box('#435475',24,6,5,3);box(mist,24,6,5);
    spines(8,12,5); spines(8,22,5,2);
    for(const y of [12,22]){box(navy,4,y,22,3);box('#78cbd3',4,y,22);}
    for(const x of [6,19]){oval(ink,x,24,5,5);oval(mist,x+1,25,3,3);}
  }
  function draft(){
    sheets(5,5,22,22);
    box(teal,9,9,10,2); box(steel,9,12,14); box(steel,9,14,10);
    box('#d14744',5,17,22,4);box('#ff9072',5,17,22);
    box(red,19,5,3,22); box('#ff8265',19,5,1,22);
    box(wine,18,17,5,4);box(orange,19,18,3,2);
  }
  function markers(){
    for(const [x,y,u,c] of [[6,6,10,red],[13,3,14,teal],[22,5,17,'#5664d4']]){
      line(ink,x-1,y,u,15,5);line(paper,x,y,u+1,15,3);
      line(c,x,y,Math.floor(u+(x-u)*.75),y+4,3); box(white,x,y+1);
    }
    shape('#bd6326',6,14,26,14,23,28,9,28);
    shape('#ffba45',7,14,22,14,20,27,10,27);
    box(ink,5,13,22,4);box(lemon,5,14,22,2);
    line('#ffe47d',9,17,10,24,2);
    box(paper,13,19,7,5); box(orange,14,21,5);
  }
  function board(){
    easel();slab('#167476',4,5,24,16);
    box(mint,5,6,22,13);box(white,6,7,20,11);
    box(steel,8,9,9);box(steel,8,11,6);box(steel,8,13,4);
    line(teal,16,13,18,15,2);line(teal,18,15,22,9,2);
    box(red,8,18,5);
  }
  function foam(){
    slab('#393356',5,5,23,23); box('#64609e',5,5,20,20);
    for(let x=5;x<24;x+=7) for(let y=5;y<24;y+=7){
      box('#36355d',x,y,7,7);
      shape('#afa4e2',x,y+6,x,y,x+6,y,x+3,y+3);
      shape('#7368ae',x+3,y+3,x+6,y,x+6,y+6);
      box('#ebc2fe',x+2,y+2,2,2);
    }
  }
  function folder(){
    slab('#b5562f',4,6,23,20);box(orange,5,5,9,3);box(lemon,5,5,8);
    box(mist,6,8,19,9); box(white,7,9,18,7);box(steel,9,10,10);
    shape('#d37a1c',4,12,28,12,26,26,5,26);
    shape('#ffca31',5,12,28,12,26,24,5,24);
    box('#fff477',5,12,22,2);box(paper,8,16,11,5);box('#b16332',9,18,7);
    box(red,21,9,3,16);box('#ff8762',21,10,1,14);
  }
  function poster(){
    box('#ac612e',6,4,20,24);box(paper,6,4,19,23);
    box('#217299',7,5,17,21);box('#39c9cd',7,5,17,13);
    shape(white,9,14,11,10,22,8,18,17,15,14,13,16,13,13);
    line('#198aa8',13,13,19,10);
    box(white,10,20,11); box('#87fbff',10,22,8);
    box(lemon,4,3,24,3);box(orange,4,5,24);
    box(lemon,4,25,24,3);box(orange,4,27,24);
  }
  function carryon(){caseBag(6,10,20,17,'#bc4f1e','#ffac2e','#824051');}
  function bag(){
    oval('#b12553',9,3,14,17);oval(null,12,6,8,13);
    shape('#9b2348',6,10,25,10,28,27,4,27);
    shape('#f34868',6,10,22,10,24,26,5,26);
    box('#ff9581',6,10,18,2);box('#ff976f',7,13,1,10);
    shape(white,10,18,10,16,12,14,15,16,18,14,20,16,20,18,15,23);
    box('#fdb579',10,12,2,2);box('#fdb579',20,12,2,2);
  }
  function umbrella(){
    box(navy,15,3,2,22); box(ink,14,21,3,5); box(lemon,15,21,1,5);
    slab('#ed7038',9,24,8,5);box(lemon,10,22,2,5);box(lemon,11,26,5);
    box(null,12,23,2,3);
    shape('#2c4e9f',3,16,5,10,10,6,16,5,23,7,27,11,29,17,25,15,21,18,16,16,11,18,7,15,3,17);
    shape('#5c9afa',3,16,5,10,10,6,16,5,11,10,10,17,7,15);
    shape('#84e7ff',11,17,12,10,16,5,20,10,21,17,16,15);
    shape('#469fe2',16,5,20,10,21,17,16,15);
    line('#c1ffff',8,9,13,6);box(white,6,11,2);
  }

  const props={tree,rock,trunk,slope,bush,shelf,books,stairs,divider,desk,papers,
    whiteboard,chairs,partition,panel,pillar,stand,speaker,gate,rail,sign,fence,luggage,crowd,exit,barrier,trap};
  const icons=[[breakfast,stone,branch],[book,assignments,cart],
    [draft,markers,board],[foam,folder,poster],[carryon,bag,umbrella]];
  const cache=new Map();
  function render(key,draw,kind){
    if(!cache.has(key)) cache.set(key,svg(draw,kind));
    return cache.get(key);
  }
  return Object.freeze({
    ground(k,z=0){
      if(k===1) {
        const y=Math.floor(z/10), x=z%10;
        const col=x-(y<5?4:5), row=y-(y<5?1:6);
        if(col>=0&&col<3&&row>=0&&row<3)
          return render('rug'+col+row,()=>carpet(col,row));
      }
      const variant=(z*7+Math.floor(z/8)*3)%17;
      return render('floor'+k+'-'+variant,()=>floor(k,variant));
    },
    object(type){return props[type]?render(type,props[type],'prop'):'';},
    item(k,id){return icons[k]?.[id]?render('pick'+k+'-'+id,icons[k][id],'item'):'';}
  });
})();
