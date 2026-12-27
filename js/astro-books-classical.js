(globalThis.AstroBooks ||= []).push(
  {
    id: 'classical-01', category: 'classical', title: ['实用占星学', 'Practical Astrology'],
    author: '秦瑞生', mode: 'natal',
    intro: [
      '借用书中案例的分栏法，给水星做一张简表，看看不同栏目给出的线索是否一致。',
      'Use the case study’s separate columns to build a short profile of Mercury. Do the clues agree?'
    ],
    steps: [
      {
        title: ['先填星座栏', 'Start with the sign'],
        text: [
          '找出水星的星座和度数。查它是否入庙、入旺、失势或落陷。四项都不符就留空，暂不计分。',
          'Find Mercury’s sign and degree. Check domicile, exaltation, detriment and fall. Leave the cell blank if none applies. Skip scoring for now.'
        ],
        ref: 'PDF 54', tool: 'dignity', focus: 'mercury'
      },
      {
        title: ['另记落宫与运行', 'Record house and motion separately'],
        text: [
          '抄下水星的宫位和顺逆行状态。对照案例表里的宫位与运行两栏，各写一条观察，保留上一栏的原始记录。',
          'Note Mercury’s house and direction of motion. Make one observation for each of these two rows in the case table, keeping the sign entry intact.'
        ],
        ref: 'PDF 54–55', tool: 'bodies', focus: 'mercury'
      },
      {
        title: ['复查与上升点的联系', 'Check the Ascendant connection'],
        text: [
          '在盘轮上找上升点。量出它与水星的较短夹角，写下最近的主要相位和偏差。若偏差很大，标为未见紧密联系。',
          'Measure the shorter arc from the Ascendant to Mercury. Record the nearest major aspect and its deviation. Flag a wide gap as no close contact.'
        ],
        ref: 'PDF 56', tool: 'chart', focus: 'asc'
      }
    ]
  },
  {
    id: 'classical-02', category: 'classical', title: ['占星与真我', 'Astrology and the Authentic Self'],
    author: 'Demetra George', mode: 'natal',
    intro: [
      '从出生时间的来源开始，按附录的方法手算本命月相。保留计算过程，方便核对临界值。',
      'Check the source of the birth time, then work out the natal lunar phase by hand using the appendix. Keep the arithmetic for boundary checks.'
    ],
    steps: [
      {
        title: ['注明时间来源', 'Document the time source'],
        text: [
          '对照当前盘的出生时刻，记下时间来自原始记录、回忆还是估计。若只知道大致时段，把可能的起止时间写在一起。',
          'Check the chart time against its source. Mark it as documented, recalled or estimated. If only a time window is known, record both ends.'
        ],
        ref: 'PDF 98', tool: 'journal', focus: 'asc'
      },
      {
        title: ['从太阳数到月亮', 'Count from the Sun to the Moon'],
        text: [
          '把日月位置换算成从白羊座零度起算的黄经。用月亮黄经减太阳黄经，若为负就加 360°。保留大于 180° 的结果。',
          'Convert both positions to longitude from 0° Aries. Subtract the Sun from the Moon and add 360° if negative. Keep results above 180°.'
        ],
        ref: 'PDF 362', tool: 'bodies', focus: 'sun'
      },
      {
        title: ['核对八段月相', 'Check the eight phases'],
        text: [
          '从新月起，每 45° 记一段。用手算角度查表，再对照盘中的月相。若恰逢分界，记录度分和双方采用的分界规则。',
          'Count 45° sectors starting at the new Moon. Look up your angle and compare it with the chart phase. At a boundary, record degrees, minutes and both conventions.'
        ],
        ref: 'PDF 363', tool: 'lunar', focus: 'moon'
      }
    ]
  },
  {
    id: 'classical-03', category: 'classical', title: ['占星学（上）', 'Astrology, Volume I'],
    author: '秦瑞生', mode: 'natal',
    intro: [
      '保持出生资料不变，用整宫制和等宫制各排一次月亮的位置，追踪分宫起点带来的差异。',
      'Hold the birth data fixed and place the Moon in whole-sign and equal houses. Trace any difference back to the starting point.'
    ],
    steps: [
      {
        title: ['标两个起点', 'Mark two starting points'],
        text: [
          '读出上升星座及度分。在纸上分别标出该星座的 0° 和上升点的实际度数，作为整宫制与等宫制的第一宫起点。',
          'Read the rising sign and exact Ascendant. Mark 0° of that sign for the first whole-sign house and the Ascendant itself for the first equal house.'
        ],
        ref: 'PDF 70–71', tool: 'chart', focus: 'asc'
      },
      {
        title: ['给月亮排两次宫位', 'Place the Moon twice'],
        text: [
          '记下月亮黄经。从两个起点分别沿黄道每隔 30° 画一条宫界，数出月亮各落第几宫。若落宫不同，圈出被移过月亮的那条宫界。',
          'Note lunar longitude. Mark cusps every 30° from each starting point and count the Moon’s house each time. If it changes, circle the cusp that crossed the Moon.'
        ],
        ref: 'PDF 71', tool: 'bodies', focus: 'moon'
      },
      {
        title: ['比较宫位类别', 'Compare house classes'],
        text: [
          '将两次结果归类。1、4、7、10 为始宫，2、5、8、11 为续宫，其余为果宫。对照当前宫表，说明哪一种算法与它一致，或两者都不符。',
          'Classify both results. Houses 1, 4, 7 and 10 are angular, 2, 5, 8 and 11 succedent, and the rest cadent. Which results match the current house table?'
        ],
        ref: 'PDF 120–121', tool: 'houses', focus: 'moon'
      }
    ]
  },
  {
    id: 'classical-04', category: 'classical', title: ['占星学（下）', 'Astrology, Volume II'],
    author: '秦瑞生', mode: 'natal',
    intro: [
      '把金星沿至日轴作镜像，再求反映点。用盘上的实际位置验证这两个几何点。',
      'Reflect Venus across the solstice axis and find the opposite point. Check both constructions against positions on the wheel.'
    ],
    steps: [
      {
        title: ['换成连续黄经', 'Convert to continuous longitude'],
        text: [
          '从白羊座起给星座编号 0 至 11。用金星所在星座的编号乘 30°，再加星座内的度分，记为 λ。',
          'Number signs from 0 for Aries through 11 for Pisces. Multiply the index of Venus’s sign by 30° and add its degree and minute within the sign. Call this λ.'
        ],
        ref: 'PDF 11', tool: 'bodies', focus: 'venus'
      },
      {
        title: ['沿至日轴找映点', 'Reflect across the solstice axis'],
        text: [
          '在巨蟹座和摩羯座的 0° 之间画一条想象的直径。计算 180° − λ，负值加 360°。核对金星和映点到同一至日点的弧距是否相等。',
          'Picture a diameter from 0° Cancer to 0° Capricorn. Compute 180° − λ and add 360° if negative. Check that Venus and its antiscion lie equally far from the same solstice.'
        ],
        ref: 'PDF 12–13', tool: 'chart', focus: 'venus'
      },
      {
        title: ['检验反映点', 'Test the contra-antiscion'],
        text: [
          '映点加 180° 得到反映点，达到 360° 就减去一圈。在行星表中分别找离两点最近的其他行星，记下实际角距，跨越白羊座零度时取短弧。',
          'Add 180° to the antiscion and subtract a full turn if needed. Find the other planet nearest each point. Record the smaller arc, including across 0° Aries.'
        ],
        ref: 'PDF 13–14', tool: 'bodies', focus: 'venus'
      }
    ]
  },
  {
    id: 'classical-05', category: 'classical', title: ['当代古典占星研究', 'Traditional Astrology for Today'],
    author: 'Benjamin N. Dykes', mode: 'natal',
    intro: [
      '拿火星和月亮做对照。先看星座之间的关系，再观察容许度怎样改变相位表。',
      'Compare Mars and the Moon by sign first. Then see how an orb changes what appears in an aspect table.'
    ],
    steps: [
      {
        title: ['数两个星座的间隔', 'Count sign intervals'],
        text: [
          '从火星星座走到月亮星座，取较短方向，数跨过几条星座边界。同座记 0，跨 2、3、4、6 条分别记作六合、刑、拱、冲。',
          'Take the shorter route from the sign of Mars to the Moon’s sign. Count boundaries crossed. Zero means co-presence. Two, three, four and six indicate sextile, square, trine and opposition.'
        ],
        ref: 'PDF 139', tool: 'bodies', focus: 'mars'
      },
      {
        title: ['改用实际度数', 'Switch to degrees'],
        text: [
          '量出月火短弧，求它和最近的主要相位角相差几度。试用 3° 作练习门槛，比较手算结果与相位表，标出受容许度影响的差别。',
          'Measure the shorter Moon–Mars arc and its distance from the nearest major aspect. Try a 3° cutoff for this exercise. Compare with the aspect list and flag any difference due to orb.'
        ],
        ref: 'PDF 140–141', tool: 'aspects', focus: 'moon'
      },
      {
        title: ['画出火星的盲区', 'Map aversion from Mars'],
        text: [
          '把火星所在星座算作第一座，依次找出第 2、6、8、12 座。月亮是否落在其中？把这个答案和相位表是否列出月火相位分开记录。',
          'Count the sign of Mars as first. Locate the second, sixth, eighth and twelfth signs from it. Is the Moon in one? Record this separately from whether a Moon–Mars aspect appears in the list.'
        ],
        ref: 'PDF 142–143', tool: 'chart', focus: 'mars'
      }
    ]
  },
  {
    id: 'medical-01', category: 'medical', title: ['古典医学占星', 'Classical Medical Astrology'],
    author: 'Oscar Hofman', mode: 'horary',
    intro: [
      '选定医学卜卦、疾运或本命的时刻，核对征象星、定位和月亮的实际位置。医学占星工作页提供逐项计算和独立的观察记录。',
      'Choose the question, onset or birth time. Follow significators, dispositors and the Moon in the medical astrology workspace. Keep observations separate from symbolic readings.'
    ],
    steps: [
      { title:['选择时刻与宫主','Choose the clock and ruler'], ref:'PDF 66, 82–85', tool:'medical', focus:'h1',
        text:['医学卜卦填理解问题的时刻，从一宫主开始。若确知当事人因病卧床的时间，可单独排疾运盘，另查六宫主。不要互换两种时刻。',
              'Use the moment the question was understood and start with the first ruler. If the moment of taking to bed is known, cast a separate decumbiture and inspect the sixth ruler. Keep the times distinct.'] },
      { title:['比较星体与落座','Compare body and sign'], ref:'PDF 80–82, 86–87', tool:'medical', focus:'asc',
        text:['对照一宫主的冷热、干湿象征与落座元素，找出落座的传统守护星，再看这颗定位星在哪里。分开记下三项，不把象征标签当作身体指标。',
              'Compare the symbolic qualities assigned to the first ruler and its sign. Locate that sign’s ruler and its placement. Keep the three entries separate from physical measurements.'] },
      { title:['复核自守、接纳与月亮','Check self-disposition, reception and Moon'], ref:'PDF 96–98', tool:'medical', focus:'moon',
        text:['若宫主入庙，定位链会回到自身。另列日距、顺逆、月亮刚分离和即将形成的相位，检查哪些线索重复，哪些互相冲突。',
              'A ruler in domicile points back to itself. List solar distance, motion and the lunar contacts just past and approaching. Check where the observations agree or diverge.'] },
      { title:['疾运盘的十六分位','Sixteen lunar intervals'], ref:'PDF 84–85', tool:'medical', focus:'moon',
        text:['只在疾运盘里，以起盘月亮黄经为零，核对每推进 22.5° 的实际时刻。可从已有观察日志中选同日记录进行对照。',
              'For a decumbiture, use the chart Moon as zero. Compare the times of its successive 22.5° advances with observations already recorded on those dates.'] },
      { title:['本命与复盘','Natal context and review'], ref:'PDF 208–210', tool:'medical', focus:'h6',
        text:['切到本命资料，列出第六宫宫头、宫主与宫内七曜。把出生盘和另一次观察的时间分开保存，回看时先读原始记录。',
              'Use birth data to examine the sixth cusp, its ruler and occupants among the seven traditional planets. Save separate charts for distinct times and revisit your observations first.'] }
    ]
  }
);
