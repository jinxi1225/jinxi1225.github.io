const LEVELS = (function createLevels(){
const defs=[
["08:00","Mountain Escape","山道野猪","Wild Boar","forest",8,["Breakfast Bag","Stone","Branch"],["早餐袋","石块","树枝"],[["lure"],["clear","stun"],["clear","trap"]]],
["10:00","Deadline Is Coming","紧盯 Deadline 的助教","Deadline TA","library",10,["Heavy Book","Assignments","Library Cart"],["厚重书本","一沓作业","移动书推车"],[["clear","barrier"],["trap"],["clear","barrier"]]],
["13:00","Group Project Nightmare","甩锅划水组员","Free-riding Teammate","classroom",12,["Draft Papers","Marker Bucket","Whiteboard"],["草稿纸捆","马克笔桶","白板支架"],[["clear","hide"],["trap"],["clear","barrier"]]],
["16:00","The Roaring Monster","咆哮奶龙","Roaring Dragon","expo",14,["Soundproof Foam","Heavy Folder","Poster Board"],["隔音海绵","厚重文件夹","海报板"],[["shield"],["clear","stun"],["clear","barrier"]]],
["19:00","MTR Rush Hour","说教老奶","Lecturing Granny","mtr",16,["Carry-on Luggage","Shopping Bag","Umbrella"],["手提行李","购物袋","折叠雨具"],[["clear","barrier"],["trap"],["clear","hide"]]]
];
return defs.map((d,k)=>{
const [time,name,cn,enemy,theme,n,names,zhn,modes]=d;
const grid=Array.from({length:n},()=>Array(n).fill("."));
for(let y=1;y<n-1;y+=3){const gap=(y%2===1? n-2:1);for(let x=1;x<n-1;x++)if(x!==gap && x!==Math.floor(n/2))grid[y][x]="#";grid[y][Math.floor(n/2)]="2"; if(y+1<n-1)grid[y+1][Math.floor(n/2)]="s";}
const p=(n-1)*n+1,e=(n-1)*n+(n-2),exit=n-2;
grid[n-1][1]=".";grid[n-1][n-2]=".";grid[0][n-2]=".";
const items={};const spots=[[n-2,1],[n-1,0],[n-3,0],[n-2,2],[0,1],[2,n-1],[Math.floor(n/2),n-1],[0,n-1],[2,0]];
for(let i=0;i<Math.min(4+k,spots.length);i++){let [y,x]=spots[i];if(grid[y][x]===".")items[y*n+x]=i%3;}
return {time,name,cn,enemy,theme,n,grid:grid.map(row=>row.join("")),p,e,exit,items,names,zhn,modes,par:n*2+8,ambush:[n*(Math.floor(n/2))+n-1,n-1,0],crowd:k===4?[n*3+1,n*3+2,n*3+3,n*3+4]:[]};
});})();
if(typeof module!=='undefined') module.exports=LEVELS;
