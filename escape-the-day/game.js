// UI controller. The pure turn engine has no DOM or timers.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const app = $('#app'), dialog = $('#dialog');
  const {icon, logo} = UI;
  const prefs = Save.load();
  const zh = () => prefs.lang === 'zh';
  const local = pair => pair[zh() ? 1 : 0];
  const t = key => local(I18N[key]);
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const levelName = k => zh() ? Scenes[k].name[1] : LEVELS[k].name;
  const levelNo = k => zh() ? `第 ${k+1} 关` : `Level ${k+1}`;
  const enemyName = k => zh() ? LEVELS[k].cn : LEVELS[k].enemy;
  const itemName = (k,id) => (zh() ? LEVELS[k].zhn : LEVELS[k].names)[id];
  const playerName = () => esc(prefs.name || t('defaultName'));
  const stars = rating => `<span class="stars" aria-label="${rating}/3">${[1,2,3].map(i=>`<span class="${i>rating?'dim':''}">${icon('star')}</span>`).join('')}</span>`;
  const button = (action,caption,cls='',attrs='') => `<button type="button" class="btn ${cls}" data-act="${action}" ${attrs}>${caption}</button>`;
  const square = (act,img,title,cls='') => button(act,icon(img),'square '+cls,`aria-label="${t(title)}" title="${t(title)}"`);
  const row = (...buttons) => `<div class="row">${buttons.join('')}</div>`;
  const tileArt = (svg,cls='art') => `<span class="${cls}" aria-hidden="true">${svg}</span>`;
  let s = null, phase = 'MENU', screen = '', selection = null, attempt = 0;
  let introStep=0, preview, tutorialSource, menuIndex=0, history=[], noticeTimer, openDetails=false, zoom=false;
  const locked = () => ['ENEMY_TURN','ANIMATING'].includes(phase);
  function toast(text) {
    clearTimeout(noticeTimer);
    $('#toast').textContent=text;
    noticeTimer=setTimeout(()=>$('#toast').textContent='',2400);
  }
  function sync() {
    document.title=UI.title(zh());
    document.documentElement.lang=zh()?'zh-Hans':'en';
    document.body.classList.toggle('reduced',prefs.reduced);
    Sound.configure(prefs,s?.l.art ?? -1);
  }
  function persist() {
    sync();
    if (!Save.write(prefs)) toast(t('storage'));
  }
  function language() {
    return button('language',icon('globe')+(zh()?'EN':'中文'),'language',`aria-label="${t('language')}"`);
  }
  const menuEntries = [['newGame','play'],['resume','resume'],['select','map'],['help','book'],['settings','gear']];
  function home() {
    stopAttempt();
    s=null;
    phase='MENU';
    document.body.dataset.phase=phase;
    sync();
    document.body.className=prefs.reduced?'reduced':'';
    app.innerHTML=`<section class="home">
      <div class="utilities">${square('sound', (prefs.sfx||prefs.music)&&prefs.volume?'sound':'mute','sound')}${language()}</div>
      <div class="splash">
        <h1>${logo(zh())}</h1>
        <nav class="choices" aria-label="${t('menu')}">
        ${menuEntries.map(([key,img],i)=>button(key,icon(img)+`<span>${t(key)}</span>`+icon('arrow'),'choice'+(i===0?' gold':''),
          key==='resume'&&prefs.last===null?'disabled':'')).join('')}
        </nav>
      </div>
      <footer><div class="keyguide"><kbd>↑</kbd><kbd>↓</kbd> ${t('choose')} <kbd>Enter</kbd> ${t('confirm')}</div><span>${document.title} <b>v1.2</b></span></footer>
    </section>`;
    menuIndex=0;
  }

  // Native dialogs trap focus and stop map inputs underneath a tutorial or menu.
  function panel(type,title,html,back='dismiss',cls='') {
    screen=type;
    document.body.dataset.phase=phase;
    dialog.className=cls;
    dialog.innerHTML=`<header><h2 id="dialog-title">${title}</h2>${back?square(back,'close','close'):''}</header>
      <div class="panel-body">${html}</div>`;
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    const primary=dialog.querySelector('.primary:not(:disabled)');
    (primary || dialog.querySelector('button'))?.focus({preventScroll:true});
  }
  function dismiss() {
    if(dialog.open) dialog.close();
    screen='';
    if(s && !s.over) phase=selection?'TARGET_SELECTION':'PLAYER_TURN';
  }
  function stopAttempt() {
    attempt++;
    selection=null;
    openDetails=zoom=false;
    clearTimeout(noticeTimer);
    $('#toast').textContent='';
    app.getAnimations({subtree:true}).forEach(anim=>anim.cancel());
    dismiss();
  }
  // Keep a draft per appearance. Switching presets or cancelling never
  // overwrites a saved look. Only the main action below writes to storage.
  let drafts;
  const choices = {
    body:['male','female','neutral'], bottom:['pants','skirt'],
    hair:Student.styles, expression:Student.faces,
    dye:Student.dyes, shirt:Student.shirts, bag:Student.bags
  };
  function options(field) {
    const values=choices[field];
    const swatches=values[0].startsWith('#');
    const icons=field==='hair'||field==='expression';
    const current=preview[field];
    const buttons=values.map((v,i)=>{
      const val=swatches?v:field==='body'?[1,2,0][i]:i;
      const label=swatches?t(field)+' · '+t(v):t(v);
      const content=swatches?'':icons?Student.sample(field,i,preview):label;
      return button('style',content,swatches?'swatch':icons?'pick sample':'pick',
        `data-field="${field}" data-value="${val}" title="${label}" aria-label="${label}" aria-pressed="${current===val}" ${swatches?'style="--hue:'+v+'"':''}`);
    }).join('');
    return `<div class="option opt-${field}" role="group" aria-label="${t(field)}" ${field==='bottom'&&preview.body!==2?'hidden':''}>
      <strong>${t(field)}${icons?`<small>${t(values[current])}</small>`:''}</strong>
      <div class="picks">${buttons}</div></div>`;
  }
  function customize() {
    drafts=[0,1,2].map(id=>Student.preset(id));
    preview={...prefs.look};
    drafts[preview.body]=preview;
    const back=s?'pause':'dismiss';
    panel('custom',t(s?'editStudent':'student'),`
      <div class="designer">
        <div class="id-card">
          <div class="portrait-box">
            <div class="avatar" id="avatar">${Characters.player(preview)}</div>
            ${square('restoreLook','restart','restoreLook','restore')}
          </div>
          <div class="identity">
            <label for="nickname">${t('name')}</label>
            <input id="nickname" maxlength="16" autocomplete="off" placeholder="${t('defaultName')}" value="${esc(prefs.name)}">
            ${options('body')}${options('bottom')}
          </div>
        </div>
        <div class="wardrobe">
          ${options('hair')}${options('dye')}${options('expression')}
          ${options('shirt')}${options('bag')}
        </div>
      </div>
      <p class="muted">${t('lookHint')}</p>
      ${row(button(back,t(s?'cancel':'back')),button('begin',t(s?'applyLook':'begin')+icon(s?'star':'arrow'),'primary'))}`,back,'studio');
  }
  function refreshLook() {
    $('#avatar').innerHTML=Characters.player(preview);
    $('.opt-bottom').hidden=preview.body!==2;
    // Keep existing buttons (and keyboard focus) in place while repainting.
    for (const el of dialog.querySelectorAll('[data-field]')) {
      const {field,value}=el.dataset;
      el.setAttribute('aria-pressed',String(preview[field])===value);
      if(field==='hair') el.innerHTML=Student.sample(field,+value,preview);
    }
    for(const field of ['hair','expression']) {
      $('.opt-'+field+' small').textContent=t(choices[field][preview[field]]);
    }
  }
  function changeLook(el) {
    const {field,value}=el.dataset;
    if(field==='body') preview=drafts[+value];
    else preview[field]=value.startsWith('#')?value:Number(value);
    refreshLook();
  }
  function restoreLook() {
    preview=Student.preset(preview.body);
    drafts[preview.body]=preview;
    refreshLook();
  }
  function saveStudent() {
    prefs.name=$('#nickname').value.trim();
    prefs.look={...preview};
    if(!s) return startLevel(0);
    // Changing clothes from Pause is cosmetic. Keep this exact board and turn.
    persist();
    lastTiles[s.p]=null;
    repaint();
    dismiss();
  }
  function selectLevel() {
    if(s) home();
    panel('select',t('select'),`<div class="route">${LEVELS.map((l,k)=>{
      const locked=k>=prefs.unlocked;
      return button('level',`<time>${l.time}</time>${tileArt(Characters.enemy(LEVELS[k].art))}
        <span class="route-text">${levelName(k)}<small>${local(Scenes[k].place)}</small></span>
        ${locked?icon('lock'):prefs.best[k]?stars(prefs.best[k].stars):icon('arrow')}`,
        'station'+(k===(prefs.last??0)?' current':''),`data-k="${k}" ${locked?'disabled':''}`);
    }).join('')}</div>`,'dismiss','wide');
  }
  function settings() {
    function toggle(key) {
      return `<div class="setting"><b>${t(key)}</b>${button('toggle',t(prefs[key]?'on':'off'),'toggle',
        `data-key="${key}" aria-label="${t(key)}" aria-pressed="${prefs[key]}"`)}</div>`;
    }
    panel('settings',t('settings'),`
      ${toggle('music')}${toggle('sfx')}
      <label class="setting">${t('volume')}<input id="volume" type="range" min="0" max="100" value="${prefs.volume}"></label>
      <div class="setting"><b>${t('language')}</b>${language()}</div>
      ${toggle('reduced')}
      ${row(button('reset',t('reset'),'destructive'),button(s?'pause':'dismiss',t('done'),'primary'))}`,s?'pause':'dismiss');
  }
  function howTo() {
    panel('help',t('help'),['help1','help2','help3','help4'].map((key,i)=>`<div class="lesson"><b>${i+1}</b><p>${t(key)}</p></div>`).join('')+
      row(button('tutorial',t('guide')),button(s?'pause':'dismiss',t('done'),'primary')),s?'pause':'dismiss');
  }
  function tutorial(step) {
    introStep=step;
    const pics=[Characters.player(prefs.look), Tiles.item(0,0), Characters.enemy(0),
      Tiles.item(0,2), Characters.enemy(0), Tiles.object('exit')];
    panel('tutorial',t('tutorial'),`<div class="lesson-slide">
      ${tileArt(pics[step])}<b>${step+1} / ${TUTORIAL.length}</b>
      <h3>${local(TUTORIAL[step][0])}</h3>
      <p>${local(TUTORIAL[step][1])}</p></div>`+
      row(button('skip',t('skip')),step?button('prev',t('back')):'',button('next',t(step===TUTORIAL.length-1?'done':'next'),'primary')),'skip');
  }
  function finishTutorial() {
    if(tutorialSource==='help') return howTo();
    prefs.tutorial=true;
    persist();
    dismiss();
  }
  function itemGuide(k) {
    return Scenes[k].items.map((tip,id)=>`<div class="item-guide">${tileArt(Tiles.item(LEVELS[k].art,id))}
      <p><strong>${itemName(k,id)}</strong> ${local(tip)}</p></div>`).join('');
  }
  function limits(l) {
    return `<div class="limits">${stars(2)} ≤ ${l.par} ${t('turns')}<span></span>${stars(3)} ≤ ${l.gold} ${t('turns')} · ${t('used')} ≤ ${l.budget}</div>`;
  }
  function briefing() {
    const {k,l}=s, scene=Scenes[k];
    phase='PAUSED';
    panel('intro',levelName(k),`
      <div class="brief">${tileArt(Characters.enemy(LEVELS[k].art))}<div>
        <b>${l.time} · ${local(scene.place)}</b>
        <p>${local(scene.story)}</p></div></div>
      <div class="paper"><strong>${enemyName(k)} · ${local(scene.skill)}</strong>
        <p>${local(scene.rule)} ${local(scene.terrain)}</p></div>
      ${itemGuide(k)}${limits(l)}
      ${row(button('select',t('select')),button('start',t('start')+icon('play'),'primary'))}`,'menu','wide');
  }
  function startLevel(k,showIntro=true) {
    if(!LEVELS[k] || k>=prefs.unlocked) return;
    stopAttempt();
    s=ENGINE.init(LEVELS[k],k);
    history=[];
    phase='PLAYER_TURN';
    prefs.last=k;
    persist();
    buildBoard();
    if(showIntro) briefing();
  }
  function pause() {
    if(!s || s.over || locked()) return;
    phase='PAUSED';
    panel('pause',t('paused'),`<p class="muted">${s.l.time} · ${levelName(s.k)} · ${t('turn')} ${s.turn}</p>
      <div class="stack">${button('dismiss',t('unpause'),'primary')}${button('restart',t('restart'))}
      ${button('editStudent',t('editStudent'))}${button('help',t('help'))}${button('settings',t('settings'))}
      ${button('select',t('select'))}${button('menu',t('menu'))}</div>`);
  }
  function confirmReset() {
    panel('reset',t('reset'),`<p>${t('resetHint')}</p>`+
      row(button('settings',t('cancel'),'primary'),button('erase',t('erase'),'destructive')),'settings');
  }
  function restart() {
    if(!s || s.over || locked()) return;
    phase='PAUSED';
    panel('restart',t('sure'),`<p>${t('restartHint')}</p>`+
      row(button('dismiss',t('cancel')),button('retry',t('restart'),'primary')));
  }
  function finish() {
    const win=s.over==='win', k=s.k;
    phase=win?'LEVEL_COMPLETE':'GAME_OVER';
    Sound.play(s.over);
    if(win) {
      Save.record(prefs,k,s);
      persist();
    }
    const best=prefs.best[k];
    const final=k===LEVELS.length-1;
    panel('finish',t(win?'complete':'caught'),`
       <div class="ending">${tileArt(win?Characters.player(prefs.look):Characters.enemy(LEVELS[k].art))}
       ${win?stars(Save.stars(k,s)):`<p>${local(Scenes[k].fail)}</p>`}
       <strong>${levelName(k)}</strong></div>
       <div class="result">${[['turns',s.turn],['moveCount',s.moves],['used',s.used],['broken',s.broken]].map(([key,n])=>`<div>${t(key)}<strong>${n}</strong></div>`).join('')}</div>
       ${best?`<div class="record">${t('best')} ${stars(best.stars)} · ${best.turn} ${t('turns')}</div>`:''}
       ${win?limits(s.l):''}
       <div class="stack">${win?button(final?'summary':'continue',t(final?'summary':'nextLevel'),'primary'):''}
       ${button('retry',t(win?'again':'retry'),win?'':'primary')}
       ${row(button('select',t('select')),button('menu',t('menu')))}</div>`,'');
  }
  function summary() {
    const results=LEVELS.map((_,i)=>prefs.best[i]);
    const sum=key=>results.reduce((n,v)=>n+(v?.[key]||0),0);
    panel('summary',t('final'),`<p class="muted">${playerName()} · ${t('recordHint')}</p>${results.map((v,k)=>
      `<div class="score-row">${tileArt(Characters.enemy(LEVELS[k].art))}<b>${levelName(k)}</b>${stars(v?.stars||0)}<b>${v?.turn??'–'}</b></div>`).join('')}
      <div class="record">${t('total')} · ${icon('star')} ${sum('stars')}/${LEVELS.length*3} · ${sum('turn')} ${t('turns')}</div>
      ${row(button('select',t('select')),button('menu',t('menu'),'primary'))}`,'','wide');
  }

  // Build the static grid once. Subsequent frames replace only changed pieces.
  const directions=['up','right','down','left'];
  let cells=[], lastTiles=[];
  function buildBoard() {
    const {k,l}=s, scene=Scenes[k];
    document.body.classList.add('playing');
    document.body.dataset.theme=l.theme;
    const arrows=directions.map((dir,d)=>button('move',icon('arrow'),'direction '+dir,
      `aria-label="${t(dir)}" data-d="${d}"`)).join('');
    app.innerHTML=`<div class="stage">
      <div class="hud">
        <div class="clock-badge">${icon('clock')}${l.time}</div>
        <div class="current-level"><small>${levelNo(k)} · ${local(scene.place)}</small><h2>${levelName(k)}</h2></div>
        <div class="chaser">${tileArt(Characters.enemy(LEVELS[k].art))}${enemyName(k)}</div>
        <div class="counter">${t('turn')} <strong id="turn">${s.turn}</strong></div>
        ${square('zoom',zoom?'minus':'plus','zoom','zoom')}${square('restart','restart','restart')}${square('pause','pause','pause','gold')}
      </div>
      <div class="playarea">
        <section class="arena">
          <div class="strap"><b id="warning" role="status"></b>${button('details',t('details')+icon('info'),'small details')}</div>
          <div class="viewport">
            <div class="board" style="--n:${l.n}" aria-label="${levelName(k)}">
            ${s.g.map((_,z)=>`<button type="button" class="cell" data-act="cell" data-z="${z}" tabindex="-1">${Tiles.ground(l.art,z)}<span></span></button>`).join('')}
            </div>
          </div>
          <div class="pack"></div>
          <div class="commands">
            <div id="actions"></div>
            <div class="pad">${arrows}</div>
          </div>
        </section>
        <aside class="sidebar"></aside>
      </div></div>`;
    cells=Array.from(document.querySelectorAll('.cell'));
    lastTiles=[];
    repaint();
  }
  function enemyState() {
    if(s.stun) return t('dazzled');
    if(s.enemySlow) return t('enemySlow');
    if(s.charge) return t('charging');
    if(s.lure) return t('bait')+' · '+s.lure.left;
    if(s.hide) return t('missing')+' · '+s.hide;
    if(s.goalWait) return t('waiting');
    if(s.goal!==null) return t(s.l.theme==='mtr'?'targetMTR':'targetTA')+' · '+s.goalTurns;
    return t('hunting');
  }
  function playerState() {
    const statuses=[];
    if(s.slow) statuses.push(t('slowTag'));
    if(s.shield) statuses.push(t('shieldTag')+' '+s.shield);
    if(s.hide) statuses.push(t('coverTag')+' '+s.hide);
    return statuses.join(' · ')||t('safe');
  }
  function warning() {
    if(s.charge) return t(s.charge.type==='roar'?'roarHint':'chargeHint');
    if(s.goal!==null) return enemyState();
    if(s.slow||s.shield||s.hide) return playerState();
    if(s.stun||s.enemySlow||s.lure) return enemyState();
    return t('goal');
  }
  function clearHint(type,hp) {
    if(ITEMS.byHand(type,hp)) return t('byHand');
    const names=ITEMS.toolsFor(s.l,type).map(id=>itemName(s.k,id));
    return t('needs')+' · '+names.join(' / ');
  }
  function showCell(z,inRange,danger) {
    const {l,k}=s;
    const tile=ENGINE.tile(s,z);
    const hp=ENGINE.hp(s,z);
    const stamp=[tile,hp,s.items[z],s.p===z,s.e===z,s.barriers[z],s.traps[z],s.lure?.z===z,
      AI.crowd(s)===z,z===s.p && playerState(),z===s.e && enemyState(),danger,inRange].join('|');
    if(lastTiles[z]===stamp) return;
    lastTiles[z]=stamp;
    const el=cells[z], desc=[t(tile)];
    let pieces='';
    const layer=(art,kind='prop')=>`<span class="piece ${kind}">${art}</span>`;
    if(tile!=='floor') pieces+=layer(Tiles.object(tile));
    if(hp) {
      pieces+=`<i class="hp">${'<u></u>'.repeat(hp)}</i>`;
      desc.push(t('durability')+' '+hp);
      if(!ITEMS.byHand(tile,hp)) {
        desc.push(clearHint(tile,hp));
        pieces+='<i class="tool-mark"></i>';
      }
      if(l.grid[Math.floor(z/l.n)][z%l.n]==='2' && hp===1) pieces+='<i class="crack"></i>';
    }
    if(s.items[z]!==undefined) {
      pieces+=layer(Tiles.item(LEVELS[k].art,s.items[z]),'pickup');
      desc.push(itemName(k,s.items[z]));
    }
    if(z===l.exit) {
      pieces+=layer(Tiles.object('exit'),'exit');
      desc.push(t('exit'));
    }
    for(const [present,art,label,count] of [[AI.crowd(s)===z,'crowd','crowd'],[s.barriers[z],'barrier','obstacle',s.barriers[z]],[s.traps[z],'trap','snare',s.traps[z]],[s.lure?.z===z,'lure','bait',s.lure?.left]]) {
      if(!present) continue;
      pieces+=layer(art==='lure'?Tiles.item(LEVELS[k].art,0):Tiles.object(art));
      desc.push(t(label));
      if(count) pieces+=`<i class="duration">${count}</i>`;
    }
    if(danger) {
      pieces+='<i class="danger-mark">'+(s.goal!==null?'◎':'!')+'</i>';
      desc.push(t('hazard'));
    }
    if(s.p===z) {
      pieces+=layer(Characters.player(prefs.look),'hero');
      pieces+='<i class="pointer"></i>';
      if(s.slow||s.shield) pieces+=`<i class="effect">${s.slow?'↓':'◈'}</i>`;
      desc.push(t('player'),playerState());
    }
    if(s.e===z) {
      pieces+=layer(Characters.enemy(LEVELS[k].art),'foe');
      const mark=s.stun?'✦':s.enemySlow?'↓':s.charge?'!':s.hide||s.lure?'?':'';
      if(mark) pieces+=`<i class="effect">${mark}</i>`;
      desc.push(enemyName(k),enemyState());
    }
    const active=Boolean(selection && inRange);
    const canMove=!selection && ENGINE.dist(s,s.p,z)===1 && ENGINE.pass(s,z);
    el.className=['cell',danger?'hazard':'',active?'target':'',canMove?'reachable':'',z===s.p?'here':'',z===s.e?'threat':''].join(' ');
    el.title=desc.join(' · ');
    el.setAttribute('aria-label',el.title);
    el.lastElementChild.innerHTML=pieces;
  }
  function selectedHelp() {
    if(selection?.t!=='item') return '';
    const id=s.inv[selection.slot];
    return `<div class="held"><b>${itemName(s.k,id)}</b><p>${local(Scenes[s.k].items[id])}</p></div>`;
  }
  function sidebar() {
    const {k,l}=s, scene=Scenes[k];
    return `<section class="enemy-card">
      <div class="portrait">${tileArt(Characters.enemy(LEVELS[k].art))}<div><small>${t('pursuer')}</small><h3>${enemyName(k)}</h3><p>${local(scene.trait)}</p></div></div>
      <blockquote>“${local(scene.quote)}”</blockquote>
      <div class="skill"><b>${local(scene.skill)}</b><p>${local(scene.rule)}</p></div>
      <div class="data"><span>${t('status')}</span><b>${enemyState()}</b></div>
      <div class="data"><span>${t('cd')}</span><b>${s.cool||((s.charge||s.goal!==null)?'—':t('ready'))}</b></div>
      </section>
      <section class="student-card">
        <div class="portrait">${tileArt(Characters.player(prefs.look))}<div><h3>${playerName()}</h3><p>${playerState()}</p></div></div>
        ${selectedHelp() || `<p>${t('goal')} ${local(scene.terrain)}</p>`}
      </section>
      <section class="log"><h3>${t('log')}</h3>
        ${history.length?history.slice(0,4).map(h=>`<p><b>${h.turn}</b> ${h.keys.map(t).join(' · ')}</p>`).join(''):`<p>${local(scene.story)}</p>`}
      </section>`;
  }
  function guide() {
    const {l,k}=s;
    phase='PAUSED';
    const props=new Map();
    l.types.forEach((id,z)=>{
      const rule=l.grid[Math.floor(z/l.n)][z%l.n];
      if(id!=='floor') props.set(id+rule,{id,rule});
    });
    const legend=[...props.values()].map(({id,rule})=>{
      const info={'#':t('solid'),s:t('penalty'),b:t('coverTag')}[rule] ||
        t('durability')+' '+rule+' · '+clearHint(id,Number(rule));
      return `<div>${tileArt(Tiles.object(id))}<span>${t(id)}<small>${info}</small></span></div>`;
    }).join('');
    panel('guide',t('inspect'),`<div class="legend">${legend}</div><p>${local(Scenes[k].terrain)}</p>
      ${itemGuide(k)}${limits(l)}${row(button('dismiss',t('done'),'primary'))}`,'dismiss','wide');
  }
  const range=mode=>t(['hide','shield'].includes(mode)?'self':['lure','interrupt','stun'].includes(mode)?'straight':'adjacent');
  function pack() {
    const {l,k}=s;
    $('.pack').innerHTML=Array.from({length:4},(_,slot)=>{
      const id=s.inv[slot];
      const empty=id===undefined;
      const tip=empty?t('emptySlot'):local(Scenes[k].items[id]);
      const label=empty?'':itemName(k,id);
      const ranges=empty?'':[...new Set(l.modes[id].map(range))].join(' / ');
      return button('slot',`<kbd>${slot+1}</kbd>${empty?'<span class="empty-slot"></span>':
        tileArt(Tiles.item(LEVELS[k].art,id))+`<span class="slot-text">${label}<small>${ranges}</small></span><i>×1</i>`}`,
        'slot'+(selection?.slot===slot?' picked':''),`data-slot="${slot}" title="${esc(tip)}" aria-label="${esc(label+' '+tip)}" ${empty?'disabled':''}`);
    }).join('');
  }
  function available() {
    if(!selection) return [];
    return ENGINE.actions(s).filter(a=>a.t===selection.t && a.slot===selection.slot && a.mode===selection.mode);
  }
  function commands(targets) {
    const box=$('#actions');
    if(!selection) {
      box.innerHTML=`<div class="turn-buttons">
        ${button('wait',icon('clock')+t('wait')+'<kbd>Space</kbd>','gold')}
        ${button('interact',t('interact'))}${button('guide',icon('book')+t('inspect'),'field-btn')}
      </div>`;
      return;
    }
    const item=selection.t==='item', id=s.inv[selection.slot];
    const modes=item?s.l.modes[id].map(mode=>button('mode',t(mode+'Mode'),
      'small'+(selection.mode===mode?' gold':''),`data-mode="${mode}"`)).join(''):'';
    const note=item?local(Scenes[s.k].items[id]):local(Scenes[s.k].terrain);
    box.innerHTML=`<div class="target-menu"><p><b>${item?itemName(s.k,id):t('interact')}</b> · ${note}</p>
      <div>${modes}${targets.length===1?button('use',t('use'),'small primary'):''}
      ${button('cancel',t('cancel'),'small')}</div>
      <strong>${selection.mode===null?t('choose'):targets.length?t('target'):t('noTarget')}</strong></div>`;
  }
  function repaint() {
    const targets=available(), danger=ENGINE.warning(s);
    const rangeSet=new Set(targets.map(a=>a.z));
    cells.forEach((el,z)=>showCell(z,rangeSet.has(z),danger.includes(z)));
    $('#turn').textContent=s.turn;
    $('#warning').textContent=warning();
    $('#warning').classList.toggle('alert',Boolean(s.charge||s.goal!==null||s.slow));
    $('.sidebar').innerHTML=sidebar();
    $('.sidebar').classList.toggle('expanded',openDetails);
    $('.commands').classList.toggle('selecting',!!selection);
    $('.board').classList.toggle('zoomed',zoom);
    pack();
    commands(targets);
    if(zoom) centerPlayer();
    document.body.dataset.phase=phase;
  }
  function toggleDetails() {
    openDetails=!openDetails;
    $('.sidebar').classList.toggle('expanded',openDetails);
    $('[data-act="details"]').setAttribute('aria-expanded',openDetails);
    if(openDetails) $('.sidebar').scrollTop=0;
  }
  function centerPlayer() {
    const view=$('.viewport'), cell=cells[s.p];
    view.scrollLeft=cell.offsetLeft+cell.offsetWidth/2-view.clientWidth/2;
    view.scrollTop=cell.offsetTop+cell.offsetHeight/2-view.clientHeight/2;
  }
  function chooseSlot(slot) {
    if(s.inv[slot]===undefined) return;
    if(openDetails) toggleDetails();
    const modes=s.l.modes[s.inv[slot]];
    selection={t:'item',slot,mode:modes.length===1?modes[0]:null};
    phase='TARGET_SELECTION';
    repaint();
  }
  function cancelTarget() {
    selection=null;
    phase='PLAYER_TURN';
    repaint();
  }
  function tap(z) {
    if(selection) {
      const match=available().find(a=>a.z===z);
      if(match) act(match);
      else toast(t('invalid'));
      return;
    }
    const d=directions.findIndex((_,i)=>ENGINE.adj(s,s.p,i)===z);
    if(d===-1 || !ENGINE.pass(s,z)) {
      const hp=ENGINE.hp(s,z), type=ENGINE.tile(s,z);
      if(hp) toast(t(type)+' · '+clearHint(type,hp));
      else toast(cells[z].title+' · '+t('blocked'));
      return;
    }
    act({t:'move',d});
  }
  // The simulation commits synchronously. Animate from the old squares in
  // order, with a generation token so an abandoned attempt can never resume.
  async function act(action) {
    if(locked()||dialog.open||s.over||!['PLAYER_TURN','TARGET_SELECTION'].includes(phase)) return;
    if(selection && action.t!==selection.t) return;
    const old=s, next=ENGINE.step(s,action);
    if(next===s) {
      // Keyboard and touch movement get the same free hint as tapping a lock.
      const z=action.t==='move'?ENGINE.adj(s,s.p,action.d):-1;
      if(ENGINE.hp(s,z)) return tap(z);
      return toast(t('blocked'));
    }
    const token=attempt;
    phase='ENEMY_TURN';
    document.body.dataset.phase=phase;
    selection=null;
    openDetails=false;
    s=next;
    const keys=s.events.filter(e=>e!=='chase'||s.events.length===1);
    if(keys.length) history.unshift({turn:s.turn,keys});
    if(history.length>5) history.pop();
    const has=e=>s.events.includes(e);
    Sound.play(has('pickup')?'pickup':has('clear')?'clear':action.t==='move'?'move':action.t==='wait'?'wait':'use');
    if(has('chargeWarning')||has('roarWarning')||has('ambush')||has('predict')) Sound.play('warning');
    phase='ANIMATING';
    repaint();
    const simple=prefs.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const span=s.trace.length>1?180:135;
    if(!simple && Element.prototype.animate) {
      const animate=(el,frames,duration,delay=0)=>el?.animate(frames,{duration,delay,fill:'backwards',easing:'ease-out'});
      const fly=(role,z,from,ms,delay)=> {
        const x=(from%s.l.n-z%s.l.n)*100;
        const y=(Math.floor(from/s.l.n)-Math.floor(z/s.l.n))*100;
        animate(cells[z].querySelector(role),[{transform:`translate(${x}%,${y}%)`},{transform:'translate(0,0)'}],ms,delay);
      };
      if(old.p!==s.p) fly('.hero',s.p,old.p,85,0);
      if(old.e!==s.e) fly('.foe',s.e,old.e,span-48,48);
      if(has('pickup')) animate($('.slot:not(:disabled):last-of-type')||document.querySelectorAll('.slot')[s.inv.length-1],
        [{transform:'translateY(-7px)',background:'#ffe05e'},{transform:'translateY(0)'}],220);
      if(has('clear')||has('damage')) {
        const z=s.g.findIndex((g,i)=>g!==old.g[i]);
        if(z>=0) animate(cells[z],[{filter:'brightness(2.5)'},{filter:'brightness(1)'}],170);
      }
      if(has('roar')) animate(cells[s.e].querySelector('.foe'),[{boxShadow:'0 0 0 0 #ffad32'},{boxShadow:'0 0 0 80px #ff8f3100'}],240);
    }
    await new Promise(resolve=>setTimeout(resolve,simple?80:span));
    if(attempt!==token) return;
    if(s.over) finish();
    else phase='PLAYER_TURN';
    document.body.dataset.phase=phase;
  }

  // A single click handler also receives touch-generated clicks. Listening
  // separately for touchstart and click would issue a duplicate command.
  const handlers={
    newGame:customize, resume:()=>startLevel(prefs.last), help:howTo, select:selectLevel,
    settings, menu:home, dismiss, pause, restart, reset:confirmReset, retry:()=>startLevel(s.k,false),
    erase:()=>{Save.reset(prefs);persist();home();}, summary, continue:()=>startLevel(s.k+1),
    level:el=>startLevel(+el.dataset.k), guide, cancel:cancelTarget,
    sound:()=>{
      const muted=!(prefs.music||prefs.sfx)||prefs.volume===0;
      prefs.music=prefs.sfx=muted;
      if(muted && !prefs.volume) prefs.volume=45;
      persist();
      home();
    },
    toggle:el=>{
      const key=el.dataset.key;
      prefs[key]=!prefs[key];
      persist();
      el.setAttribute('aria-pressed',prefs[key]);
      el.textContent=t(prefs[key]?'on':'off');
    },
    language:()=>{
      prefs.lang=zh()?'en':'zh';
      const inSettings=screen==='settings';
      persist();
      if(s) buildBoard();
      else home();
      if(inSettings) settings();
    },
    style:changeLook, restoreLook, editStudent:customize, begin:saveStudent,
    start:()=>{
      if(!s.k && !prefs.tutorial) {
        tutorialSource='level';
        tutorial(0);
      } else dismiss();
    },
    tutorial:()=>{tutorialSource='help';tutorial(0);},
    prev:()=>tutorial(introStep-1), next:()=>introStep+1<TUTORIAL.length?tutorial(introStep+1):finishTutorial(), skip:finishTutorial,
    details:toggleDetails,
    zoom:el=>{zoom=!zoom;el.innerHTML=icon(zoom?'minus':'plus');repaint();},
    move:el=>act({t:'move',d:+el.dataset.d}), wait:()=>act({t:'wait'}),
    cell:el=>tap(+el.dataset.z), slot:el=>chooseSlot(+el.dataset.slot),
    mode:el=>{selection.mode=el.dataset.mode;repaint();},
    use:()=>{const valid=available();if(valid.length===1) act(valid[0]);},
    interact:()=>{selection={t:'interact'};phase='TARGET_SELECTION';repaint();}
  };
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-act]');
    if(!el || el.disabled || locked() || (dialog.open&&!dialog.contains(el))) return;
    const key=el.dataset.act;
    if(openDetails && key!=='details') toggleDetails();
    Sound.unlock();
    if(!['cell','move','wait','use'].includes(key)) Sound.play('click');
    handlers[key]?.(el);
    document.body.dataset.phase=phase;
  });
  dialog.addEventListener('input',e=>{
    if(e.target.id==='volume') {
      prefs.volume=Number(e.target.value);
      persist();
    }
  });
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    dialog.querySelector('header button')?.click();
  });
  const keyDirs={w:0,d:1,s:2,a:3,arrowup:0,arrowright:1,arrowdown:2,arrowleft:3};
  document.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.isComposing) return;
    const key=event.key.toLowerCase();
    if(event.target.matches('input,textarea,[contenteditable]')) {
      if(key==='enter' && event.target.id==='nickname') $('[data-act="begin"]').click();
      return;
    }
    if(dialog.open) return;
    if(key in keyDirs || key===' ' || key==='escape') event.preventDefault();
    if(event.repeat||locked()) {
      if(key==='enter') event.preventDefault();
      return;
    }
    if(!s) {
      const choices=[...document.querySelectorAll('.choice:not(:disabled)')];
      if(key==='arrowdown'||key==='arrowup') {
        const focused=choices.indexOf(document.activeElement);
        menuIndex=focused<0?(key==='arrowdown'?0:choices.length-1):
          (focused+(key==='arrowdown'?1:-1)+choices.length)%choices.length;
        choices[menuIndex].focus();
      }
      if((key==='enter'||key===' ')&&!document.activeElement.matches('button')) {
        event.preventDefault(); choices[menuIndex].click();
      } else if(key===' ') document.activeElement.click();
      return;
    }
    if(s.over) return;
    if(key==='enter' && document.activeElement.matches('.cell')) event.preventDefault();
    Sound.unlock();
    if(key==='escape' && openDetails) return toggleDetails();
    if(key==='escape') return selection?cancelTarget():pause();
    if(key==='r') {restart();document.body.dataset.phase=phase;return;}
    if(/^[1-4]$/.test(key)) return chooseSlot(+key-1);
    if(selection) return;
    if(key in keyDirs) act({t:'move',d:keyDirs[key]});
    if(key===' ') act({t:'wait'});
  });
  home();
})();
