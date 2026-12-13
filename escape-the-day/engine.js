const ENGINE = (function createEngine(){
const dirs=[[-1,0],[0,1],[1,0],[0,-1]];
const copy=x=>JSON.parse(JSON.stringify(x));
function init(l,k){return {l,k,g:l.grid.join("").split(""),p:l.p,e:l.e,items:{...l.items},inv:[],turn:0,used:0,over:"",log:"",cool:0,charge:null,slow:0,stun:0,hide:0,last:l.p,lure:null,shield:0,barriers:{},traps:{},crowdIndex:0,goal:null,goalTurns:0,lastDir:0};}
function adj(s,a,d){const n=s.l.n,y=Math.floor(a/n)+dirs[d][0],x=a%n+dirs[d][1];return x>=0&&y>=0&&x<n&&y<n?y*n+x:-1;}
function dist(s,a,b){const n=s.l.n;return Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n);}
function pass(s,a){return a>=0&&!["#","1","2"].includes(s.g[a])&&!s.barriers[a];}
function path(s,a,b){if(a===b)return [];if(!pass(s,b))return null;const q=[a],prev=new Map([[a,-1]]);for(let i=0;i<q.length;i++){for(let d=0;d<4;d++){let z=adj(s,q[i],d);if(!pass(s,z)||prev.has(z))continue;prev.set(z,q[i]);if(z===b){let out=[];while(z!==a){out.unshift(z);z=prev.get(z);}return out;}q.push(z);}}return null;}
function line(s,a,b){let n=s.l.n,ay=Math.floor(a/n),ax=a%n,by=Math.floor(b/n),bx=b%n,steps=Math.max(Math.abs(ax-bx),Math.abs(ay-by));for(let i=1;i<steps;i++){let z=Math.round(ay+(by-ay)*i/steps)*n+Math.round(ax+(bx-ax)*i/steps);if(!pass(s,z))return false;}return true;}
function ray(s,target){for(let d=0;d<4;d++){let p=s.p;for(let i=1;i<=3;i++){p=adj(s,p,d);if(p<0)break;if(p===target)return true;if(!pass(s,p))break;}}return false;}
function legal(s,a){if(s.over)return false;if(a.t==="wait")return true;if(a.t==="move")return pass(s,adj(s,s.p,a.d));if(a.t!=="item")return false;
const id=s.inv[a.slot];if(id===undefined||!s.l.modes[id].includes(a.mode))return false;const z=a.z,m=a.mode;
if(m==="hide"||m==="shield")return z===s.p;
if(m==="stun")return z===s.e&&ray(s,z);
if(m==="lure")return z!==s.p&&z!==s.e&&z!==s.l.exit&&pass(s,z)&&ray(s,z);
if(m==="clear")return dist(s,s.p,z)===1&&["1","2","s"].includes(s.g[z]);
return ["trap","barrier"].includes(m)&&dist(s,s.p,z)===1&&pass(s,z)&&z!==s.e&&z!==s.l.exit&&s.items[z]===undefined&&!s.traps[z];}
function enemy(s){
if(s.stun>0){s.stun--;s.log="Enemy stunned";return;}
let ready=s.cool===0;
if(s.cool>0)s.cool--;
if(s.charge){let c=s.charge;s.charge=null;s.cool=3;if(c.type==="charge"){for(let i=0;i<3;i++){let z=adj(s,s.e,c.d);if(!pass(s,z)){if(s.g[z]==="1")s.g[z]=".";else if(s.g[z]==="2")s.g[z]="1";else if(s.barriers[z])delete s.barriers[z];s.stun=1;break;}s.e=z;if(s.e===s.p){s.over="lose";break;}if(s.traps[z]){delete s.traps[z];s.stun=1;break;}}s.log="Boar charged";}
else{if(dist(s,s.e,s.p)<=4&&line(s,s.e,s.p)){if(s.shield)s.shield=0;else s.slow=1;}s.log="Sonic roar";}return;}
let target=s.lure?s.lure.z:s.hide?s.last:s.p;
if(!s.hide&&!s.lure)s.last=s.p;
if(!s.lure&&!s.hide&&ready){
if(s.k===0&&dist(s,s.e,s.p)>=2&&dist(s,s.e,s.p)<=5){for(let d=0;d<4;d++){let z=s.e;for(let i=0;i<5;i++){z=adj(s,z,d);if(z<0)break;if(z===s.p){s.charge={type:"charge",d};s.log="Charge warning";return;}if(!pass(s,z))break;}}}
if(s.k===1){let z=adj(s,s.p,s.lastDir);if(pass(s,z)&&path(s,s.e,z)){s.goal=z;s.goalTurns=2;s.cool=3;}}
if(s.k===2&&dist(s,s.e,s.p)<=2&&line(s,s.e,s.p)){s.slow=1;s.cool=4;s.log="Extra work: slowed";return;}
if(s.k===3&&dist(s,s.e,s.p)<=4){s.charge={type:"roar"};s.log="Roar warning";return;}
if(s.k===4){let ep=path(s,s.p,s.l.exit)||[];let options=s.l.ambush.filter(z=>ep.includes(z)&&path(s,s.e,z));options.sort((a,b)=>path(s,s.e,a).length-path(s,s.e,b).length);if(options.length){s.goal=options[0];s.goalTurns=3;s.cool=3;}}
}
if(!s.hide&&!s.lure&&s.goalTurns>0){target=s.goal;s.goalTurns--;}
let p=path(s,s.e,target);
if(p&&p.length){s.e=p[0];if(s.e===s.p)s.over="lose";if(s.g[s.e]==="s")s.stun=1;if(s.traps[s.e]){delete s.traps[s.e];s.stun=1;}}
if(s.lure&&s.e===s.lure.z)s.log="Distracted by breakfast";
}
function step(old,a){if(!legal(old,a))return old;let s=copy(old);s.turn++;s.log="";
if(a.t==="move"){s.lastDir=a.d;if(s.slow){s.slow=0;s.log="Slowed: waited";}else{s.p=adj(s,s.p,a.d);let id=s.items[s.p];if(id!==undefined&&s.inv.length<4){s.inv.push(id);delete s.items[s.p];}if(s.l.crowd.length&&s.p===s.l.crowd[s.crowdIndex]){s.hide=2;s.last=old.p;} }}
if(a.t==="item"){let id=s.inv.splice(a.slot,1)[0];s.used++;let z=a.z,m=a.mode;if(m==="clear"){let dmg=(s.k===1&&id===0)?2:1;s.g[z]=s.g[z]==="2"&&dmg===1?"1":".";}
if(m==="barrier")s.barriers[z]=3;
if(m==="trap")s.traps[z]=3;
if(m==="lure")s.lure={z,left:2};
if(m==="hide"){s.hide=2;s.last=s.p;s.goalTurns=0;}
if(m==="shield")s.shield=3;
if(m==="stun"){s.stun=1;if(s.charge){s.charge=null;s.cool=3;}}
s.log="Used "+s.l.names[id];}
if(s.p===s.e){s.over="lose";return s;}
if(s.p===s.l.exit){s.over="win";return s;}
enemy(s);
for(let key of ["barriers","traps"])for(let z in s[key])if(--s[key][z]<=0)delete s[key][z];
if(s.hide>0)s.hide--;if(s.shield>0)s.shield--;if(s.lure&&--s.lure.left<=0)s.lure=null;
if(s.l.crowd.length){let next=(s.crowdIndex+1)%s.l.crowd.length,z=s.l.crowd[next];if(z!==s.e&&z!==s.p&&z!==s.l.exit&&s.items[z]===undefined&&pass(s,z))s.crowdIndex=next;}
return s;}
function actions(s){let a=[{t:"wait"},...dirs.map((_,d)=>({t:"move",d}))];for(let slot=0;slot<s.inv.length;slot++)for(let mode of s.l.modes[s.inv[slot]]){let targets=["hide","shield"].includes(mode)?[s.p]:mode==="stun"?[s.e]:mode==="lure"?Array.from({length:s.g.length},(_,i)=>i).filter(z=>ray(s,z)):dirs.map((_,d)=>adj(s,s.p,d));for(let z of targets)a.push({t:"item",slot,mode,z});}return a.filter(x=>legal(s,x));}
return {init,step,legal,actions,path,adj,dist,pass,line};})();
if(typeof module!=='undefined') module.exports=ENGINE;
