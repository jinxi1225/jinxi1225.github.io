// Original pixel UI. Icons share one outline colour so they stay clear at 20 px.
const UI = (() => {
  const ink = '#16213f';
  const paths = {
    play: '<path d="M4 1h3v1h2v2h3v2h3v2h3v4h-3v2h-3v2H9v2H7v1H4z"/><path fill="#fb6336" d="M6 4h1v1h2v1h2v2h3v1h2v2h-2v1h-3v2H9v1H7v1H6z"/><path fill="#ffe3a9" d="M6 4h1v1h2v1h2v2H9V7H7v5H6z"/>',
    resume: '<path d="M1 3h3v2h2v2h2V3h3v2h2v2h2v2h2V3h2v14h-2v-6h-2v2h-2v2h-2v2H8v-4H6v2H4v2H1z"/><path fill="#57c4cc" d="M3 6h1v2h2v1h2v2H6v1H4v2H3zm7 0h1v2h2v1h2v2h-2v1h-2v2h-1z"/>',
    book: '<path d="M1 3h2V2h5v1h2v1h1V3h2V2h5v1h2v14h-7v1H8v-1H1z"/><path fill="#49aedb" d="M2 5h7v10H2zm10 0h7v10h-7z"/><path fill="#fff6ce" d="M3 4h5v1h1v9H7v-1H3zm9 1h1V4h4v9h-3v1h-2z"/><path fill="#d16b49" d="M5 4h2v6L6 9l-1 1z"/><path fill="#8496b6" d="M13 7h3v1h-3zm0 3h3v1h-3z"/>',
    map: '<path d="M1 4h2V3h2V2h3v1h3v1h2V3h2V2h4v14h-2v1h-2v1h-3v-1H9v-1H7v1H5v1H1z"/><path fill="#f5d071" d="M3 6h2V5h2v9H5v1H3zm10 0h2V5h2v9h-2v1h-2z"/><path fill="#79d498" d="M7 4h1v1h3v1h2v9h-2v-1H9v-1H7z"/><path fill="#5aa4d5" d="M3 11h3v-1h2v1h2v1h4v1h3v1h-4v-1h-3v-1H7v1H3z"/><path fill="#b83737" d="M10 2h5v1h1v4h-1v1h-1v1h-1v2h-1V9h-1V8h-1V7H9V3h1z"/><path fill="#fffde2" d="M12 4h2v2h-2z"/>',
    gear: '<path d="M7 1h6v3h2V3h2v2h1v3h2v5h-3v2h1v2h-2v1h-3v2H7v-3H5v1H3v-2H2v-3H0V8h3V6H2V4h2V3h3z"/><path fill="#829cb5" d="M9 3h2v2h3v1h2v3h2v2h-2v3h-2v1h-3v3H9v-3H6v-1H4v-3H2V9h2V6h2V5h3z"/><path fill="#d0e6e6" d="M9 3h2v2h3v1H9v1H7v2H5v1H2V9h2V6h2V5h3z"/><path d="M8 7h4v1h1v4h-1v1H8v-1H7V8h1z"/><path fill="#fff5cf" d="M9 9h2v2H9z"/>',
    sound: '<path d="M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11-1h2v2h1v4h-1v2h-2v-2h1V8h-1zm3-3h2v2h1v2h1v6h-1v2h-1v2h-2v-3h1v-2h1V8h-1V6h-1z"/>',
    mute: '<path d="M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11 0h2v2h2V7h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V9h-2z"/>',
    globe: '<g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="8"/><ellipse cx="10" cy="10" rx="3.5" ry="8"/><path d="M2 8h16M2 12h16"/></g>',
    arrow: '<path d="M6 2h3v2h2v2h2v2h2v4h-2v2h-2v2H9v2H6v-4h2v-2h2V8H8V6H6z"/>',
    close: '<path d="M3 3h3v2h2v2h4V5h2V3h3v4h-2v2h-2v2h2v2h2v4h-3v-2h-2v-2H8v2H6v2H3v-4h2v-2h2V9H5V7H3z"/>',
    pause: '<path d="M4 3h4v14H4zm8 0h4v14h-4z"/>',
    restart: '<path d="M1 2h2v3h2V3h3V2h5v1h3v2h2v3h1v5h-2v3h-3v2H7v-1H4v-3H3v-2h3v2h2v1h5v-1h2v-2h1V9h-1V7h-2V5H8v1H6v2h3v2H1z"/>',
    lock: '<path d="M6 1h8v2h2v5h2v10H2V8h2V3h2zm1 3v4h6V4z" fill-rule="evenodd"/><path fill="#fff1c6" d="M9 11h2v4H9z"/>',
    star: '<path d="M9 0h2v3h2v3h6v4h-2v2h-2v3h1v4h-4v-2H8v2H4v-4h1v-3H3v-2H1V6h6V3h2z"/><path fill="#ffb21b" d="M9 5h2v2h2v1h4v1h-2v2h-2v3h1v2h-2v-1H8v1H6v-2h1v-3H5V9H3V8h5V7h1z"/><path fill="#fff278" d="M9 5h2v3H9v2H7v1H5V9H3V8h5V7h1z"/>',
    clock: '<path d="M6 1h8v2h3v3h2v8h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zm0 3v2H4v8h2v2h8v-2h2V6h-2V4z" fill-rule="evenodd"/><path d="M9 5h2v4h3v2H9z"/>',
    plus: '<path d="M8 2h4v6h6v4h-6v6H8v-6H2V8h6z"/>',
    minus: '<path d="M2 8h16v4H2z"/>',
    info: '<path d="M8 2h4v4H8zm-2 6h6v7h2v3H6v-3h2v-4H6z"/>'
  };
  const icon = name => `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 20 20" fill="currentColor" shape-rendering="${name==='globe'?'geometricPrecision':'crispEdges'}">${paths[name]}</svg>`;

  // Stacked arcade lettering. Each binary row describes one line of pixels.
  const letters = {
    R:[126,127,99,126,124,110,103], U:[51,51,51,51,51,63,30],
    N:[195,227,243,219,207,199,195], H:[51,51,51,63,51,51,51],
    K:[99,102,108,120,108,102,99], e:[0,0,30,51,63,48,31], r:[0,0,27,31,24,24,24]
  };
  function word(label,x,y,w,h,color,side) {
    let path='', col=0;
    for(const letter of label) {
      const width = Math.max(...letters[letter]).toString(2).length;
      letters[letter].forEach((bits,row)=>{
        for(let i=0;i<width;i++) if(bits & (1<<(width-i-1))) path+=`M${col+i} ${row}h1.02v1.02h-1.02z`;
      });
      col+=width+1;
    }
    // Draw all strokes behind all letter faces to avoid visible internal seams.
    const id = 'face'+y+'x'+x;
    return `<g transform="translate(${x} ${y}) scale(${w/(col-1)} ${h/7})">
      <defs><path id="${id}" d="${path}"/></defs>
      <g fill="${ink}" stroke="${ink}" stroke-width="1.28"><use href="#${id}" y=".85"/><use href="#${id}"/></g>
      <use href="#${id}" fill="${side}" y=".51"/><use href="#${id}" fill="url(#${color})"/>
    </g>`;
  }
  const sparkle=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="#fff7a5" stroke="${ink}" stroke-width="3" d="M0 -19h5v9h5v5h9V5h-9v5H5v9H-5v-9h-5V5h-9V-5h9v-5h5v-9Z"/>`;
  const title=zh=>zh?'奔跑吧！HKUer':'Run HKU Run';
  function logo(zh) {
    return `<svg class="logo" role="img" aria-label="${title(zh)}" viewBox="0 0 620 293" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="snow" x1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".59" stop-color="#fffef3"/><stop offset=".6" stop-color="#d4f2ff"/><stop offset="1" stop-color="#a4ddf6"/></linearGradient>
      <linearGradient id="sun" x1="0" x2="0" y2="1"><stop stop-color="#fff797"/><stop offset=".26" stop-color="#ffdf43"/><stop offset=".56" stop-color="#ffd02b"/><stop offset=".565" stop-color="#ffb318"/><stop offset="1" stop-color="#ff9612"/></linearGradient>
    </defs>
    <g transform="translate(12 16) rotate(-4 305 128) skewX(-7)">
      ${zh ? `<g text-anchor="middle" font-family="sans-serif" font-weight="1000" font-size="105" transform="translate(326 90) scale(1.18 1)" stroke-linejoin="round">
        <text y="6" fill="${ink}" stroke="${ink}" stroke-width="17">奔跑吧！</text>
        <text fill="url(#snow)" stroke="${ink}" paint-order="stroke" stroke-width="14">奔跑吧！</text>
      </g>` : word('RUN',53,9,249,81,'snow','#598dcd')+word('HKU',348,9,213,81,'snow','#598dcd')}
      ${word(zh?'HKUer':'RUN',124,109,372,81,'sun','#d65419')}
      <path stroke="${ink}" stroke-width="6" fill="#ffda42" d="M18 120h79v15H18zM42 151h55v12H42zm481 -31h79v15h-79zm0 31h55v12h-55z"/>
      ${sparkle(20,55,.95)}${sparkle(34,23,.5)}${sparkle(587,59,.9)}${sparkle(577,92,.45)}
    </g>
    <g transform="translate(310,235) rotate(-3)" stroke="${ink}" stroke-width="5">
      <path fill="#ba3234" d="M-120 -10h-49l12 18 -12 19h54l12 -12h206l12 12h54l-12 -19 12 -18h-49z"/>
      <path fill="#ff5342" d="M-129 -24h258v44h-258z"/>
      <path fill="none" stroke="#ff9c61" stroke-width="3" d="M-126 -20h253"/>
      <path fill="none" stroke="#c63033" stroke-width="5" d="M-126 15h253"/>
      <text x="0" y="8" fill="#fffeed" stroke="none" text-anchor="middle" font-family="sans-serif" font-weight="1000" font-size="${zh?25:23}" letter-spacing="${zh?1:0}">${title(!zh)}</text>
      ${sparkle(-102,-2,.55)}${sparkle(102,-2,.55)}
    </g></svg>`;
  }
  return {icon, logo, title};
})();
