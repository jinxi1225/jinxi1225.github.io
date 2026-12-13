// Keep scenes in LEVELS order. Each pair is [English, 简体中文].
// The three item tips follow the a, b, c pickups in each map.
const Scenes = [
  {
    name: ["Mountain Escape", "山道逃脱"],
    place: ["Hillside trail · HKU", "港大山道"],
    story: ["You packed breakfast for one, but a wild boar has other plans.", "早餐只买了一份，野猪却想跟你拼桌。"],
    skill: ["Straight-Line Charge", "直线冲撞"],
    trait: ["Hungry and impulsive", "贪吃、冲动"],
    rule: ["At 2–5 tiles in a clear line, the boar winds up to charge up to 3 tiles next turn.", "相隔 2–5 格且直线无遮挡时，野猪会蓄力，下回合沿预警线冲最多 3 格。"],
    terrain: ["Slopes slow the boar, and bushes hide you for 2 turns unless you clear them by hand.", "土坡让野猪慢一步，走进灌木能藏身 2 回合，也可徒手清除灌木。"],
    quote: ["Is that a pineapple bun?", "我闻到菠萝包了！"],
    fail: ["You became the boar's morning cardio.", "你陪野猪完成了晨练。"],
    items: [
      ["Throw straight up to 3 tiles onto open ground to lure the boar for 2 turns.", "向直线 3 格内的空地投掷，引开野猪 2 回合。"],
      ["Nearby rock or trunk −1 HP, or clear a bush. Throw straight up to 3 tiles to stun for 1 turn.", "削减相邻落石或树干 1 点耐久，清掉灌木，或直线投掷 3 格内使野猪硬直 1 回合。"],
      ["Clear an adjacent bush or set a 3-turn tripwire beside you. The boar loses 1 move.", "清掉相邻灌木，或在身旁设绊索，3 回合内踩中让野猪停一步。"]
    ]
  },
  {
    name: ["Deadline Is Coming", "截止在即"],
    place: ["HKU Library", "港大图书馆"],
    story: ["Your essay is still a blank page, and the TA has a red pen.", "论文还停在空白页，助教的红笔已经拧开了。"],
    skill: ["Route Prediction", "路线预判"],
    trait: ["Calm and calculating", "冷静、精明"],
    rule: ["After 3 ordinary moves, the TA marks your likely next tile and heads there for up to 2 turns.", "助教每普通行动 3 次就会标记你可能走的下一格，朝那里追最多 2 回合。"],
    terrain: ["Shelves and dividers break sight, stairs slow the TA, and you can move book piles by hand.", "书架和隔断挡视线，阶梯拖慢助教，书堆可徒手搬开。"],
    quote: ["I can see your edit history.", "我能看见你的编辑记录。"],
    fail: ["There is no escape from the deadline.", "终究没逃过截止日期。"],
    items: [
      ["Adjacent books or divider −2 HP, or block an adjacent tile for 2 turns.", "削减相邻书堆或隔断 2 点耐久，或封住身旁一格 2 回合。"],
      ["Scatter papers beside you for 3 turns. The TA slips and loses 1 move.", "在身旁撒下作业，3 回合内助教踩中就停一步。"],
      ["Clear adjacent books or a divider, or block a tile beside you for 3 turns.", "推开相邻书堆或隔断，或封住身旁一格 3 回合。"]
    ]
  },
  {
    name: ["Group Project Nightmare", "小组作业噩梦"],
    place: ["Group study room", "小组讨论室"],
    story: ["Your teammate just opened the shared document for the first time to add their name.", "组员第一次打开共享文档，给自己署了个名。"],
    skill: ["Extra Work", "额外任务"],
    trait: ["Clingy and lazy", "黏人、爱偷懒"],
    rule: ["Within 2 clear tiles, your teammate can cost you your next move, then needs 4 turns to recharge.", "相距 2 格内且无遮挡时，组员会让你的下次移动变成等待，冷却 4 回合。"],
    terrain: ["Duck behind whiteboards or partitions to break sight, or move folding chairs by hand.", "躲到白板或隔断后能避开视线，折叠桌椅可徒手搬开。"],
    quote: ["Can you finish my part as well?", "我的部分你也顺手做了吧？"],
    fail: ["Congratulations, you're doing the entire group project.", "恭喜你，整个小组作业都归你了。"],
    items: [
      ["Clear adjacent handouts or hide yourself in flying papers for 2 turns.", "清理相邻讲义，或用飞纸掩护自己 2 回合。"],
      ["Spill markers beside you for 3 turns. Your teammate slips and loses 1 move.", "在身旁撒下马克笔，3 回合内组员踩中就停一步。"],
      ["Remove 1 HP from any adjacent breakable obstacle or block a nearby tile for 3 turns.", "削减相邻可破坏障碍 1 点耐久，或封住身旁一格 3 回合。"]
    ]
  },
  {
    name: ["The Roaring Monster", "咆哮怪兽"],
    place: ["Campus exhibition hall", "校园活动展厅"],
    story: ["The sound check started ten minutes ago and the dragon is still on “one”.", "试音十分钟了，小龙还在喊「一」。"],
    skill: ["Sonic Roar", "声波咆哮"],
    trait: ["Loud and touchy", "嗓门大、脾气急"],
    rule: ["Within 4 tiles, the dragon winds up for 1 turn, then roars to cancel your next move if exposed.", "进入 4 格范围后，小龙蓄力 1 回合再咆哮，被声波击中会失去下一次移动机会。"],
    terrain: ["Pillars and soundproof panels block the roar, and you can move display stands by hand.", "立柱和隔音挡板能挡声波，展板支架可徒手挪开。"],
    quote: ["Can the back row hear me?", "最后一排听得见吗？"],
    fail: ["That was louder than your alarm clock.", "这可比闹钟响多了。"],
    items: [
      ["Protect yourself from one roar in the next 3 turns.", "为自己挡下 3 回合内的第一次声波。"],
      ["Clear an adjacent stand or throw straight up to 3 tiles to stop a roar during windup.", "清掉相邻展架，或朝直线 3 格内的小龙投掷，打断声波蓄力。"],
      ["Clear an adjacent stand or set up a sound barrier beside you for 3 turns.", "清掉相邻展架，或在身旁竖起隔音屏障 3 回合。"]
    ]
  },
  {
    name: ["MTR Rush Hour", "港铁晚高峰"],
    place: ["HKU Station", "香港大学站"],
    story: ["Classes are over, but Granny has one last lecture on the platform.", "课都上完了，站台上的奶奶还想再讲一节。"],
    skill: ["Shortcut Ambush", "捷径拦截"],
    trait: ["Chatty and shrewd", "健谈、精明"],
    rule: ["Granny heads for a marked junction for up to 3 turns and waits there for 1 turn if she arrives.", "奶奶会朝标记的岔路口赶最多 3 回合，抵达后蹲守 1 回合。"],
    terrain: ["Moving crowds slow both of you but hide you for 2 turns, and you can move suitcases by hand.", "流动人群让双方慢一步，也能掩护你 2 回合，行李箱可徒手搬开。"],
    quote: ["Have you found a job yet?", "工作找好了吗？"],
    fail: ["The lecture will now begin.", "现在开始上课。"],
    items: [
      ["Move an adjacent suitcase or block a tile beside you for 3 turns.", "移走相邻行李箱，或封住身旁一格 3 回合。"],
      ["Spill groceries beside you for 3 turns. Granny slips and loses 1 move.", "在身旁撒下杂物，3 回合内奶奶踩中就停一步。"],
      ["Move an adjacent suitcase or hide yourself for 2 turns to cancel Granny’s ambush.", "移走相邻行李箱，或掩护自己 2 回合，打断奶奶的拦截。"]
    ]
  }
];
