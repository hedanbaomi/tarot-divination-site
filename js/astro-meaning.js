(function (root) {
  'use strict';

  // Each row pairs a short theme for synthesis with a standalone reading.
  const bodies = {
    sun: [
      ['太阳', '自我表达', '太阳关乎你愿意以自己的名字承担什么。回想一件即使没人鼓掌，你仍愿意亲手完成的事。'],
      ['Sun', 'self-expression', 'The Sun asks what you would put your name to. Think of something you would still make if nobody applauded.']
    ],
    moon: [
      ['月亮', '安稳感', '月亮指向日常里让人安心的节奏。疲惫时，你希望有人陪在身边，还是需要一段不被打扰的时间？'],
      ['Moon', 'emotional security', 'The Moon speaks to rhythms of comfort. At the end of a long day, do you want company or a stretch of uninterrupted time?']
    ],
    mercury: [
      ['水星', '理解与沟通', '水星关乎你怎样收集线索、组织语言。试着把刚听到的话复述一遍，看看哪些意思是自己补上的。'],
      ['Mercury', 'communication', 'Mercury concerns how you gather clues and put them into words. Repeat what you heard and notice where you filled in the gaps.']
    ],
    venus: [
      ['金星', '喜好与亲近', '金星描绘吸引力、品味和表达好感的方式。留意你欣然接受的邀请，它们有什么共同点？'],
      ['Venus', 'affection and taste', 'Venus describes taste, attraction and gestures of affection. What do the invitations you gladly accept have in common?']
    ],
    mars: [
      ['火星', '行动与拒绝', '火星关乎追求所愿的力气，也关乎说停的勇气。想想最近一次直接开口争取的经历。'],
      ['Mars', 'assertiveness', 'Mars speaks to the effort of pursuing a desire and the courage to say stop. Recall the last time you asked directly for something.']
    ],
    jupiter: [
      ['木星', '拓展眼界', '木星象征信念和探索的余地。哪次经历让你愿意改写原先深信不疑的看法？'],
      ['Jupiter', 'growth through exploration', 'Jupiter represents belief and the room to explore. Which experience led you to revise a conviction you once took for granted?']
    ],
    saturn: [
      ['土星', '界限与责任', '土星让人留意时间、限制和长期承诺。看看日程表，哪些责任有明确的结束条件？'],
      ['Saturn', 'limits and responsibility', 'Saturn draws attention to time, limits and commitments. Which duties on your calendar have a clear end point?']
    ],
    uranus: [
      ['天王星', '自主与改变', '天王星象征打破惯例的冲动。挑一条沿用已久的规则，看看改动哪一小处就能多出选择。'],
      ['Uranus', 'independence', 'Uranus symbolizes the impulse to break a pattern. What small change to an old rule would give you more choices?']
    ],
    neptune: [
      ['海王星', '想象与共鸣', '海王星关乎想象、共鸣和朦胧的期待。记下一幅打动你的画面，再分辨你看见了什么、希望什么成真。'],
      ['Neptune', 'imagination and empathy', 'Neptune evokes imagination, empathy and longing. Describe a moving scene, then separate what you saw from what you wished were true.']
    ],
    pluto: [
      ['冥王星', '掌控与放手', '冥王星让人追问权力和取舍。回想一件难以放手的事，你最想保留的是决定权、成果，还是某种身份？'],
      ['Pluto', 'power and release', 'Pluto raises questions about power and letting go. What feels hardest to release, the final say, the result, or a role you have held?']
    ],
    node: [
      ['北交点', '尚待练习的选择', '北交点是月球轨道与黄道的升交点。解读时可把它当作一次尝试，选一种不太熟悉却想练习的做法。'],
      ['North Node', 'unfamiliar choices', 'The North Node marks where the Moon crosses the ecliptic northward. Read it as an invitation to rehearse an unfamiliar choice.']
    ],
    southNode: [
      ['南交点', '熟悉的应对方式', '南交点象征顺手就能用上的经验。哪些本领依旧管用，哪些习惯让你来不及考虑别的办法？'],
      ['South Node', 'familiar responses', 'The South Node symbolizes well-practiced responses. Which skills still serve you, and which habits leave little time to consider alternatives?']
    ],
    lilith: [
      ['莉莉丝', '难以说出口的意愿', '这里借黑月莉莉丝探讨不便公开的愿望和拒绝。试着私下写完这句话，“如果不必讨好谁，我想……”'],
      ['Lilith', 'unspoken wishes', 'Black Moon Lilith gives voice to wishes and refusals that can be hard to express. In private, finish “If I had nobody to please, I would…”']
    ],
    chiron: [
      ['凯龙星', '对脆弱之处的照料', '凯龙星象征对敏感之处的体谅。遇到还不熟练的事，你愿意给自己多少次重试的机会？'],
      ['Chiron', 'care around vulnerability', 'Chiron symbolizes tenderness around a sensitive subject. How many attempts would you allow yourself when learning a difficult skill?']
    ],
    ceres: [
      ['谷神星', '照料与分离', '照料从询问需要开始。什么时候你会把自己的需要当成对方的期待？'],
      ['Ceres', 'nurture and separation', 'Care begins with asking. When might you mistake what you need for what someone else wants?']
    ],
    pallas: [
      ['智神星', '辨认模式与谋划', '把零散的线索画在一起。你认出了哪种熟悉的结构，还有什么事实与它不符？'],
      ['Pallas', 'patterns and strategy', 'Draw the clues together. What pattern do you recognize, and what fact does not fit it?']
    ],
    juno: [
      ['婚神星', '承诺与协商', '写下一件你认为双方已经同意的事。对方会怎样复述这份约定？'],
      ['Juno', 'commitments and agreements', 'Write down an agreement you take for granted. How would the other person describe it?']
    ],
    vesta: [
      ['灶神星', '专注与守护', '翻看一周的日程。哪项承诺值得你持续为它留出一段不受打扰的时间？'],
      ['Vesta', 'focus and devotion', 'Look at the past week. Which commitment deserves a regular stretch of uninterrupted time?']
    ],
    asc: [
      ['上升点', '初次接触的方式', '上升点是黄道与东方地平圈的交点。观察自己走进陌生场合的头几分钟，通常会先做什么？'],
      ['Ascendant', 'first encounters', 'The Ascendant is where the ecliptic meets the eastern horizon. Notice what you do in the first few minutes in an unfamiliar setting.']
    ],
    mc: [
      ['天顶', '公众角色', '天顶关乎走到台前时承担的角色。别人常因什么事来找你？这与你希望留下的印象有多少重合？'],
      ['Midheaven', 'public roles', 'The Midheaven concerns the roles you take in public. What do people seek you out for, and how does that compare with what you want to be known for?']
    ]
  };

  const signs = [
    [['白羊座', '先做一次小尝试，再看反馈', '什么事可以由你先迈出一步？'],
      ['Aries', 'make a first move and watch the response', 'Where could you take the initiative?']],
    [['金牛座', '放慢速度，留意身体感受和实际用处', '什么值得你日复一日地维护？'],
      ['Taurus', 'slow down and test what feels useful in practice', 'What is worth tending day after day?']],
    [['双子座', '多问一句，把两种说法放在一起比较', '换个说法会多看见什么？'],
      ['Gemini', 'ask another question and compare two accounts', 'What does a change of wording reveal?']],
    [['巨蟹座', '先安顿好熟悉的人和环境', '怎样的照顾能让彼此都自在？'],
      ['Cancer', 'make the surroundings feel familiar and welcoming', 'What kind of care puts everyone at ease?']],
    [['狮子座', '为自己的作品或立场署名', '你最希望别人看见哪一份心意？'],
      ['Leo', 'take visible ownership of a creation or a position', 'Which part of your effort do you hope someone will notice?']],
    [['处女座', '找出一个能让过程更顺畅的细节', '做到哪一步就足够好用？'],
      ['Virgo', 'refine one detail that makes the process easier', 'When does it work well enough?']],
    [['天秤座', '让各方说出偏好，再谈彼此能接受的安排', '你的意见也算在内了吗？'],
      ['Libra', 'hear each preference before negotiating an arrangement', 'Did your own preference get a hearing too?']],
    [['天蝎座', '弄清真正的顾虑，再决定坦露多少', '什么条件能让信任更牢靠？'],
      ['Scorpio', 'name the real concern before deciding how much to share', 'What would make trust easier to sustain?']],
    [['射手座', '走出熟悉的圈子，用新经历检验看法', '哪种例外值得你修改结论？'],
      ['Sagittarius', 'test a belief through an unfamiliar experience', 'Which exception might change your conclusion?']],
    [['摩羯座', '定下能按期检查的阶段目标', '这份投入能维持多久？'],
      ['Capricorn', 'set a milestone with a date for review', 'How long can you sustain this effort?']],
    [['水瓶座', '换个角度检查大家默认的规则', '谁的需要还没有被考虑到？'],
      ['Aquarius', 'reconsider a rule the group takes for granted', 'Whose needs have yet to be heard?']],
    [['双鱼座', '借一幅画面或一个故事表达细微的感受', '哪些感受属于你，哪些来自周围的人？'],
      ['Pisces', 'use an image or a story to express a subtle feeling', 'Which feelings are yours, and which echo those around you?']]
  ];

  const houses = [
    [['自我呈现', '第一次介绍自己时，你会主动提起哪件事？'],
      ['self-presentation', 'What do you mention first when introducing yourself?']],
    [['个人资源', '盘点时间、物品和技能，哪一样给了你更多选择？'],
      ['personal resources', 'Which possession, skill or block of free time gives you the most choice?']],
    [['日常交流与近邻', '和身边的人聊起同一件事，彼此记住了哪些不同的细节？'],
      ['everyday exchanges and neighbors', 'When you compare notes with someone nearby, which details did each of you remember?']],
    [['家与私人空间', '关上门以后，哪些家里的老规矩你想保留？'],
      ['home and private life', 'Behind closed doors, which family customs do you want to keep?']],
    [['游戏、恋爱与创作', '如果没有人打分，你还愿意花一个下午做什么？'],
      ['play, romance and creativity', 'What would you spend an afternoon doing if nobody kept score?']],
    [['日常劳作与习惯', '哪项反复出现的杂事最值得重新安排？'],
      ['daily work and routines', 'Which recurring chore would you most like to reorganize?']],
    [['一对一关系', '两个人对“说好了”的理解是否一致？'],
      ['one-to-one relationships', 'Do you both remember agreeing to the same thing?']],
    [['共享资源与信任', '共同保管一件重要的东西时，谁可以决定如何使用它？'],
      ['shared resources and trust', 'When something valuable is shared, who gets to decide how to use it?']],
    [['远行、深造与信念', '哪段旅程或学习经历改变了你看世界的方式？'],
      ['travel, study and beliefs', 'Which journey or course changed how you see the world?']],
    [['事业与公共责任', '一件事公开以后，你愿意为哪部分结果负责？'],
      ['vocation and public duties', 'Once a project goes public, which outcomes will you take responsibility for?']],
    [['朋友、社群与愿景', '哪一个共同目标让你愿意定期回来参与？'],
      ['friendship and collective hopes', 'Which shared ambition keeps you coming back to the group?']],
    [['独处与幕后生活', '暂时离开众人的视线后，你最先注意到什么？'],
      ['solitude and life behind the scenes', 'What catches your attention once you step out of view?']]
  ];

  // Pair prompts are symmetric. The reading frame below preserves direction across charts.
  const pairs = {
    sun: {
      moon: ['追求心中的目标时，怎样给自己留一处可以安心休息的地方？',
        'How can you keep a place of comfort while pursuing a personal goal?'],
      mercury: ['公开表达立场后，什么能让你安心地改口？',
        'What would make it easier to revise a view after stating it publicly?'],
      venus: ['得到欣赏和忠于自己的品味，什么时候能同时做到？',
        'When can you enjoy approval while staying true to your own taste?'],
      mars: ['眼前这场较量值得投入多少力气？它和你想成为的人有什么关系？',
        'How much effort does this contest deserve, given who you want to become?'],
      jupiter: ['哪个更大的目标让你有了展示本领的机会？',
        'Which larger ambition gives you room to show what you can do?'],
      saturn: ['衡量成就的标准是谁定的？你还愿意沿用吗？',
        'Who set the standard for achievement, and would you choose it again?'],
      uranus: ['如果不必刻意与众不同，你还会坚持哪项改变？',
        'Which change would you still want if standing out held no appeal?'],
      neptune: ['理想中的自己，有哪一点已经出现在日常选择里？',
        'Where can you already see a quality of your ideal self in an everyday choice?'],
      pluto: ['交出一部分决定权后，你仍希望保留怎样的角色？',
        'What role would you want to keep if you gave up some control?']
    },
    moon: {
      mercury: ['感受还说不清时，哪一句话能先让人知道你需要什么？',
        'Before you can explain a feeling, what words could convey what you need?'],
      venus: ['表达喜欢的方式，恰好也是你觉得被照顾的方式吗？',
        'Do the gestures you use to express fondness also make you feel cared for?'],
      mars: ['心里不舒服时，怎样分辨自己需要安慰还是需要划清界限？',
        'When upset, how do you tell a need for comfort from a need to set a limit?'],
      jupiter: ['怎样带着一点熟悉的习惯去探索陌生的地方？',
        'Which familiar ritual could travel with you into unfamiliar territory?'],
      saturn: ['照顾别人的安排里，什么时候轮到你休息？',
        'In a schedule full of caring for others, when is it your turn to rest?'],
      uranus: ['日程突然改变时，保留哪个小习惯最能让人安心？',
        'Which small ritual is most reassuring when plans change suddenly?'],
      neptune: ['感受到周围的情绪后，怎样辨认自己原本的心情？',
        'After picking up the mood in a room, how do you recover your own?'],
      pluto: ['在意的人需要独处时，什么能让你放下反复确认的念头？',
        'When someone close needs solitude, what helps you resist checking in repeatedly?']
    },
    mercury: {
      venus: ['怎样把不同意见说得温和，又让人听清你偏爱哪一个选项？',
        'How could you disagree graciously while making your preference clear?'],
      mars: ['讨论变得激烈时，哪一个问题能让争论回到事情本身？',
        'When voices rise, which question brings the debate back to the issue?'],
      jupiter: ['从几条线索推到一个大结论，中间还缺哪一步？',
        'What step is missing between a handful of clues and a sweeping conclusion?'],
      saturn: ['发言前的检查，到哪一步就可以结束？',
        'How much checking is enough before you speak up?'],
      uranus: ['脑中突然跳到下一步时，怎样让听众跟上来？',
        'When an idea arrives in a leap, how can you bring listeners along?'],
      neptune: ['一句富有诗意的描述，换成具体约定会怎么说？',
        'How would a poetic description translate into a concrete agreement?'],
      pluto: ['追问细节之前，怎样确认对方愿意谈到哪一步？',
        'Before probing further, how could you check what the other person wants to share?']
    },
    venus: {
      mars: ['一方主动靠近时，怎样给另一方留出回应或拒绝的空间？',
        'When one person makes an approach, how much room is there to respond or decline?'],
      jupiter: ['一次慷慨的邀请，怎样才能让双方都尽兴又轻松？',
        'What would make a generous invitation enjoyable and easy for both people?'],
      saturn: ['哪一个不起眼却能兑现的约定最能传达在乎？',
        'Which modest promise, kept consistently, would convey affection best?'],
      uranus: ['怎样在亲近之中保留各自临时改变计划的自由？',
        'How can closeness leave room for a spontaneous change of plans?'],
      neptune: ['吸引你的细节里，哪些亲眼见过，哪些还停留在想象里？',
        'Which attractive details have you witnessed, and which have you imagined?'],
      pluto: ['十分珍视一段关系时，怎样让彼此仍有选择的余地？',
        'When a bond matters deeply, how can each person retain freedom of choice?']
    },
    mars: {
      jupiter: ['热情正高时，怎样判断一次能接下多少挑战？',
        'At the height of enthusiasm, how do you judge how much to take on?'],
      saturn: ['遇到阻力后，哪一步值得坚持，哪一步需要换个时机？',
        'When progress stalls, which move merits persistence and which needs better timing?'],
      uranus: ['急着打破僵局时，能先做哪项可撤回的实验？',
        'When eager to break a deadlock, what reversible experiment could you try?'],
      neptune: ['为一个理想出力之前，怎样确认这份帮助正是对方需要的？',
        'Before acting on an ideal, how could you check whether the help is welcome?'],
      pluto: ['推进一件要紧的事时，谁有权喊停？',
        'When pushing a crucial project forward, who gets to call a halt?']
    },
    jupiter: {
      saturn: ['把计划扩大一倍，最先碰到的限制会是什么？',
        'If a plan doubled in scope, which limit would you encounter first?'],
      uranus: ['哪种意外的观点值得你亲自验证一次？',
        'Which surprising idea deserves a firsthand test?'],
      neptune: ['什么证据能让一个令人向往的愿景更可信？',
        'What evidence would lend weight to an inspiring vision?'],
      pluto: ['当一种信念开始影响更多人，谁能提出异议？',
        'As a belief gains influence, who has room to dissent?']
    },
    saturn: {
      uranus: ['旧制度里哪项保障值得带进新做法？',
        'Which protection from an old system deserves a place in the new one?'],
      neptune: ['给梦想定一个期限后，哪些部分变得清晰，哪些还需要酝酿？',
        'When a dream gets a deadline, what becomes clearer and what needs time to take shape?'],
      pluto: ['一项规则沿用多年以后，谁有权重新审视它？',
        'Who can reopen a rule for discussion after years of enforcement?']
    },
    uranus: {
      neptune: ['新工具的出现，让哪种集体想象变得可以尝试？',
        'Which shared dream can be tested with a newly available tool?'],
      pluto: ['旧秩序被打破后，决定权转到了谁手里？',
        'When an established order breaks down, where does decision-making power go?']
    },
    neptune: {
      pluto: ['一个广为流传的故事，让哪些人的影响力更难被看见？',
        'Whose influence does a widely shared story make harder to see?']
    },
    node: {
      southNode: ['哪项旧本领能帮你多试一种新做法？',
        'Which familiar skill could support an unfamiliar choice?']
    }
  };

  const angles = {
    0: ['合相让两种主题一起出现。试着分辨各自的分量。', 'A conjunction blends the themes. Try to hear each one separately.'],
    30: ['十二分相提示相邻的需求，细微的调整就值得观察。', 'A semisextile puts adjacent needs in view. Notice the effect of a small adjustment.'],
    45: ['半刑相提醒你留意反复出现的小摩擦。', 'A semisquare draws attention to a small recurring irritation.'],
    60: ['六合相留出合作的机会，主动试一次才能看出效果。', 'A sextile offers an opening for cooperation. Try making the first move.'],
    72: ['五分相适合从手艺或创作中找出巧妙的组合。', 'A quintile invites inventive combinations through craft or practice.'],
    90: ['刑相把不同要求拉到同一刻，先看哪一件更迫切。', 'A square brings competing demands to a head. Which needs attention first?'],
    120: ['拱相提示顺手的配合，也容易让人忽略其中的本领。', 'A trine suggests an ease that can hide a skill you take for granted.'],
    135: ['补八分相提示小阻力的累积，回头找找最早的卡点。', 'A sesquiquadrate points to mounting friction. Trace it to the first snag.'],
    144: ['倍五分相邀请你换一种顺序组合已有的技巧。', 'A biquintile invites you to recombine existing skills in a new order.'],
    150: ['梅花相提示节奏不合，试着只调整一边的做法。', 'A quincunx suggests a mismatch in timing or method. Try adjusting one side at a time.'],
    180: ['对冲让两端的需要都很鲜明。换个位置看看另一端。', 'An opposition highlights two poles. Try describing the view from the other side.']
  };

  const elements = [
    ['火象', 'Fire', '先看什么能激起行动的兴致', 'notice what sparks action'],
    ['土象', 'Earth', '先看手头有哪些东西可用', 'start with what is tangible'],
    ['风象', 'Air', '先交换观点，理清联系', 'exchange ideas and trace connections'],
    ['水象', 'Water', '先体会现场的情绪', 'take in the emotional atmosphere']
  ];
  const modes = [
    ['基本', 'Cardinal', '开启一件事', 'starting something'],
    ['固定', 'Fixed', '让一件事持续下去', 'sustaining an effort'],
    ['变动', 'Mutable', '随情况调整方法', 'adapting to change']
  ];

  function entry(id, en) {
    return Object.hasOwn(bodies, id) ? bodies[id][en ? 1 : 0] : null;
  }

  function planet(id, en) {
    return entry(id, en)?.[2] || '';
  }

  function sign(i, en) {
    if (!Number.isInteger(i) || !signs[i]) return '';
    const [name, action, question] = signs[i][en ? 1 : 0];
    const element = elements[i % 4];
    const mode = modes[i % 3];
    return en
      ? `${name} (${mode[1]} ${element[1]}) invites you to ${action}. ${question}`
      : `${name}（${mode[0]}宫，${element[0]}）的做法是${action}。${question}`;
  }

  function house(n, en) {
    if (!Number.isInteger(n) || !houses[n - 1]) return '';
    const [theme, question] = houses[n - 1][en ? 1 : 0];
    return en ? `House ${n} concerns ${theme}. ${question}` : `第${n}宫关注${theme}。${question}`;
  }

  function signIndex(lon) {
    return Number.isFinite(lon) ? ((Math.floor(lon / 30) % 12) + 12) % 12 : -1;
  }

  function placement(body, en) {
    const point = entry(body?.id, en);
    const zodiac = signs[signIndex(body?.lon)];
    if (!point || !zodiac) return '';
    const [name, theme] = point;
    const [label, action, question] = zodiac[en ? 1 : 0];
    const context = house(body.house, en);
    if (en) {
      const subject = ['sun', 'moon', 'node', 'southNode', 'asc', 'mc'].includes(body.id) ? 'The ' + name : name;
      return `${subject} in ${label} offers a way to explore ${theme}. Try to ${action}. ${context || question}`;
    }
    return `${name}落在${label}。谈到${theme}，可以试着${action}。${context || question}`;
  }

  function aspect(a, b, angle, en, mode = 'natal') {
    const first = entry(a, en);
    const second = entry(b, en);
    if (!first || !second || !Number.isFinite(angle) || !angles[angle]) return '';
    const [nameA, topicA] = first;
    const [nameB, topicB] = second;
    const geometry = angles[angle][en ? 1 : 0];
    let frame;
    if (mode === 'transit') {
      frame = en
        ? `During this transit, notice how ${topicA} (${nameA}) touches on your natal theme of ${topicB} (${nameB}).`
        : `这段时间，留意行运${nameA}带出的“${topicA}”如何牵动本命${nameB}的主题“${topicB}”。`;
    } else if (mode === 'synastry') {
      frame = en
        ? `Compare how A approaches ${topicA} (${nameA}) with how B experiences ${topicB} (${nameB}). Take turns giving an example.`
        : `甲方可以谈谈${nameA}代表的“${topicA}”，乙方则从${nameB}代表的“${topicB}”出发，各举一件相处中的小事。`;
    } else if (mode === 'solar' || mode === 'lunar') {
      frame = en
        ? `In this ${mode} return, compare ${topicA} (${nameA}) with the natal theme of ${topicB} (${nameB}). Keep a record until the next return.`
        : `在本次${mode === 'solar' ? '太阳' : '月亮'}返照中，对照返照${nameA}的“${topicA}”与本命${nameB}的“${topicB}”。到下次返照前，哪些经历能说明两者的联系？`;
    } else if (mode === 'progression' || mode === 'arc') {
      frame = en
        ? `Compare the ${mode === 'arc' ? 'solar arc' : 'progressed'} ${nameA} theme of ${topicA} with ${topicB} in the natal chart (${nameB}). What has changed over the past year?`
        : `把${mode === 'arc' ? '太阳弧' : '次限'}${nameA}的“${topicA}”放在本命${nameB}的“${topicB}”旁边。回顾过去一年，你处理这两件事的方式有何变化？`;
    } else if (mode === 'natal') {
      frame = en
        ? `Recall a choice involving both ${topicA} (${nameA}) and ${topicB} (${nameB}).`
        : `回想一次既涉及${nameA}的“${topicA}”，又涉及${nameB}的“${topicB}”的选择。`;
    } else return '';

    const prompt = pairs[a]?.[b] || pairs[b]?.[a];
    let question = prompt?.[en ? 1 : 0];
    if (a === b && mode === 'transit') {
      question = en
        ? `Compared with the last time this subject arose, what would you do differently now?`
        : '上一次遇到这个课题时你怎么做？这一次想换个做法吗？';
    } else if (a === b && mode === 'synastry') {
      question = en
        ? 'Which words do you both use for this experience, and do they mean the same thing to you?'
        : '两个人描述这件事时用了哪些相同的词？这些词对双方的意思一样吗？';
    }
    return [frame, geometry, question].filter(Boolean).join(en ? ' ' : '');
  }

  // Count only the ten planets. Tied groups share first place, without an arbitrary tie-break.
  const planets = new Set(['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);

  function distribution(indices, groups, en) {
    const counts = groups.map((_, index) => indices.filter(i => i % groups.length === index).length);
    const high = Math.max(...counts);
    const leaders = groups.filter((_, i) => counts[i] === high);
    const names = leaders.map(group => group[en ? 1 : 0]).join(en ? ' / ' : '、');
    const unit = groups === elements ? '元素' : '模式';
    if (leaders.length === groups.length) {
      if (en) return groups === elements ? 'The elements are evenly distributed.' : 'The modalities are evenly distributed.';
      return `各${unit}的星体数量相同。`;
    }
    if (leaders.length > 1) {
      return en ? `${names} tie at ${high} each.` : `${names}在${unit}中并列最多，各有${high}颗。`;
    }
    const group = leaders[0];
    if (groups === elements) {
      return en ? `With ${high} of ${indices.length} planets in ${names}, ${group[3]}.`
        : `${indices.length}颗星体中有${high}颗落在${names}星座，可以${group[2]}。`;
    }
    return en ? `${names} signs lead with ${high}. How do you approach ${group[3]}?`
      : `${names}星座最多，共${high}颗。你通常怎样${group[2]}？`;
  }

  function summary(chart, en) {
    if (!Array.isArray(chart?.bodies)) return '';
    const byId = new Map(chart.bodies.filter(body => planets.has(body?.id) && signIndex(body.lon) >= 0)
      .map(body => [body.id, signIndex(body.lon)]));
    const indices = [...byId.values()];
    const parts = [];
    if (byId.has('sun') && byId.has('moon')) {
      const sun = signs[byId.get('sun')][en ? 1 : 0];
      const moon = signs[byId.get('moon')][en ? 1 : 0];
      if (sun === moon) {
        parts.push(en ? `The Sun and Moon share ${sun[0]}. How might it feel to ${sun[1]} both at work and at rest?`
          : `太阳与月亮同在${sun[0]}。无论追求目标还是照顾自己，你都会${sun[1]}吗？`);
      } else {
        parts.push(en ? `To explore the Sun in ${sun[0]}, ${sun[1]}. For the Moon in ${moon[0]}, ${moon[1]}.`
          : `追求目标时，太阳${sun[0]}提示你${sun[1]}。需要安心时，月亮${moon[0]}提示你${moon[1]}。`);
      }
    }
    if (indices.length >= 3) {
      parts.push(distribution(indices, elements, en), distribution(indices, modes, en));
    }
    return parts.join(en ? ' ' : '');
  }

  function vocabulary(body, en) {
    const i = signIndex(body?.lon);
    const k = en ? 1 : 0;
    return {
      topic: entry(body?.id, en)?.[1] || '',
      action: signs[i]?.[k]?.[1] || '',
      element: elements[i % 4]?.[k] || '',
      mode: modes[i % 3]?.[k] || ''
    };
  }
  const houseTopic = (n, en) => houses[n - 1]?.[en ? 1 : 0]?.[0] || '';
  const api = Object.freeze({ planet, sign, house, placement, aspect, summary, vocabulary, houseTopic });
  root.AstroMeaning = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
