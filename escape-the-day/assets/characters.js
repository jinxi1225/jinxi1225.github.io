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

  const teammate = sprite({
    c:'#35253b', C:'#52384a', m:'#835044', M:'#c77143',
    G:'#36536d', g:'#338688', f:'#55c7a1', F:'#adf5b9', Y:'#d8702f',
    v:'#667493', V:'#d2e8f4'
  }, [[0,0,`
    .............###..##
    ...........##mCc##C#
    ........###mMMmmCmmC##
    .......#mmMMmmmCCCmmmC##
    ......#mMMmmmmCCmCCmmmCC#
    .....#mMmmmmmCCmmCCCCCmC#
    ....##mmCmmCCCmmCCCcCmmCC#
    .....#mCCmCCCCCCCcCccCCCc#
    ....#CCCCcCCCcccSScCcccCc#
    ....#CcCcCcccSSsssScccCCcc#
    ....#cccccSSsssllllSscccc#
    .....#c#HHHslllHHHHss#cc#
    .....##llllslllllllls#c#s#
    ......#sKKKllKKKKllsls#ls#
    ......#sKKlllKKlllllsSsS#
    ......#srrllllllrrssS###
    .......#slllllHllssS##gg#
    ........##sHHHssSS##gfffg#
    ...####..#########ggffFfg#.####
    ..#VVvv###fgFFFgggffggfgG##WWWW#
    ..#Kccv#sggG#fg#ffgfffgG#VvvvvV#
    ..#cccv#sSgG#ff#ffgfggg#sYYYYY#
    ..#ccvc#s#gf#ff#ff#gggg#slYWWY#
    ..#sssc##gff#gg#ff#fggg#ssYWWY#
    ...#ssS#ggfffffffgg#####SYYYY#
    ....####ggggggggggg#.....####
    ........#BBBBnBBBBB#
    .........#nnn##nnnn#
    .........#nnn#.#nnn#
    ........#GvvG#.#vGGG#
    .......#WWWWW##WWWWW#
    ........#####..#####
  `]]);

  const dragon = sprite({
    f:'#a4f5b7', F:'#eaffc6', g:'#3dd6b4', G:'#23a49f', m:'#276781',
    O:'#ef8237', Y:'#ffb53e', L:'#fff1ad', o:'#cc482e', R:'#f13e53'
  }, [[0,1,`
    ....................##
    ........##.........#Y#
    .......#Y#..#####.#LY#
    .......#LY##ggffg#LYY#
    .......#LYYfFFFFf#YYO#
    ......##OYOfffffg#YO#O#
    .....#ff##fffffggg##gOO#
    ....#fFfffgffgggggggg#Y#...###
    ....#ffggggggggggggggG#...#ff#
    ....#fg#gggggg##gggggG#..#fgG#
    ....#g#W#gggg#W#gggggG###fgG#
    ....#g#KKggggKK#ggggGm#ggfG#
    ....#g#KKggggKK#gGGGG#ggYmG##
    ...#gggggggggggggrrrG#gOYyGG#
    ...#fg#g#ggggggggggG##Gm#Om#
    .o.#ffgggg####gggG##mGm#.##
    oY..#gg###WWWP#ggGggGm#
    oL.o.##WWPHHWW#GgffgG#
    oY.Y.#WWHHHHHW#GfFfgG#
    oY.Y.#HHHHHHHP#GffgGG#...##
    oL.o.#HHRRRRRP#GggGGm###yf#
    oY...#PRrrrrRP#G##gmG#OYfg#
    .o....#PRRRRP#LLL#GGGGGggG#
    .......######LLLLL#GGggGGm#
    ........#f#LLLLLss#GmGGmm#
    .......#ffg#ssssss#fgGm##
    .......#fgGm##sss#fgGm#
    .......#WWWGG####fggGG#
    ........#####...#WWWG#
    .................####
  `]]);

  const granny = sprite({
    f:'#fcaae0', F:'#fff3eb', g:'#ce62ad', G:'#954984', m:'#663964',
    A:'#bfe5f6', V:'#eff4ff', v:'#c3c3da', c:'#8482ab', C:'#575277',
    o:'#de8735', L:'#feeca8', Z:'#439060', z:'#97d459'
  }, [[0,0,`
    ..................######
    ................##VWWVvv#
    ...........######VVvVvvcC#
    ........###VVVVvv##vvvccC#
    ......##VWWVVVvvvvv#ccCC#
    .....#VWWVVvvvVVvvvc###g#
    ....#VWVVvvv#cVVVVVvcc##
    ....#VVvvv##s##vvvvvcCc#
    ...#VVvv##SSssS##vvccCc#
    ...#Vvc#ssssllsss##cccC#
    ...#vc#HHslllsHHHss#cc#
    ...#c#ssllsllsllsss#Cc#
    ...#c#KKKllllKKKKss##Ss#
    ....#d###dssd###d####sS#
    ...#VWWA#dd#VWWVA#sS#SS#
    .##.#AA#sSss#AAA#rrs#y#
    #ls#.#rllHHHllsrlSS###
    #ss#..#slHrHssssS##g#
    #ssS####sHHHssSS#fggg#
    .#sss#gf########gfgGg#.....##
    .#SSS#gggWWFWWggggggG#..##Zz#
    ..###GGggggfyggg#ssSg#.#zZzZ#
    .....##Ggfgfgggg#slss##ZzZo#
    ......#Ggggfygggg#y##y##Zy#
    ......#GgggfgggG#LyLLyLLLLo#
    .....#GGGggfyggg#LyLLyLLyyo#
    .....#mmmmmmmmmm#LyLLyLLyyo#
    ......#CCCCCcCCC#LyLLyLLyyo#
    ......#CCCCCCCCC#yyyyyyyyoo#
    .......#SS#..#SS###########
    ......#gmm#.#gmm#
    ......####..####
  `]]);

  const enemies = [boar,assistant,teammate,dragon,granny];
  function enemy(k) { return enemies[k] || boar; }
  return {player, enemy};
})();
