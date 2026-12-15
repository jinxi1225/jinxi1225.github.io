// Editable student sprites for Run HKU Run. The reference pose is drawn on an
// 80 × 84 grid. All views (editor, board, tutorial and results) use these layers.
const Student = (() => {
  'use strict';

  // Keep the saved body IDs: 0 neutral, 1 male, 2 female.
  const dyes = ['#502b23','#27263b','#a24b2f','#e7ac50','#8a5eb0','#4269a3'];
  const shirts = ['#171d40','#093a24','#fff2ce','#41bc97','#f57089','#589bf5','#ffd039'];
  const bags = ['#29395a','#ef5141','#ffb02a','#427ab6','#8361c9'];
  const styles = ['part','tails','tuft','bob','buns','crop'];
  const faces = ['surprise','happy','wink','focus','panic','love'];

  function preset(body=1) {
    return {body, hair:[2,0,1][body], dye:dyes[0], expression:0, bottom:0,
      shirt:shirts[[2,0,1][body]], bag:bags[0]};
  }

  // Older saves have no dye, expression or bottom. Preserve previously chosen
  // colour values even if the colour is no longer in the picker.
  function clean(raw) {
    const within = (v,n) => Number.isInteger(v) && v >= 0 && v < n;
    const look = preset(within(raw?.body,3) ? raw.body : 1);
    const old = raw?.dye === undefined;
    if (within(raw?.hair,styles.length) && !(old && raw.hair===0)) look.hair=raw.hair;
    if (within(raw?.expression,faces.length)) look.expression=raw.expression;
    if (look.body===2 && raw?.bottom===1) look.bottom=1;
    for (const key of ['shirt','bag','dye']) {
      const v=raw?.[key];
      if (old && key==='shirt' && v==='#fff2ce') continue;
      if (typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v)) look[key]=v;
    }
    return look;
  }

  const path = (color,d) => `<path fill="${color}" d="${d}"/>`;
  const mirror = part => part + `<g transform="translate(80 0) scale(-1 1)">${part}</g>`;
  const move = (part,x,y) => `<g transform="translate(${x} ${y})">${part}</g>`;
  const ink='#1c0f10', eye='#1a0d0b', skin='#ffc893', sun='#ffe0bb', shade='#f3a96d', bronze='#b86635';
  function mix(a,b,f) {
    return '#'+[1,3,5].map(i=>{
      const channel=c=>parseInt(c.slice(i,i+2),16);
      return Math.round(channel(a)*(1-f)+channel(b)*f).toString(16).padStart(2,'0');
    }).join('');
  }

  // Hair extends behind the ears. Only the fringe goes in front of the face.
  function hairLayers({hair,dye}) {
    const h=dye, dark=mix(h,'#130907',.53), light=mix(h,'#ffc7af',.35),
      glint=mix(h,'#ffe2c2',.55), mid=mix(h,'#ffb395',.14);
    let back='', front='';
    if (hair===1) {
      back=mirror(
        path(ink,'M19 2H24V3H26V5H28V10H26V12H24V15H22V20H21V25H20V31H19V36H21V38H16V37H14V35H12V32H11V29H10V25H11V19H12V11H13V8H15V6H17V4H19Z')+
        path(dark,'M19 3H24V4H25V6H27V9H24V12H22V16H21V19H20V25H19V30H18V35H19V37H16V35H14V32H12V28H11V26H13V17H14V10H16V7H19Z')+
        path(h,'M19 3H24V4H25V6H24V8H22V10H21V12H19V16H18V20H17V23H16V26H15V31H16V35H14V32H13V28H11V26H12V23H13V17H12V12H13V9H15V7H16V6H17V5H19Z')+
        path(light,'M19 6H21V7H19V8H18V9H17V11H16V13H15V11H16V9H17V8H18V7H19Z M20 3H23V4H20Z')+
        path(mid,'M13 20H14V16H15V14H16V13H17V17H16V20H15V22H14V25H13Z M25 7H26V9H24V8H25Z'));
    }
    if (hair===3) {
      back=mirror(path(ink,'M38 4H30V6H26V8H23V12H21V16H20V29H19V34H18V36H21V38H39Z')+
        path(h,'M38 6H29V8H25V10H23V14H22V19H21V31H20V35H23V37H38Z')+
        path(dark,'M25 23H35V37H22V35H24V31H23V27H25Z')+
        path(light,'M22 17H23V25H22V30H21V23H22Z'));
    }
    if (hair===4) {
      back=mirror(path(ink,'M21 2H28V3H30V5H32V13H30V15H27V17H21V16H19V14H17V6H18V4H21Z')+
        path(dark,'M21 3H28V4H30V7H31V12H29V14H26V16H21V15H19V12H18V7H19V5H21Z')+
        path(h,'M21 3H28V4H29V9H27V11H24V13H20V12H18V7H19V5H21Z')+
        path(light,'M22 4H26V5H22V6H21V7H20V9H19V6H20V5H22Z')+
        path('#fbb94f','M27 5H29V7H28V10H26V13H24V15H22V13H23V12H25V9H27Z'));
    }
    if (hair===0) {
      // Swept fringe and the small part on the right, as in the boy reference.
      front=path(ink,'M36 1H51V2H54V3H57V5H59V7H60V9H62V12H63V22H62V25H58V24H55V23H52V22H50V21H48V19H47V17H46V15H35V16H33V17H31V18H29V18H30V16H27V17H25V18H23V19H22V21H21V24H18V22H17V16H18V13H19V11H21V9H23V7H25V5H28V4H30V3H33V2H36Z')+
        path(dark,'M36 2H51V3H54V4H57V6H59V9H61V12H62V21H61V23H55V22H52V21H50V19H49V17H48V15H47V14H32V15H27V16H25V17H23V18H21V20H20V22H18V16H19V13H20V11H22V9H24V7H26V6H29V4H33V3H36Z')+
        path(h,'M36 2H50V3H54V4H56V6H55V8H52V10H50V11H45V13H31V14H32V15H27V16H25V17H23V18H21V19H19V16H20V13H21V11H23V9H25V7H27V6H29V4H33V3H36Z M56 6H58V9H60V10H61V13H62V16H58V15H56V14H55V12H54V14H55V16H57V18H58V20H55V19H53V17H52V15H51V13H49V12H51V11H53V9H55V8H56Z')+
        path(mid,'M36 2H48V4H37V5H32V6H30V7H28V8H27V10H28V11H25V10H24V9H25V7H27V6H29V5H31V4H33V3H36Z M57 6H58V7H57Z M59 9H60V10H59Z')+
        path(light,'M45 6H51V7H54V9H51V8H50V7H45Z M42 6H44V7H42V8H41V7H42Z');
    } else if (hair===3) {
      // Straight bob with a gold barrette. The side locks cover the ears.
      front=mirror(path(ink,'M40 2H32V3H28V5H25V7H22V10H20V14H18V20H17V32H16V35H19V37H25V34H26V20H28V17H30V18H34V15H35V18H40Z')+
        path(dark,'M40 3H32V4H29V6H26V8H23V11H21V15H19V21H18V33H17V34H20V36H24V30H25V19H27V16H31V17H33V14H36V17H40Z')+
        path(h,'M40 3H33V4H29V6H26V8H23V12H21V16H20V22H19V32H21V28H22V32H23V20H24V16H26V12H27V15H31V16H32V13H33V11H34V13H36V16H39V12H40Z')+
        path(light,'M32 5H37V6H32V7H28V6H32Z M23 13H25V15H23V19H22V15H23Z M20 23H21V27H20Z'))+
        path(ink,'M52 12H60V16H52Z')+path('#ffc441','M53 13H59V15H53Z')+path('#fff5ad','M53 13H56V14H53Z');
    } else if (hair===1 || hair===4) {
      front=mirror(
        path(ink,'M40 1H35V2H31V3H29V4H27V5H25V7H24V9H23V12H22V17H21V23H24V24H25V28H26V23H27V21H28V20H30V19H33V18H34V19H37V18H38V19H40Z')+
        path(dark,'M40 2H36V3H32V4H29V6H26V8H25V10H24V13H23V17H22V22H24V23H25V21H27V19H30V18H33V16H34V18H37V16H38V18H40Z')+
        path(h,'M40 2H36V3H32V4H30V5H28V7H26V10H25V13H24V17H23V21H24V19H25V18H26V15H27V19H28V16H29V13H30V18H32V11H33V17H34V14H35V18H37V12H38V17H40Z')+
        path(light,'M36 2H39V3H36Z M32 3H35V4H32Z M30 7H32V9H31V11H29V10H28V9H30Z M32 10H34V11H32Z M39 9H40V10H39Z')+
        path(mid,'M26 12H27V14H26V15H25V13H26Z M36 6H38V7H36Z'));
    } else if (hair===2) {
      front=path(ink,'M18 23V17H16V15H18V11H20V9H18V7H24V5H28V2H32V3H36V5H38V3H41V1H46V4H51V3H56V5H55V7H59V9H61V12H63V15H61V23H58V25H57V21H54V19H50V16H48V18H45V20H42V17H39V15H37V17H34V19H30V17H28V19H26V21H24V24H22V25H20V23Z')+
        path(dark,'M19 22V16H18V15H19V12H22V9H20V8H26V6H29V4H33V5H36V7H39V4H43V2H45V5H52V4H54V6H53V8H58V10H60V13H62V14H60V22H58V20H55V18H51V15H47V17H44V18H43V16H40V14H36V16H33V18H31V16H27V18H25V20H23V22Z')+
        path(h,'M20 18V12H23V9H22V8H27V6H29V4H32V5H34V7H39V5H42V3H44V6H50V5H53V7H51V9H56V10H59V14H56V16H53V14H50V11H48V14H45V16H43V14H41V12H36V14H34V15H29V14H26V16H22V18Z')+
        path(light,'M25 11H27V9H31V8H34V10H30V11H28V13H25Z M38 9H41V10H38Z M48 8H51V9H48Z');
    } else {
      front=mirror(path(ink,'M40 3H31V4H28V5H25V7H23V9H21V12H20V16H19V24H23V20H25V17H27V15H32V16H35V14H38V16H40Z')+
        path(dark,'M40 4H31V5H28V6H26V8H24V10H22V13H21V17H20V23H22V19H24V16H26V14H32V15H34V13H39V15H40Z')+
        path(h,'M40 4H32V5H29V6H27V8H25V11H23V16H24V14H26V12H29V13H32V11H36V12H40Z')+
        path(light,'M29 7H34V8H30V9H28V11H26V9H28V8H29Z')+
        path(glint,'M35 7H37V8H35Z'));
    }
    return {back,front};
  }

  function features(expression) {
    const mouth='#75251b', blush='#ff976f';
    const open=path(eye,'M31 19H33V20H34V21H35V27H34V28H33V29H31V28H30V27H29V21H30V20H31Z')+
      path('#fffeff','M32 21H34V23H32Z');
    const closed=path(eye,'M29 25V23H30V22H31V21H33V22H34V23H35V25H33V24H32V23H31V25Z');
    const cheeks=mirror(path(blush,'M26 28H30V30H26Z'));
    const smile=path(mouth,'M36 31H44V34H43V35H42V36H38V35H37V34H36Z')+
      path('#ff7469','M38 34H42V35H38Z');
    const nose=path(shade,'M37 27H42V29H41V30H38V29H37Z')+
      path(sun,'M38 25H41V26H42V28H39V27H38Z');
    const heart=path('#c42d49','M28 21H29V20H31V21H33V20H35V21H36V25H35V26H34V27H33V28H31V27H30V26H29V25H28Z')+
      path('#ff6576','M29 21H31V22H33V21H35V24H34V25H33V26H31V25H30V24H29Z')+
      path('#fff5d9','M30 22H31V23H30Z');
    const grin=path(mouth,'M37 31H38V32H39V33H42V32H43V31H44V33H43V34H42V35H38V34H37Z');
    switch (faces[expression]) {
      case 'happy': return cheeks+mirror(closed)+nose+smile;
      case 'wink': return cheeks+open+`<g transform="translate(80 0) scale(-1 1)">${closed}</g>`+nose+grin;
      case 'focus': return mirror(path(eye,'M28 20H30V21H32V22H34V23H36V25H35V28H31V27H30V23H28Z')+
        path('#fff','M31 23H32V24H31Z'))+nose+path(mouth,'M37 33H39V32H43V34H40V35H37Z');
      case 'panic': return mirror(path(eye,'M29 21H31V22H32V23H34V24H35V26H33V27H31V28H29V26H30V25H32V24H30V23H29Z'))+
        nose+path(mouth,'M36 33H37V32H39V31H41V32H43V33H44V36H36Z')+
        path('#67d3ff','M53 22H54V24H55V26H56V28H55V29H52V28H51V26H52V24H53Z')+path('#fff','M52 26H53V28H52Z');
      case 'love': return cheeks+mirror(heart)+nose+smile;
      default: return mirror(open)+nose+path(mouth,'M38 31H42V32H43V35H42V36H38V35H37V32H38Z');
    }
  }
  function head(look) {
    const {back,front}=hairLayers(look);
    const ear=path(ink,'M19 22H24V31H19V30H17V29H16V24H17V23H19Z')+
      path(shade,'M19 23H22V30H19V29H18V28H17V24H19Z')+
      path(skin,'M19 23H21V26H20V29H18V28H17V24H19Z')+
      path(sun,'M18 24H20V25H18Z');
    // The pigtails leave a little more room at each side of the face.
    const inset=[1,4].includes(look.hair)?3:look.body===2?1:0;
    const face=mirror(path(ink,'M40 9H28V12H24V16H21V22H20V30H22V33H25V35H28V37H31V39H35V40H40Z')+
      path(shade,'M40 10H28V14H25V17H22V23H21V29H23V32H26V34H29V36H32V38H35V39H40Z')+
      path(skin,'M40 16H34V17H31V18H27V19H24V21H22V28H23V30H25V32H27V34H30V36H32V37H34V38H40Z'));
    return back+path(ink,'M23 30H57V37H50V39H30V37H23Z')+mirror(move(ear,inset,0))+
      `<g transform="translate(${inset*2} 0) scale(${1-inset/20} 1)">${face}</g>`+
      front+features(look.expression);
  }

  // Gold campus lettering follows a shallow arc. Use the bundled pixel font
  // for the fine print and simple shapes for the tiny book and shield.
  function print(shirt) {
    const pale=['#fff2ce','#ffd039','#41bc97','#f57089','#589bf5'].includes(shirt);
    const color=pale?'#19294b':'#ffbd16';
    const arc=(word,y,height,step,space)=>[...word].map((ch,i)=>{
      const dx=(i-(word.length-1)/2)*step;
      return ch===' '?'':`<text transform="translate(${40+dx} ${y+dx*dx*.012}) rotate(${dx*1.3})" font-size="${height}" textLength="${space}" lengthAdjust="spacingAndGlyphs">${ch}</text>`;
    }).join('');
    return `<g font-family="Jersey, sans-serif" fill="${color}" text-anchor="middle" shape-rendering="geometricPrecision">
      ${arc('THE UNIVERSITY OF',48,2.6,1.29,1.09)}
      ${arc('HONG KONG',53,6.3,2.87,2.65)}
      <text x="33.2" y="58.6" font-size="2.7">EST.</text><text x="46.8" y="58.6" font-size="2.7">1911</text>
      <path fill="none" stroke="${color}" stroke-width=".42" d="M37.8 54.7h4.4v3.1l-.6 1-1.6.9-1.6-.9-.6-1z M37.8 56h4.4 M40 56v3.6 M37 59l1 1 2 .6 2-.6 1-1"/>
      <path d="M38 55h1v.6h-1zm1.7 0h.6v.6h-.6zm1.3 0h1v.6h-1zm-2.7 1.7h1v1.4h-1zm2.4 0h1v1.4h-1z"/>
    </g>`;
  }

  function outfit({body,shirt,bag,bottom}) {
    const seam='#090f21', edge=mix(shirt,seam,.52), fold=mix(shirt,'#6886ae',.17);
    const pack=mirror(path(ink,'M23 43H33V64H21V63H20V49H21V45H23Z')+
      path(bag,'M23 45H28V63H22V62H21V50H22V47H23Z')+
      path(mix(bag,'#ffffff',.27),'M21 53H24V54H21Z M22 56H23V61H22Z')+
      path('#f6b93b','M22 54H23V56H22Z'));
    const pants=mirror(path(ink,'M40 63H25V74H26V79H27V81H29V82H33V83H39V78H40Z')+
      path('#645d68','M40 66H26V73H27V78H28V80H29V81H33V82H38V77H39V76H40Z')+
      path('#827b85','M27 69H32V70H40V74H35V73H33V72H32V73H33V74H35V75H36V76H37V82H33V81H29V80H28V78H27Z'));
    const skirt=mirror(path(ink,'M40 64H26V68H25V70H24V73H23V76H22V80H25V81H29V83H38V81H40Z')+
      path(skin,'M30 80H37V82H30Z')+
      path('#414259','M40 66H27V69H26V71H25V74H24V77H23V79H27V80H40Z')+
      path('#72748a','M29 68H32V71H31V74H30V78H26V76H27V73H28V70H29Z M35 68H38V79H33V75H34V71H35Z')+
      path('#ffc04d','M24 76H28V77H33V78H40V79H33V78H28V77H24Z'));
    const tee=mirror(path(seam,'M40 38H32V37H26V39H24V43H21V46H19V48H18V51H21V52H24V54H25V61H24V68H27V69H32V70H40Z')+
      path(shirt,'M40 40H34V39H27V40H25V44H22V47H21V49H20V50H23V51H25V52H26V61H25V67H28V68H33V69H40Z')+
      path(edge,'M26 40H28V46H27V50H26V53H25V47H26Z M25 52H22V51H25Z M26 66H30V67H35V68H28V67H26Z')+
      path(fold,'M27 59H28V61H30V63H32V64H34V65H37V66H32V65H29V64H27Z M23 44H24V47H23V49H22V50H21V48H22V46H23Z')+
      path(seam,'M31 38H34V39H40V46H38V45H37V44H35V43H34V42H33V41H32V40H31Z')+
      path(fold,'M32 39H35V40H37V41H39V43H40V45H39V44H38V43H36V42H35V41H33V40H32Z')+
      path(skin,'M35 39H40V44H39V43H38V42H37V41H36V40H35Z')+
      path(bronze,'M34 39H40V40H34Z')+path(shade,'M36 40H40V41H36Z'));
    const fists=path(ink,'M20 30H26V31H28V32H29V34H30V38H28V40H26V41H25V43H24V45H23V47H22V49H21V50H17V49H16V48H15V46H14V42H15V40H17V38H16V33H17V32H19V31H20Z')+
      path(skin,'M20 31H26V32H28V34H29V38H27V39H25V40H24V43H23V45H22V47H21V49H17V48H16V46H15V42H16V41H17V40H19V39H18V38H17V33H18V32H20Z')+
      path(shade,'M18 38H20V39H25V40H23V41H20V40H18Z M17 48H21V49H17Z')+
      path(sun,'M20 32H24V33H25V35H24V36H23V37H20V36H19V35H18V33H20Z');
    return pack+(bottom?skirt:pants)+tee+print(shirt)+mirror(move(fists,body===2?1:0,0));
  }

  function svg(view,art) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`;
  }
  function player(raw) {
    const look=clean(raw);
    return svg('0 0 80 84',outfit(look)+head(look));
  }
  function sample(field,i,look) {
    if(field==='hair') return svg('7 -2 66 46',head({...clean(look),hair:i,expression:0}));
    return svg('21 9 38 34',path(ink,'M27 11H53V13H56V16H58V35H56V38H53V40H27V38H24V35H22V16H24V13H27Z')+
      path(skin,'M27 13H53V15H55V17H56V34H54V37H52V38H28V37H26V34H24V17H25V15H27Z')+
      move(features(i),0,-2));
  }
  return {preset,clean,player,sample,styles,faces,dyes,shirts,bags};
})();
if(typeof module!=='undefined') module.exports=Student;
