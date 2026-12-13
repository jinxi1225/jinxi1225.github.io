// 手绘关卡。每个字符是一格，每行长度和行数必须相等。
// 所有关卡共用 P 学生、E 追逐者、X 出口、. 地面、a/b/c 三种道具。
// tiles 是该场景专用图例。每个值依次为美术编号、规则编号。
// # 永久障碍，1/2 障碍耐久，s 减速地形，b 可通行掩护。
// par 是二星回合上限，gold 和 budget 分别是三星回合上限与道具消耗上限。
const LEVELS = (function createLevels() {
  const layouts = [
    {
      name: 'Mountain Escape', time: '08:00', theme: 'forest',
      enemy: 'Wild Boar', cn: '山道野猪',
      skill: { cooldown: 3, range: 5, length: 3 },
      names: ['Portable Breakfast Bag', 'Stone', 'Branch'],
      zhn: ['便携早餐袋', '石块', '树枝'],
      modes: [['lure'], ['clear', 'stun'], ['clear', 'trap']],
      par: 18, gold: 14, budget: 2,
      tiles: {
        '#': ['tree', '#'], T: ['trunk', '2'], t: ['trunk', '1'], O: ['rock', '2'],
        '~': ['slope', 's'], B: ['bush', 'b']
      },
      // 往上捡早餐触发预警。左侧捡石走近道，也可以引开野猪，绕到右侧。
      map: [
        '##....X#',
        '#..##...',
        '..~..B.#',
        '#t##t###',
        '.bc.b#O.',
        '#..T..~c',
        '.a....E.',
        '.P.#B..#'
      ]
    },
    {
      name: 'Deadline Is Coming', time: '10:00', theme: 'library',
      enemy: 'Deadline-Chasing TA', cn: '紧盯 Deadline 的助教',
      skill: { period: 3, length: 2 },
      names: ['Heavy Book', 'Stack of Assignments', 'Library Cart'],
      zhn: ['厚重书本', '一沓作业', '移动书推车'],
      modes: [['clear', 'barrier'], ['trap'], ['clear', 'barrier']],
      par: 23, gold: 18, budget: 3,
      tiles: {
        '#': ['shelf', '#'], '@': ['desk', '#'], B: ['books', '1'],
        '~': ['stairs', 's'], D: ['divider', '1']
      },
      // 西侧走廊与东侧过道都需要打开隔断，注意助教的预判。
      map: [
        '.....#..X#',
        '.#D#...#..',
        '...#DD.#..',
        'D#D#.#..D#',
        '.#..D###..',
        '.#.~~..c#.',
        '.ba.#E..#.',
        '.c..#.#.b.',
        '.Pa.D.B...',
        '#..~..##@#'
      ]
    },
    {
      name: 'Group Project Nightmare', time: '13:00', theme: 'classroom',
      enemy: 'Free-Riding Trio', cn: '划水三人组',
      skill: { cooldown: 4, range: 3 },
      names: ['Draft Papers', 'Marker Bucket', 'Portable Whiteboard'],
      zhn: ['草稿纸捆', '马克笔桶', '便携白板支架'],
      modes: [['clear', 'hide'], ['trap'], ['clear', 'barrier']],
      par: 31, gold: 27, budget: 3,
      tiles: {
        '#': ['desk', '#'], L: ['papers', '1'], W: ['whiteboard', '2'],
        H: ['chairs', '1'], Q: ['partition', '1']
      },
      // 西侧是讲义，东侧是隔断。先决定往哪走，再决定用哪件道具摆脱三人组。
      map: [
        '##..W..#..##',
        '.Pc....Q#...',
        '.a##L#a##W..',
        'c.#.b.EQ..#.',
        '.a.....#H.#.',
        'L###LW##..#.',
        '.H##...b#...',
        'L###L#.###L#',
        '..L#.L#..H..',
        '.....#..W.#.',
        '.##..#....X.',
        '........##..'
      ]
    },
    {
      name: 'The Roaring Monster', time: '16:00', theme: 'expo',
      enemy: 'Roaring Dragon', cn: '咆哮奶龙',
      skill: { cooldown: 3, range: 4 },
      names: ['Soundproof Foam', 'Heavy Folder', 'Large Poster Board'],
      zhn: ['隔音海绵块', '厚重文件夹', '大型海报板'],
      modes: [['shield', 'clear'], ['clear', 'interrupt'], ['clear', 'barrier']],
      par: 32, gold: 25, budget: 2,
      tiles: {
        '#': ['panel', '#'], O: ['pillar', '#'], S: ['stand', '1'], H: ['stand', '2'], V: ['speaker', '1']
      },
      // V 是音箱，海绵能封音。H 是双层展板，文件夹和海报板都能移开它。
      map: [
        '##....#.....X#',
        '..O.#...##.#..',
        '.#..#S#....#..',
        '.#.O...O#..#.S',
        'V####H###V##H#',
        '.O....b.......',
        '.##.#.O.##S.#.',
        '..c.#....#...a',
        '..OH#VS#HO.##V',
        '......E#...#..',
        '.##b.a...#...c',
        '..S.###.##.O..',
        '#.Pa....S...#.',
        '#...O.#...##..'
      ]
    },
    {
      name: 'MTR Rush Hour', time: '19:00', theme: 'mtr',
      enemy: 'Lecturing Granny', cn: '说教老奶奶',
      skill: { cooldown: 3, length: 3 },
      names: ['Carry-on Luggage', 'Shopping Bag', 'Folding Umbrella'],
      zhn: ['手提行李', '购物袋', '折叠雨具'],
      modes: [['clear', 'barrier'], ['trap'], ['clear', 'hide']],
      par: 37, gold: 29, budget: 3,
      tiles: {
        '#': ['rail', '#'], S: ['sign', '#'], F: ['fence', '#'], L: ['luggage', '1'], G: ['gate', '1']
      },
      // 换乘口 G 需要行李或雨伞开启。中央通道可以利用人群掩护，东面要连续换乘。
      map: [
        '##....F.....S..#',
        '.Pc.#.F.#a#.G.L.',
        '..#.#..L#.###.#.',
        'b.#...#.#...#.#.',
        '..#.S.#.E.#.#...',
        '#..a....#.#G..#c',
        '#LF#..c...S##.#.',
        '#..F.......G...#',
        '#.##..##F..#b.L#',
        '....#.......#.##',
        '##G#SG###G#F#G##',
        '.#.L..#a..#.....',
        '.#.#..#.#.FS.#..',
        'c..#..L.#..G.#X.',
        '.#...##.#.##....',
        '###.....S...#..#'
      ],
      // 下方坐标均为 [横向 x, 纵向 y]，左上角是 [0,0]。
      // 拦截点选择岔路。人群路线首尾也必须相邻，每回合最多一步。
      ambush: [[3, 3], [5, 7], [9, 7], [13, 7], [5, 9], [9, 9], [9, 13], [12, 13], [14, 14]],
      crowd: [
        [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [10, 8],
        [10, 9], [9, 9], [8, 9], [7, 9], [6, 9], [5, 9], [5, 8]
      ]
    }
  ];

  // 将易编辑的地图转为引擎所用的一维格号和静态配置。每次开局由引擎复制动态数据。
  function parse({ map, tiles, crowd = [], ambush = [], ...config }) {
    const n = map.length;
    const index = ([x, y]) => {
      if (![x, y].every(i => Number.isInteger(i) && i >= 0 && i < n)) {
        throw Error(`${config.name} 越界坐标 [${x},${y}]`);
      }
      return y * n + x;
    };
    const level = {
      // A sixth layout can reuse any existing theme, even out of order.
      art: ['forest', 'library', 'classroom', 'expo', 'mtr'].indexOf(config.theme),
      ...config, n, items: {}, types: [],
      crowd: crowd.map(index), ambush: ambush.map(index)
    };
    const roles = { P: 'p', E: 'e', X: 'exit' };
    level.grid = map.map((row, y) => {
      if (row.length !== n) throw Error(`${level.name} 第 ${y + 1} 行应有 ${n} 格`);
      return [...row].map((letter, x) => {
        const z = index([x, y]);
        if (tiles[letter]) {
          const [sprite, terrain] = tiles[letter];
          level.types[z] = sprite;
          return terrain;
        }
        if (roles[letter]) {
          const key = roles[letter];
          if (level[key] !== undefined) throw Error(`${level.name} 重复标记 ${letter}`);
          level[key] = z;
        } else if ('abc'.includes(letter)) {
          level.items[z] = 'abc'.indexOf(letter);
        } else if (letter !== '.') {
          throw Error(`${level.name} 未知图例 ${letter} 在 [${x},${y}]`);
        }
        level.types[z] = 'floor';
        return '.';
      }).join('');
    });
    for (const [symbol, key] of Object.entries(roles)) {
      if (level[key] === undefined) throw Error(`${level.name} 需要一个 ${symbol}`);
    }
    return level;
  }
  return layouts.map(parse);
})();

if (typeof module !== 'undefined') module.exports = LEVELS;
