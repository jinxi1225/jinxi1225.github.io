// Original 32 × 32 sprites. Dots let lower layers show through.
const Characters = (() => {
  const colors = {
    '#': '#241d35', W: '#fffdf4', K: '#171628',
    H: '#492738', h: '#793b32', j: '#ad5633', J: '#e28a47',
    d: '#ac4d49', S: '#f29561', s: '#ffca8b', l: '#ffe0a5', r: '#ff846d',
    P: '#922d45', p: '#e83b3b', q: '#ff6551', Q: '#ffb675',
    n: '#2c3161', B: '#3458a0', b: '#4285cb', N: '#73bcf2',
    y: '#ffcb43', w: '#ded5c8', a: '#917987'
  };

  // Merge adjacent pixels into one stroke per run and one path per colour.
  function sprite(palette, layers) {
    const pixels = Array.from({length:32}, () => Array(32).fill('.'));
    for (const [x,y,art] of layers) {
      art.trim().split('\n').forEach((row,j) => {
        [...row.trim()].forEach((c,i) => {
          if (c !== '.') pixels[y+j][x+i] = c;
        });
      });
    }
    const paths = new Map();
    pixels.forEach((row,y) => {
      for (let x=0; x<32;) {
        const c = row[x], start = x++;
        while (x<32 && row[x] === c) x++;
        if (c === '.') continue;
        const color = palette[c] || colors[c];
        paths.set(color, (paths.get(color)||'') + `M${start} ${y}h${x-start}v1H${start}z`);
      }
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">' +
      '<path fill="#211830" opacity=".23" d="M9 28h14v1h5v2h-6v1H10v-1H4v-2h5z"/>' +
      [...paths].map(([c,d]) => `<path fill="${c}" d="${d}"/>`).join('') + '</svg>';
  }

  // The student uses a larger grid than the 32px original enemies.
  const player = Student.player;

  const boar = sprite({
    H:'#472534', h:'#6d3532', j:'#985037', J:'#cf7541', m:'#663646',
    L:'#fff2b8', O:'#cea173', P:'#a23843', p:'#e76458', q:'#ff9b6a',
    D:'#c89161'
  }, [[0,2,`
    .............##....###
    ........######h####jh#.###
    ......##jjjjjhjjjjjjh##hh#
    ....##jJJJjjjjjjjhhhhhHh#
    ..##HJjjjjjjjhhhHH####hh##
    .#hjhjjjjjjhhHH###jjjh#hhh#
    .#hHHhhjjjjhH##jJJjHhh#jjhh#
    .#HHhHhhhhhhH#jhhmmhhH#jjjhh#
    ..#Hh#HhhJjjhH#hPPhhH#hjhhjh#
    ...#h##hjjHHHHHHHHH##hhHHhhh#
    ...#hKK#hH######HHHhhhhhhhhh##
    ..#h#WW##H###WWW#HhhhjhhHhhHh#
    .#Hh#WKK#H#WKKWW#HhhhhHHHhhHh#
    ##hhH###hH#wKKw#JjjhhhHHhhhHH#
    #L#HHHHHHHH####hjhhh##HHhhHHH#
    #W#######hhhhhhJJhH#W#HhhHHH##
    #W#QQqqqq##hhhhhhH#WL#HHHHHH#
    #Lqpppppppq#HHHH##WLL##HHHHH#
    .#ppHHppHHp#####WWLL##HHHHH#
    .#ppKKppKKp#LLLWWLO#HHH#HH##..D
    .#Ppppppppp#OLOOO##H##Hh##..DLWD
    ..##PPPPP##H#####HhhH##hh#..DLLD
    ....######hhHH##hHhhH###hH#..DD
    ....#hH#.#hH#.#hHhhH#..#hH#..D
    ...#Hhh#.#HH#.#HHHH#.D.#aa#DLD
    ..#aHHH#.#aa#.#HHHH#DL#KKK#LD
    ..#Kaa#..####.#Haa#DWWD###LLD
    ...###........#KKK#DLLD..DDD
    ...............###..DD
  `]]);

  const assistant = sprite({
    c:'#3c3857', C:'#605774', v:'#9386a1',
    V:'#7cd2ec', A:'#d8f7ff', J:'#df742c', Y:'#ffac32'
  }, [[0,0,`
    ............########
    .........###vCCcccCc##
    .......##vCCCccCCccccc##
    ......#vCCcccCCccccccccc#
    .....#CCCccccc#ccccc#ccc#
    ....#CCccccc##s#cccc#ccc#
    ....#ccccc##SSls#ccccc#c#
    ....#ccc##sssllls#ccccc##
    ....#cc#HHsslllHHH##ccc#
    ....#c#sssHslHHsllls#cc#
    ...#######s##########cc#
    ...#AAWAW##AAAWAW#cc##ss#
    ...#AKKAA##AKKAWA####ssS#
    ...#VKKVV#s#KKVVV#ls#sdS#
    ....#####ls######slsSss#
    .....#sllsllsllrrlsSS##
    ......#sllHHHllllsS##
    .......##HsssHssS##.#####
    ..###....###SS###..#JYyYy#
    .#lllss###nWppWnB##WWWWWw#
    ..##sssS#BbWPPWb##wwwwwwa#
    ...#sSSS#BBnppn#YyyyyyyYJ#
    ....#####BnWppW#yYWWWYYJ#S#
    .......##BnWPPW#yYYYYYJ#sl#
    ........#Bnnnnn#yYYYYYJ#ss#
    ........#nnnnnn#YYYYYJJ###
    ........#ccccc#########
    .........#ccc##.#ccc#
    ........#ccc#...#ccc#
    .......#aHHH#..#aHHH#
    .......#HHHH#..#HHHH#
    ........####....####
  `]]);

  // The supplied SVG has three 500 × 500 frames, in level order.
  function enemy(k) {
    if (k === 0) return boar;
    if (k === 1) return assistant;
    return `<span class="pursuer-art pursuer-${k}" aria-hidden="true"></span>`;
  }
  return {player, enemy};
})();
