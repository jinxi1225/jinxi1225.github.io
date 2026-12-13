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
      par: 18, gold: 14, budget: 1,
      tiles: {
        '#': ['tree', '#'], T: ['trunk', '2'], O: ['rock', '2'],
        '~': ['slope', 's'], B: ['bush', 'b']
      },
      // 往上捡早餐会触发直线预警。继续上山即可躲开，左边林道也能走。
      map: [
        '##..b.X#',
        '#..##...',
        '..~..B.#',
        '.#O#..T.',
        '..c..#.b',
        '#..T..~.',
        '.a...bE.',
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
      par: 23, gold: 18, budget: 1,
      tiles: {
        '#': ['shelf', '#'], '@': ['desk', '#'], B: ['books', '1'],
        '~': ['stairs', 's'], D: ['divider', '1']
      },
      // 西侧的长走廊更安全，用书本或推车移开隔断可以少绕路。
      map: [
        '.....#..X#',
        '.#D#...#..',
        '..b#.D.#..',
        '.#.#.#...#',
        '.#..D###..',
        '.#.~~..c#.',
        '....#E..#.',
        '.c..#.#.b.',
        '.Pa.D.B...',
        '#..~..##@#'
      ]
    },
    {
      name: 'Group Project Nightmare', time: '13:00', theme: 'classroom',
      enemy: 'Free-Riding Teammate', cn: '甩锅划水组员',
      skill: { cooldown: 4, range: 2 },
      names: ['Draft Papers', 'Marker Bucket', 'Portable Whiteboard'],
      zhn: ['草稿纸捆', '马克笔桶', '便携白板支架'],
      modes: [['clear', 'hide'], ['trap'], ['clear', 'barrier']],
      par: 28, gold: 23, budget: 2,
      tiles: {
        '#': ['desk', '#'], L: ['papers', '1'], W: ['whiteboard', '2'],
        H: ['chairs', '1'], Q: ['partition', '1']
      },
      // 东边可推开隔断。西边有白板可以临时堵路，草稿纸可以清走讲义。
      map: [
        '##..W..b..##',
        '.Pc....Q#...',
        '.a##L#.##W..',
        'c.#....Q..#.',
        '..#....#H.#.',
        '.....W##..#a',
        '.H##.L.b#...',
        '..E#.#..##.#',
        'W..#.L#..H..',
        '..b..#..W.#.',
        '.##..#c...X.',
        '........##..'
      ]
    },
    {
      name: 'The Roaring Monster', time: '16:00', theme: 'expo',
      enemy: 'Roaring Dragon', cn: '咆哮奶龙',
      skill: { cooldown: 3, range: 4 },
      names: ['Soundproof Foam', 'Heavy Folder', 'Large Poster Board'],
      zhn: ['隔音海绵块', '厚重文件夹', '大型海报板'],
      modes: [['shield'], ['clear', 'interrupt'], ['clear', 'barrier']],
      par: 32, gold: 25, budget: 2,
      tiles: {
        '#': ['panel', '#'], O: ['pillar', '#'], S: ['stand', '1']
      },
      // 正面迎击可以用文件夹打断蓄力，也可以戴上海绵，绕到隔音板后面。
      map: [
        '##....#b....X#',
        '..O.#...##.#..',
        '.#..#S#....#..',
        'c#.O...O#..#.S',
        '...##..##.##..',
        '.O.E..b.....#.',
        '.##.#.O.##S.#.',
        '....#....#...a',
        '..O.#.S#.O.##.',
        '.......#...#..',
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
      par: 37, gold: 29, budget: 2,
      tiles: {
        '#': ['rail', '#'], S: ['sign', '#'], F: ['fence', '#'], L: ['luggage', '1']
      },
      // 上方通道需要搬行李。中央通道要看准人群经过的时间，再选拐弯方向。
      map: [
        '##....F.....S..#',
        '.Pc.#.F.#a#...L.',
        '..#.#..L#.###.#.',
        'b.#...#.#...#.#.',
        '..#.S.#.E.#.#...',
        '#..a....#.#...#c',
        '#LF#......S##.#.',
        '#..F.......#...#',
        '#.##..##F..#b.L#',
        '....#.......#.##',
        '.b..S.###c#.#...',
        '.#.L..#a..#..#..',
        '.#.#..#.#.FS.#..',
        'c..#..L.#....#X.',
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
