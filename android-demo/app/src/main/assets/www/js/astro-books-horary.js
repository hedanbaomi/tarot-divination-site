;(globalThis.AstroBooks ||= []).push(
  {
    id: 'horary-01', category: 'horary', mode: 'horary',
    title: ['卜卦案例集', 'Horary Examples'],
    author: 'Leah Cuperman et al.',
    intro: [
      '用一场已结束的球赛练习球迷提问。先遮住比分，分别判断场上表现和最终结果。',
      'Hide the score of a past match. Read a fan’s question and assess performance and result separately.'
    ],
    steps: [
      {
        title: ['谁是“我们”？', 'Who is “our team”?'],
        text: [
          '按球迷提问的时刻起盘。把他支持的队放在一宫，对手放在七宫。若他两边都不支持，先停下，说明这套分法缺了什么条件。',
          'Use the time of the question. Give the fan’s team the first house and the opponent the seventh. If the fan is neutral, explain why this assignment breaks down.'
        ],
        ref: 'PDF 7', tool: 'houses', focus: 'h1'
      },
      {
        title: ['哪队发挥更好？', 'Who plays better?'],
        text: [
          '查一宫主和七宫主各自的本质尊贵。写下哪颗星入庙或入旺，哪颗星失势。只用这一栏描述两队的发挥。',
          'Compare the essential dignities of the two rulers. Note domicile, exaltation or debility. Use this column only to describe how each side plays.'
        ],
        ref: 'PDF 7', tool: 'dignity', focus: 'h7'
      },
      {
        title: ['谁更能拿下比赛？', 'Who can secure the result?'],
        text: [
          '在盘面找两颗宫主星，量一量各自离最近的四轴点有多远。单列这项证据，写下它是否支持刚才表现占优的一方。',
          'Find both rulers on the wheel and measure each one’s distance from the nearest angle. Does this evidence favour the side you rated higher on performance?'
        ],
        ref: 'PDF 7', tool: 'chart', focus: 'mc'
      },
      {
        title: ['揭开比分', 'Reveal the score'],
        text: [
          '先写下两项判断，再核对赛果和比赛记录。若只有比分，给“发挥更好”一栏标上待核实。',
          'Log both judgments before checking the score and match report. If you only have a score, leave the performance claim unverified.'
        ],
        ref: 'PDF 7–8', tool: 'journal'
      }
    ]
  },
  {
    id: 'horary-02', category: 'horary', mode: 'horary',
    title: ['卜卦占星教科书 · 修订版', 'The Horary Textbook · Revised Edition'],
    author: 'John Frawley',
    intro: [
      '拿一次已经找到猫的经历复盘。把“它在哪儿”和“它什么时候回来”分开作答。',
      'Revisit a case where a cat was found. Separate the question of its whereabouts from the timing of its return.'
    ],
    steps: [
      {
        title: ['从六宫认出猫', 'Identify the cat'],
        text: [
          '找到六宫宫头的星座，用传统守护星代表猫。记下这颗星实际落在哪一宫，看看它是否回到自己的六宫。',
          'Read the sign on the sixth cusp and take its traditional ruler for the cat. Locate that planet. Is it in the cat’s own sixth house?'
        ],
        ref: 'PDF 16', tool: 'houses', focus: 'h6'
      },
      {
        title: ['给地点找两种解释', 'Test two readings of a place'],
        text: [
          '查六宫主的星座和尊贵。像书中把水象联想到潮湿或舒适那样，列出两处具体地点，再用猫平日的习惯筛掉一处。',
          'Check the ruler’s sign and dignity. A water sign might suggest dampness or comfort. Name two plausible spots for your chart and use the cat’s habits to rule one out.'
        ],
        ref: 'PDF 17', tool: 'dignity', focus: 'h6'
      },
      {
        title: ['找回家的联系', 'Look for a link home'],
        text: [
          '先查六宫主是否正接近上升点或一宫主的主要相位。若没有，再看月亮能否接上。把实际找到的星体和角度记下来。',
          'Check whether the sixth ruler applies to a major aspect with the Ascendant or its ruler. If no link appears, try the Moon. Record the actual pair and angle.'
        ],
        ref: 'PDF 18', tool: 'aspects', focus: 'moon'
      },
      {
        title: ['一度有多长？', 'How long is one degree?'],
        text: [
          '若有入相，估算还差几度才精确。结合星座模式和落宫给时间单位一个理由，再对照实际间隔。没有联系就留空。',
          'For an applying contact, estimate the degrees left to travel. Justify a time unit from sign modality and house placement, then compare with elapsed time. Leave it blank if no link was found.'
        ],
        ref: 'PDF 18', tool: 'journal', focus: 'moon'
      }
    ]
  },
  {
    id: 'horary-03', category: 'horary', mode: 'event',
    title: ['体育占星学 · 增刊版', 'Sports Astrology · Expanded Edition'],
    author: 'John Frawley',
    intro: [
      '用一场有明确赛前强弱之分的旧比赛，观察开赛盘里宫主星落在宫头两侧的差别。',
      'Choose a past match with a clear pre-match favourite. Explore what changes when a ruler falls on either side of a cusp at kickoff.'
    ],
    steps: [
      {
        title: ['核对开赛时刻', 'Check the start'],
        text: [
          '输入实际开赛时间和场地，记录上升度数及分宫制。书例采用普拉西德制，若设置不同，标出可能受影响的宫头。',
          'Use the actual start time and venue. Record the rising degree and house system. The example uses Placidus. Flag any cusps that might differ under your settings.'
        ],
        ref: 'PDF 92–94', tool: 'chart', focus: 'asc'
      },
      {
        title: ['分配四个角宫', 'Assign the four angular houses'],
        text: [
          '依据赛前资料，把较被看好的一队配给一宫和十宫，另一队配给七宫和四宫。写出四颗宫主星。双方势均力敌时，换一场练习。',
          'Use pre-match information to assign houses one and ten to the favourite, seven and four to the other side. List the four rulers. Choose another match if the sides were evenly matched.'
        ],
        ref: 'PDF 94–96', tool: 'houses', focus: 'h10'
      },
      {
        title: ['标出宫头前后', 'Mark each side of the cusp'],
        text: [
          '只圈出距离这四个宫头约两三度内的相关宫主。沿黄道度数递增方向，分清它在宫头之前还是刚进宫内。都离得远就记“无”。',
          'Circle relevant rulers within about two or three degrees of those cusps. Follow increasing zodiacal longitude to distinguish just before the cusp from just inside. Record “none” if all are distant.'
        ],
        ref: 'PDF 96–98', tool: 'chart', focus: 'h7'
      },
      {
        title: ['反转位置再读一次', 'Reverse the placement'],
        text: [
          '假设一宫主从七宫头前一度移到宫内一度，按书中的控制关系，哪一方从主动变被动？再写下实盘是否有类似证据。',
          'Imagine the first ruler moving from one degree before the seventh cusp to one degree inside. Which side loses control in this reading? Note whether your actual chart shows a comparable placement.'
        ],
        ref: 'PDF 96–97', tool: 'journal', focus: 'h1'
      }
    ]
  },
  {
    id: 'horary-04', category: 'horary', mode: 'horary',
    title: ['卜卦全占星', 'Horary Astrology'],
    author: 'Cecily Han',
    intro: [
      '用“我们能按时碰面吗”练习读相位。把当前角距、运动方向和精确时刻分开记录。',
      'Ask whether two people will meet on time. Track angular distance, direction of motion and the moment of exact contact separately.'
    ],
    steps: [
      {
        title: ['找两位当事人', 'Locate the two people'],
        text: [
          '这次用一宫主代表提问者，七宫主代表约见对象。抄下两星的黄经和顺逆行状态，作为约见前的起点。',
          'For this exercise use the first ruler for the querent and the seventh ruler for the other person. Record both longitudes and directions of motion before the meeting.'
        ],
        ref: 'PDF 117–118', tool: 'bodies', focus: 'h1'
      },
      {
        title: ['量离精确相位还差几度', 'Measure the gap to exactness'],
        text: [
          '取两星间较短的圆弧，与 0°、60°、90°、120°、180° 逐一比较。记下最小差值，再查它是否落在所用容许度内。',
          'Compare the shorter arc between the rulers with 0°, 60°, 90°, 120° and 180°. Record the smallest difference and check it against your chosen orb.'
        ],
        ref: 'PDF 118–119', tool: 'aspects', focus: 'h7'
      },
      {
        title: ['把时间向后推', 'Advance the clock'],
        text: [
          '保存原始度数，稍稍推进时间，重算同一相位的差值。变小为入相，变大为离相。若跨过精确点，缩短时间步长再看。',
          'Keep the original degrees, advance time slightly and recalculate the same gap. A shrinking gap shows application and a widening gap shows separation. Use a shorter interval if you passed exactness.'
        ],
        ref: 'PDF 122–124', tool: 'chart', focus: 'h7'
      },
      {
        title: ['把联系放回时间线', 'Place contact on a timeline'],
        text: [
          '把已经发生的邀约和仍待发生的见面分两行写。若两星正在离相，写下哪件旧事更吻合，再查有没有下一次精确接触。',
          'Give the invitation and the pending meeting separate entries. If the rulers are separating, identify a past event that fits and check for a later exact contact.'
        ],
        ref: 'PDF 117–118', tool: 'journal'
      }
    ]
  },
  {
    id: 'horary-05', category: 'horary', mode: 'horary',
    title: ['古典卜卦占星指南', 'A Guide to Traditional Horary Astrology'],
    author: 'Olivia Barclay',
    intro: [
      '拿一次已有结果的岗位申请练习，看看盘中是双方直接联系，还是有第三颗星牵线。',
      'Revisit a completed job application and look for a direct link or a third planet acting as intermediary.'
    ],
    steps: [
      {
        title: ['按宫头取主星', 'Read rulers from cusps'],
        text: [
          '记录一宫和十宫宫头的实际星座，分别找出申请人与岗位的守护星。若你直接选了火星和土星，回头核对宫头。',
          'Read the signs on the first and tenth cusps to identify the applicant’s and role’s rulers. If you automatically picked Mars and Saturn, check those cusps again.'
        ],
        ref: 'PDF 25', tool: 'houses', focus: 'h10'
      },
      {
        title: ['先查落宫', 'Check house placement first'],
        text: [
          '查看十宫主是否落一宫，一宫主是否落十宫。给两个方向各记一个答案，保留它们和相位证据之间的区别。',
          'Is the tenth ruler in the first house? Is the first ruler in the tenth? Record each answer separately from the aspect evidence.'
        ],
        ref: 'PDF 30', tool: 'chart', focus: 'h1'
      },
      {
        title: ['追踪光线传递', 'Trace translation of light'],
        text: [
          '先查两颗主星能否直接成相，再找一颗更快的星。它是否刚离开其中一颗，接着向另一颗入相？按先后画出两段箭头。',
          'Check for a direct aspect. Then look for a faster planet separating from one ruler and next applying to the other. Draw the two arrows in time order.'
        ],
        ref: 'PDF 30', tool: 'aspects', focus: 'moon'
      },
      {
        title: ['区别光线收集', 'Distinguish collection of light'],
        text: [
          '若两主星互不成相，查看它们是否都向同一颗慢星入相。把这次的两支箭头画向同一终点，再与上一步的路线比较。',
          'If the rulers make no mutual aspect, check whether both apply to the same slower planet. Draw both arrows towards that planet and compare this pattern with the previous one.'
        ],
        ref: 'PDF 30', tool: 'aspects'
      }
    ]
  },
  {
    id: 'horary-06', category: 'horary', mode: 'election',
    title: ['选择与开始 · 古典择时占星', 'Choices & Inceptions · Traditional Electional Astrology'],
    author: 'Benjamin N. Dykes',
    intro: [
      '为一次陆路游览选两个可行的出发时刻，按书中第 VII.71 节的条件比较走访多地和停留休息。',
      'Choose two feasible departure times for a trip by land. Compare touring and staying put using the travel rules in section VII.71.'
    ],
    steps: [
      {
        title: ['先定行程节奏', 'Set the pace'],
        text: [
          '固定出发地，列出两个时间。先写清是想一路换地方，还是到一处住下，再记录两个时刻的上升星座。',
          'Keep the place fixed and list two times. Decide whether you want to keep moving or settle in one place, then record both rising signs.'
        ],
        ref: 'PDF 389', tool: 'election', focus: 'asc'
      },
      {
        title: ['比较上升模式', 'Compare rising modalities'],
        text: [
          '按这段陆路旅行规则，持续移动看基本星座，驻留休息看固定星座。将两张盘的上升归类，遇到变动星座就另列。',
          'In this passage, cardinal signs suit continued movement and fixed signs suit a stay. Classify each Ascendant and give mutable signs their own column.'
        ],
        ref: 'PDF 389', tool: 'chart', focus: 'asc'
      },
      {
        title: ['看月亮前后接触谁', 'Trace the Moon’s contacts'],
        text: [
          '对每个时刻查月亮刚离开的相位和下一个入相。分别标出涉及金星或木星的接触，缺一端时保留空格。',
          'For each time identify the Moon’s last separating and next applying aspects. Mark contacts with Venus or Jupiter and leave any unknown endpoint blank.'
        ],
        ref: 'PDF 388', tool: 'aspects', focus: 'moon'
      },
      {
        title: ['比较两种旅行目的', 'Compare two aims'],
        text: [
          '查看木星和金星各自离上升与天顶多远。把悠闲漫游、结伴游玩分两栏记录，再看改变旅行目的会不会改变时刻排序。',
          'Measure Jupiter’s and Venus’s distances from the Ascendant and Midheaven. Compare a leisurely tour with a social outing. Would a change of aim reverse your ranking?'
        ],
        ref: 'PDF 389', tool: 'chart', focus: 'mc'
      }
    ]
  },
  {
    id: 'horary-07', category: 'horary', mode: 'horary',
    title: ['琥珀卜卦占星实用简易教材', 'Amber’s Practical Horary Primer'],
    author: '琥珀',
    intro: [
      '假设有人发来消息，问母亲的钥匙能否找到。练习配对时间地点，再从母亲的宫位数到她的随身物品。',
      'Someone messages you about their mother’s missing keys. Pair a time with its location, then count houses from the mother to her possessions.'
    ],
    steps: [
      {
        title: ['配对时间和地点', 'Pair time with place'],
        text: [
          '选发问人写完消息的时刻和所在地，或你读懂问题的时刻和所在地。圈出所用的一组，检查有没有把两地混在一起。',
          'Use the sender’s time and place when finishing the message, or your time and place when you understood it. Mark the pair you used and check for a mixed location.'
        ],
        ref: 'PDF 16', tool: 'chart', focus: 'asc'
      },
      {
        title: ['把母亲当作起点', 'Start from the mother'],
        text: [
          '按本例取十宫为母亲，把十宫本身算作第一格。再走一格就是她的第二宫。写下这个宫在原盘上的编号。',
          'Use the tenth for the mother in this example. Count the tenth itself as one. Move one house to reach her second and write down its original house number.'
        ],
        ref: 'PDF 17', tool: 'houses', focus: 'h10'
      },
      {
        title: ['核对钥匙的主人', 'Check whose keys they are'],
        text: [
          '用原盘十一宫代表母亲的钥匙。找十一宫主，再与原盘二宫主比较。若物主换成提问者，你会跟踪哪颗星？',
          'The mother’s keys belong to the radical eleventh. Compare its ruler with the ruler of the radical second. Which planet would you track if the keys belonged to the sender?'
        ],
        ref: 'PDF 17', tool: 'houses', focus: 'h11'
      },
      {
        title: ['以月亮换座为界', 'Stop at the Moon’s sign change'],
        text: [
          '从月亮当前度数算出离换座还有多远。检查它在换座前能否与钥匙的代表星成精确相位。若月亮自己代表钥匙，改查它与母亲代表星的联系。',
          'Measure how far the Moon has to travel before leaving its sign. Can it perfect an aspect with the keys’ ruler first? If the Moon signifies the keys, check its link with the mother’s ruler instead.'
        ],
        ref: 'PDF 8', tool: 'lunar', focus: 'moon'
      }
    ]
  }
)
