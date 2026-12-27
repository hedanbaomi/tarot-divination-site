(globalThis.AstroBooks ||= []).push(
  {
    id: 'modern-01', category: 'modern', mode: 'natal',
    title: ['人生的十二个面向', 'The Twelve Houses'], author: 'Howard Sasportas',
    intro: [
      '回想一次与人合作的经历，从初次见面、分工到公开展示，沿着角宫重看三个场景。请用出生时间可靠的盘。',
      'Use a reliably timed chart to revisit a collaboration through three angular houses, from introductions to the public result.'
    ],
    steps: [
      {
        title: ['第一次见面', 'First impressions'], tool: 'houses', focus: 'h1', ref: 'PDF 45',
        text: [
          '查第一宫宫头星座和宫内行星。选一个动作描述你怎样加入讨论，再写下当天实际说的第一句话。空宫时只用宫头。',
          'Check the first cusp and any planets in the house. Pick a verb for how you join a discussion. Compare it with your actual opening words. For an empty house, use the cusp alone.'
        ]
      },
      {
        title: ['谁来补位', 'Sharing the work'], tool: 'houses', focus: 'h7', ref: 'PDF 79',
        text: [
          '对照第一宫和第七宫宫头。写出你当时希望搭档承担的任务，再找一次你自己承担同类任务的经历。',
          'Compare the first and seventh cusps. Name a task you expected your partner to take on, then recall a time you did that same kind of work yourself.'
        ]
      },
      {
        title: ['台前与幕后', 'In public and in private'], tool: 'houses', focus: 'h10', ref: 'PDF 96',
        text: [
          '比较第十宫与第四宫的星座和落星。用两句话介绍同一份成果，一句给观众听，一句写给熟悉幕后过程的人。哪里有差别？',
          'Compare signs and planets in the tenth and fourth houses. Describe the result once for an audience and once for someone who saw the work backstage. What changes?'
        ]
      }
    ]
  },
  {
    id: 'modern-02', category: 'modern', mode: 'natal',
    title: ['内在的天空', 'The Inner Sky'], author: 'Steven Forrest',
    intro: [
      '选一个近期决定，分别从个人目标、情绪需要和外在表现来解释，最后试写一句完整的人物速写。',
      'Explore one recent decision through identity, emotional needs and outward behavior. Bring the three together in a one-sentence portrait.'
    ],
    steps: [
      {
        title: ['太阳指向的目标', 'A solar aim'], tool: 'bodies', focus: 'sun', ref: 'PDF 261–263',
        text: [
          '记下太阳星座和宫位。用星座提示做事的方式，用宫位限定生活场景。那次决定里，你想练成哪一种能力？',
          'Read the Sun’s sign as a way of acting and its house as the setting. What ability were you trying to develop when you made that decision?'
        ]
      },
      {
        title: ['月亮需要的条件', 'What the Moon needs'], tool: 'bodies', focus: 'moon', ref: 'PDF 263',
        text: [
          '查看月亮星座和宫位。回想做决定前最犹豫的时刻，写下一项让你安心的条件。它与刚才的目标相容吗？',
          'Check the Moon’s sign and house. Recall the moment of greatest hesitation and name one condition that helped you feel secure. Did it fit your aim?'
        ]
      },
      {
        title: ['旁人看到什么', 'An outside view'], tool: 'chart', focus: 'asc', ref: 'PDF 262–263',
        text: [
          '按上升星座猜想旁人会怎样描述你的表现，再列出他们真正能看见的动作。出生时间不确定时，先略过上升。',
          'Use the rising sign to imagine how an observer might describe you. List what they could actually see. Skip the Ascendant if the birth time is uncertain.'
        ]
      },
      {
        title: ['把三条线索写成一句话', 'Write one sentence'], tool: 'aspects', focus: 'sun', ref: 'PDF 263–264',
        text: [
          '查日月之间及它们与上升的相位。任选一条说明两种倾向如何配合或冲突。若未列出相位，直接用目标、需要和行动串起这次决定。',
          'Look for aspects among the Sun, Moon and Ascendant. Use one to describe cooperation or tension. If none appear, connect aim, need and action in one sentence about the decision.'
        ]
      }
    ]
  },
  {
    id: 'modern-03', category: 'modern', mode: 'transit',
    title: ['变幻的天空', 'The Changing Sky'], author: 'Steven Forrest',
    intro: [
      '选一件已有日期记录的往事，比较慢行星与快行星在事发前后的变化。先写事实，再解释星盘。',
      'Pick a documented past event and compare slow and fast transits around its date. Record the facts before interpreting the chart.'
    ],
    steps: [
      {
        title: ['分清两张盘', 'Identify the two layers'], tool: 'transits', focus: 'moon', ref: 'PDF 74',
        text: [
          '设定事件日期，找出本命月亮的度数。查看哪颗行运行星与它形成相位，分栏记下移动的一方和固定的一方。没有相位就换一个本命点。',
          'Set the event date and locate the natal Moon by degree. Find a transit to it and record the moving planet and fixed target separately. Choose another natal point if there is no contact.'
        ]
      },
      {
        title: ['比较持续时间', 'Compare duration'], tool: 'transits', focus: 'saturn', ref: 'PDF 82',
        text: [
          '记下行运土星与行运月亮的位置，把日期往后移一天再看。哪颗移动得更多？再隔一周检查原来的相位是否还在。',
          'Record transiting Saturn and the transiting Moon. Advance one day and compare how far each moved. Check a week later to see which original contacts remain.'
        ]
      },
      {
        title: ['同一机会的两种走法', 'Two responses to one opening'], tool: 'transits', focus: 'jupiter', ref: 'PDF 125',
        text: [
          '回到原日期，查看行运木星落入哪个本命宫位。围绕这个领域，分别写下把握机会和任它过去的做法，再与当时的记录对照。',
          'Return to the event date and locate transiting Jupiter in the natal houses. In that area of life, describe taking an opportunity and letting it pass. Compare both with your notes.'
        ]
      }
    ]
  },
  {
    id: 'modern-04', category: 'modern', mode: 'natal',
    title: ['昨日的天空', 'Yesterday’s Sky'], author: 'Steven Forrest',
    intro: [
      '把书中的交点故事当作想象练习，用当下可观察的习惯检验它。星盘无法证实前世经历。',
      'Treat the nodal story as an imaginative exercise and test it against present habits. A chart cannot establish a past life.'
    ],
    steps: [
      {
        title: ['认出熟悉的反应', 'Recognize a reflex'], tool: 'chart', focus: 'node', ref: 'PDF 77',
        text: [
          '找到北交点，沿圆心看向相距 180° 的南交点。记下南交点星座，再写一个你在压力下反复做出的动作。',
          'Locate the North Node and look 180° across the wheel for the South Node. Note its sign and describe one action you repeat under pressure.'
        ]
      },
      {
        title: ['给习惯安排场景', 'Set the scene'], tool: 'houses', focus: 'node', ref: 'PDF 81',
        text: [
          '查南交点所在宫位，用它选一个生活场景，再用南交点星座描写反应方式。换个场景试一次，哪一版更贴近你的经历？',
          'Use the South Node’s house to choose a setting and its sign to sketch the response. Try the same response in another setting. Which version fits your experience better?'
        ]
      },
      {
        title: ['给故事加一个角色', 'Add a character'], tool: 'bodies', focus: 'node', ref: 'PDF 83',
        text: [
          '将各行星度数与南交点比较。若有紧密合相，让这颗行星扮演一个角色，写下它怎样影响你的选择。没有合相就保留原来的故事。',
          'Compare planetary positions with the South Node. For a close conjunction, cast that planet as a character and describe its influence on the choice. Keep the original story if none is close.'
        ]
      },
      {
        title: ['另写一个结局', 'Try another ending'], tool: 'journal', focus: 'node', ref: 'PDF 77',
        text: [
          '在交点记录旁写下一个触发情境、一种惯常反应和一个可尝试的新动作。下次遇到同类情境，再补记实际做法。',
          'Alongside the nodal notes, record a trigger, your usual response and one different action to try. When the situation recurs, add what you actually did.'
        ]
      }
    ]
  },
  {
    id: 'modern-05', category: 'modern', mode: 'natal',
    title: ['猫咪占星指南', 'A Guide to Cat Astrology'], author: 'Eliane K. Arav',
    intro: [
      '用猫咪的出生资料或示例盘做观察游戏。把猜测和观察分开记录，日期不详时别从性格反推出生日期。',
      'Play an observation game using a cat’s birth details or a sample chart. Keep guesses separate from observations and leave unknown birth dates open.'
    ],
    steps: [
      {
        title: ['生日有多准确', 'How precise is the birthday?'], tool: 'bodies', focus: 'sun', ref: 'PDF 10',
        text: [
          '查看太阳星座。若只知道大致日期，分别排出最早和最晚可能日期的盘。太阳若换座，就把两个候选都记下。',
          'Check the Sun’s sign. For an approximate birthday, chart the earliest and latest plausible dates. If the Sun changes signs, keep both possibilities.'
        ]
      },
      {
        title: ['门口的第一反应', 'A visitor at the door'], tool: 'chart', focus: 'asc', ref: 'PDF 122',
        text: [
          '若有可靠出生时间，参考上升星座猜猜熟人进门时猫会先做什么。时间不详就跳过猜测。下次自然遇到这个场景时，记下第一个动作。',
          'With a reliable birth time, use the rising sign to guess the cat’s first move when a familiar visitor arrives. Skip the guess if the time is unknown. Record the first action next time it happens naturally.'
        ]
      },
      {
        title: ['猫在哪里放松', 'Where does the cat settle?'], tool: 'bodies', focus: 'moon', ref: 'PDF 144',
        text: [
          '用月亮星座联想一种让猫放松的环境。连续三次记下猫自己选择的休息地点和周围动静，圈出与猜测不符的一次，若都相符也照实记录。',
          'Let the Moon’s sign suggest a restful setting. On three occasions, note the spot the cat chooses and what is happening nearby. Mark any mismatch with your guess, or record that all three fit.'
        ]
      }
    ]
  },
  {
    id: 'modern-06', category: 'modern', mode: 'natal',
    title: ['顺逆皆宜的人生', 'Aspects in Astrology'], author: 'Sue Tompkins',
    intro: [
      '选一对行星，从夹角和容许度入手，再尝试交换两颗行星在解释中的主次。',
      'Start with the angle and orb of a planetary pair, then reverse the roles of the two planets in your interpretation.'
    ],
    steps: [
      {
        title: ['核对夹角', 'Check the angle'], tool: 'aspects', ref: 'PDF 64',
        text: [
          '选一条主要相位，把两颗行星的位置换成黄经。取两者差值的绝对值，超过 180° 就用 360° 减去它。结果最接近哪个标准角？',
          'Pick a major aspect and convert both positions to zodiacal longitude. Take the absolute difference. If it exceeds 180°, subtract it from 360°. Which exact aspect angle is nearest?'
        ]
      },
      {
        title: ['收窄容许度', 'Narrow the orb'], tool: 'aspects', ref: 'PDF 102',
        text: [
          '算出实测夹角离标准角差几度，与表中数值核对。试着只保留偏差不超过 2° 的相位。刚选的那一条还在吗？',
          'Calculate the distance from the exact angle and compare it with the listed orb. On paper, keep only aspects within 2° of exact. Does your pair remain?'
        ]
      },
      {
        title: ['交换主角', 'Reverse the roles'], tool: 'bodies', ref: 'PDF 104',
        text: [
          '查看这两颗行星各自的星座和宫位。先写甲怎样改变乙的表达，再写乙怎样改变甲。用一次具体经历判断哪种读法更贴切。',
          'Check both planets’ signs and houses. Describe how the first modifies the second, then reverse the roles. Use a specific experience to decide which reading fits better.'
        ]
      }
    ]
  }
);
