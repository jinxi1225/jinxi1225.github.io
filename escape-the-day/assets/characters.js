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

  function tint(value, target, amount) {
    const n = parseInt(value.slice(1),16);
    const channels = [16,8,0].map(b => Math.round(((n>>b)&255)*(1-amount) + ((target>>b)&255)*amount));
    return '#' + channels.map(v => v.toString(16).padStart(2,'0')).join('');
  }

  const face = [7,7,`
    ...###############
    ..#dSSSSSSSSSSSSSS#
    ..#SSsssssssssssss#
    .##SsssHHHsssssHHs#
    #s#Sssssssllllllls#
    #lSsSsll#Wlllll#Wl#
    #sdsSsllKKlllllKKl#
    .#SsSsllKKlllllKKl#
    ..##SslrrllHllHlrr#
    ....#SssllllHHlls#
    .....##Sssllllss#
    .......#########
  `];
  const haircuts = [
    [5,0,`
      .........##....##
      .......##jh####j#
      .....##jjjhhhjjj####
      ..###jjJJjjjjhhhhjjjh##
      ..#jJJjjjJjjjhjhhhjhhh#
      ...#jjjhjjjjhhhhhhHhhh#
      ..#jjhhjjjhhhHhhhhHhhhH#
      .#jjhhhjjhhHHhhHhhhHhhH#
      .#jhhhHhhHHHhhHSHhhHhhH#
      ##hhhHhhHHHhhHSsShhHHhh#
      #HhhHhhHHHHSssssSHhHSHH#
      .#HHHhHHH#SssssssSHSsS##
      ..#HHHHH#............
      .....#H#............
      .....#H#............
      ......#..............
    `],
    [7,1,`
      ......#########
      ....##jjjjjjjjh##
      ...#jJJjjjjjjjjjh#
      ..#jJJjjjhjjjjjjjh#
      .#jjjjjhhjjjjjjhhHh#
      .#jjjjhhjjjjhhhhhHh#
      #jjhhhhjjjhhhHhhHhhH#
      #hhHhhhhhhhHhSShHhhH#
      #hhHhhhHHhSssssShHhH#
      #HhhHHHSSsssssssSHHH#
      .#HHHHs..........SHH#
      ..#HHH#............##
      ...#H#............
      ....#..............
    `],
    [5,1,`
      ........########
      ......##jjjjjjjh##
      .....#jJJjjjjjjjjh#
      ....#jJJjjjjhjjjjjh#
      ...#jJjjjjhhjjjjjjhH#
      ...#jjjjjhhjjjjjhhhH#
      ..#jjjjjhhhjjhjhhhhhH#
      ..#jjhjhhhhhHhhHhhHhH#
      ..#hhhhhhhHhHhhHhhHhH#
      ..#hhhhhhHShHhHHHHHHH#
      ..#hhhhhhHSSSSSSSSSSS#
      ..#hhhhhH#...........
      ..#hhHhH#..........
      ..#hhHhH#...........
      .#hhhHhH#...........
      .#hhHHhH#...........
      .#HHH#HH#...........
      ..###.##............
    `],
    [0,0,`
      ....####.............
      ...#jJjh##...#######
      ..#jJJjjhh###jjjjjjh##
      .#jJjjhhyp#jJJjjjjjjjh#
      .#jjhhhhp#jJJjjjjjjjjjh#
      #jjhhhhh#jjjjjjjjjjjjhhh#
      #jhhhHH#jjjjjjjjhhjjhhhhh#
      #hhhhH##jjhjjjhhhhhHhhhhH#
      #hhhH#.#hhjjhhhhhHSSHHhhH#
      #hhH#..#hhhhhhHSSssssSHhH#
      #hhH#..#HhhHHSSsssssssSHH#
      #hhH#...#HHHH#..........##
      .#hH#.....#HH#..........
      .#hH#......#H#..........
      .#hH#.......#...........
      #hhH#...................
      #hH#....................
      #H#.....................
      .#......................
    `]
  ];

  const body = [0,12,`
    .....#####
    ....#ffggg#
    ...#ffggggg#
    ...#fgggggGG#
    ..#FgggggGG##
    ..#fgGGGGG##..............###
    ..#gG#####tu#######......#sls#
    ..#g#yfg#tuuufg#Ttu######lllls#
    ..#g#ggg#TTTT#fg#tttt#SSsssss#
    ..#GGggG#SSss#gg#tttT#SSSS###
    ...#GGGG#slllsgG#tttu####
    ....#####Ssss#gG#ttut#
    ....###.#n###B#####TT#
    ...#qpp#bBBnbbNbbbbbB#
    ..#pPpWs#Bnn##bBB#bBBb#
    ..#PpPWsS##...###.#sss##
    ..#WpP###..........#sWqp##
    ...#WW#.............#qWppp#
    ....##..............#WWWWW#
    .....................#####
  `];

  // A broader tee and athletic shorts, or a fitted tee and pleated skirt.
  const builds = [
    [],
    [[7,18,`
      ..#tu#
      .#tuuufg#Ttu#####
      .#tttt#fg#ttttt#S
      #TTTTT#gg#ttttT#S
      #qpppp#gg#ttttt#
      #slllsggG#ttuWT#
      .#sss#gG##ttttT#
      .#n###B####TTTT#
      #bBNbbBBbbbbbbbB#
      #bBBnn##nBBB#bBBB#
      .#nn##..####.#sWq#
    `]],
    [[8,18,`
      ..#tu#
      .#tuufg#Ttu#####
      .#TTT#fg#tttT#
      .#SSs#gg#ttt#
      .#sllsgG#tttT#
      .#Sss#gG#TTTT#
      .#S##nBBBBBBn#
      #bBBbBNbNbBNbB#
      #BBbBnBbBNbBBbb#
      .###n#BBbBBn#ss#
      ......#####
    `]]
  ];

  const accents = [
    [],
    [[15,11,'HH......HH']],
    [[9,7,`
      ..y..
      .yWy.
      ..y..
    `]]
  ];

  function player({body:build=0,hair=0,shirt='#fff2ce',bag='#ef5141'}={}) {
    const t = /^#[a-f0-9]{6}$/i.test(shirt) ? shirt : '#fff2ce';
    const g = /^#[a-f0-9]{6}$/i.test(bag) ? bag : '#ef5141';
    const palette = {
      t, T:tint(t,0x463354,.28), u:tint(t,0xffffff,.65),
      g, G:tint(g,0x4b163f,.53), f:tint(g,0xffedab,.42), F:tint(g,0xffedab,.75)
    };
    return sprite(palette,[body,...(builds[build] || []),face,haircuts[hair] || haircuts[0],...(accents[build] || [])]);
  }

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
