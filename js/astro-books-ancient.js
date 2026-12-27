(globalThis.AstroBooks ||= []).push(
  {
    id: 'ancient-01', category: 'ancient', mode: 'natal',
    title: ['传统占星导论', 'Introductions to Traditional Astrology'],
    author: 'Abū Maʿshar & al-Qabīṣī',
    intro: ['把太阳当作参照，比较木星和月亮各自走到了周期的哪一段。',
      'Use the Sun as a reference to compare where Jupiter and the Moon stand in their cycles.'],
    steps: [
      {
        title: ['从合日走到对冲', 'From conjunction to opposition'],
        text: ['沿黄道从木星向前量到太阳，跨过白羊零度就加一圈。若弧长小于半圈，在图 43 标出合日后的一侧；超过半圈则标在对冲后。',
          'Measure forward in zodiacal order from Jupiter to the Sun, wrapping at Aries. On figure 43, mark an arc under 180° after conjunction and one over 180° after opposition.'],
        ref: 'PDF 54', tool: 'bodies', focus: 'jupiter'
      },
      {
        title: ['月亮换个起点', 'Reverse the starting point for the Moon'],
        text: ['这次从太阳沿黄道量到月亮。对照图 45，写下月亮正在走向满月还是下一次新月。恰好合日或冲日就标作分界。',
          'Now measure forward from the Sun to the Moon. Use figure 45 to decide whether it is heading toward full or new. Mark an exact conjunction or opposition as a boundary.'],
        ref: 'PDF 55', tool: 'lunar', focus: 'moon'
      },
      {
        title: ['量一量离日多远', 'Measure the distance from the Sun'],
        text: ['取日木之间较短的弧，与图 46 的 15° 和 7°30′ 两条界线比较。写下木星落在哪一段，并注明采用的是这张图的标准。',
          'Compare the shorter Sun–Jupiter arc with the 15° and 7°30′ boundaries in figure 46. Record the band Jupiter occupies and label the thresholds as specific to this diagram.'],
        ref: 'PDF 56', tool: 'chart', focus: 'sun'
      }
    ]
  },
  {
    id: 'ancient-02', category: 'ancient', mode: 'natal',
    title: ['占星选集', 'Anthologies'], author: 'Vettius Valens',
    intro: ['以福点所在的星座为第一宫，看看同一颗行星的宫位编号怎样改变。',
      'Count the sign of Fortune as the first place and see how the same planet changes house numbers.'],
    steps: [
      {
        title: ['定位福点', 'Locate Fortune'],
        text: ['抄下福点的星座与度数，找出该星座的传统守护星。列出同星座的七曜，再圈出最靠近福点的一颗。没有就留空。',
          'Note the sign and degree of Fortune and its traditional ruler. List the classical planets in that sign and circle the closest one to Fortune. Leave the list empty if none qualify.'],
        ref: 'PDF 119', tool: 'lots'
      },
      {
        title: ['保留原来的宫位', 'Keep the original houses'],
        text: ['先按本命盘记录福点和福点主的落宫。分别归入角宫、续宫或果宫，看看两者是否同类。',
          'Record the natal houses of Fortune and its ruler. Classify each as angular, succedent or cadent and see whether they match.'],
        ref: 'PDF 148', tool: 'houses'
      },
      {
        title: ['并排看两个点', 'Pair the two lots'],
        text: ['再找精神点及其守护星。回想一次亲手完成的作品，把实际操作和构思分开记下，分别与福点主和精神点主的落宫对读。',
          'Find Spirit and its ruler. Recall a project you made by hand. Compare the practical work with the house of Fortune’s ruler and the planning with that of Spirit’s ruler.'],
        ref: 'PDF 151', tool: 'lots'
      },
      {
        title: ['从福点数到十一', 'Count eleven from Fortune'],
        text: ['把福点所在星座算作一，顺数到十一，列出落在这里的行星。换回上升星座起算，看看这批行星原本在第几整宫。',
          'Count the sign of Fortune as one and follow the zodiac to eleven. List its planets. Count again from the rising sign to find their original whole-sign house.'],
        ref: 'PDF 153', tool: 'chart', focus: 'asc'
      }
    ]
  },
  {
    id: 'ancient-03', category: 'ancient', mode: 'election',
    title: ['占星诗集', 'Carmen Astrologicum'], author: 'Dorotheus of Sidon',
    intro: ['为一次读书会挑两个候选开场时间，逐项比较第五册的起始条件。',
      'Choose two possible starting times for a reading group and compare the opening conditions in Book V.'],
    steps: [
      {
        title: ['按半球读上升', 'Read the Ascendant by hemisphere'],
        text: ['固定地点，记下两次的上升星座。按图 50，北半球从巨蟹到射手为直升，摩羯到双子为曲升；南半球对调。赤道上略过此项。',
          'Keep the location fixed. In figure 50, Cancer through Sagittarius rise slowly in the north and Capricorn through Gemini rise quickly. Reverse in the south and skip this distinction at the equator.'],
        ref: 'PDF 278–279', tool: 'election', focus: 'asc'
      },
      {
        title: ['寻找相反的线索', 'Look for counterevidence'],
        text: ['检查木星、金星、火星、土星中哪些与上升同星座，哪些照见上升。若两组都出现，在候选时间旁记下两条相反的理由。',
          'Check Jupiter, Venus, Mars and Saturn for occupation of the rising sign or an aspect to it. If both traditional benefics and malefics appear, write down the competing arguments for that time.'],
        ref: 'PDF 278–279', tool: 'chart', focus: 'asc'
      },
      {
        title: ['对照开场时的日夜', 'Compare day and night starts'],
        text: ['太阳在地平线上方时，查上升和月亮是否都在火象或风象；在下方时改查土象或水象。把两次结果与参加者能否准时到场一起记录。',
          'With the Sun above the horizon, check whether both the Ascendant and Moon are in fire or air signs. Below it, check earth or water. Record both results alongside when people can actually attend.'],
        ref: 'PDF 280', tool: 'bodies', focus: 'moon'
      }
    ]
  },
  {
    id: 'ancient-04', category: 'ancient', mode: 'horary',
    title: ['基督教占星学 · 第一卷', 'Christian Astrology I'], author: 'William Lilly',
    intro: ['用第十九章的表格检查一颗星，分开记录它在星座和宫位中得到的力量。',
      'Audit one planet with the table in chapter 19. Keep its sign-based and house-based strengths separate.'],
    steps: [
      {
        title: ['先查入庙与擢升', 'Start with domicile and exaltation'],
        text: ['从问卜盘找出上升星座的传统守护星。抄下它所在的星座和度数，再查它是否入庙或擢升，两项分开写。',
          'Find the traditional ruler of the rising sign in the question chart. Copy its sign and degree, then check domicile and exaltation in separate columns.'],
        ref: 'PDF 163–164', tool: 'dignity', focus: 'asc'
      },
      {
        title: ['切换三分主', 'Choose the triplicity ruler'],
        text: ['用太阳与地平线的关系判定昼夜。按礼尼的表查上升主所在元素的当值三分主，若换成另一时段，守护星会变吗？',
          'Use the Sun’s position relative to the horizon to identify day or night. Look up the active triplicity ruler for the element occupied by the Ascendant ruler. Would the other sect change it?'],
        ref: 'PDF 164–166', tool: 'chart', focus: 'sun'
      },
      {
        title: ['另列偶然条件', 'List accidental conditions separately'],
        text: ['查上升主是否在第一、四、七或十宫，再核对它的顺逆行。把这两项写在另一栏，即使入庙也保留逆行这条记录。',
          'Check whether the Ascendant ruler occupies house 1, 4, 7 or 10 and note its direction of motion. Keep these in a separate column, retaining any retrograde motion even in domicile.'],
        ref: 'PDF 165', tool: 'bodies'
      }
    ]
  },
  {
    id: 'ancient-05', category: 'ancient', mode: 'horary',
    title: ['基督教占星学 · 第二卷', 'Christian Astrology II'], author: 'William Lilly',
    intro: ['借剑桥传闻的案例复盘一条已经核实的消息。先遮住结果，读完盘再看事实。',
      'Use the Cambridge rumour case to revisit a report you have verified. Hide the outcome until you finish reading the chart.'],
    steps: [
      {
        title: ['列出四个轴点', 'List the four angles'],
        text: ['用当初提出疑问的时地起盘。写下四个轴点的星座，数一数有几个属于开创星座。另记火星和土星各离最近的轴点多少度。',
          'Cast for the time and place of the original question. Count the angles in cardinal signs. Separately record the distance of Mars and Saturn from their nearest angles.'],
        ref: 'PDF 98', tool: 'houses', focus: 'mc'
      },
      {
        title: ['追踪月亮的前后联系', 'Trace the Moon’s contacts'],
        text: ['记下月亮是否在果宫。找它最近离开的相位和正在接近的相位，比较案例中木星到金星的次序。资料不足时把缺的一端标成未知。',
          'Note whether the Moon is cadent. Compare its most recent separating and next applying contacts with the sequence from Jupiter to Venus in the example. Mark missing contacts as unknown.'],
        ref: 'PDF 99', tool: 'aspects', focus: 'moon'
      },
      {
        title: ['换一个问题再读', 'Change the question'],
        text: ['保留这张盘，试问“我和手足怎样沟通？”把第三宫主写进笔记，划掉只适用于传闻的判断。最后揭开原消息的核实记录，注明查证来源。',
          'Keep the chart and ask how you communicate with siblings. Add the third-house ruler to your notes and cross out claims specific to the rumour. Reveal the verified outcome and cite the source of that verification.'],
        ref: 'PDF 99–100', tool: 'journal', focus: 'h3'
      }
    ]
  },
  {
    id: 'ancient-06', category: 'ancient', mode: 'natal',
    title: ['托勒密四书', 'Tetrabiblos'], author: 'Claudius Ptolemy',
    intro: ['先数星座之间的间隔，再看行星的实际度数，辨认两种读法可能产生的差异。',
      'Count the intervals between signs before checking planetary degrees to see where the two readings diverge.'],
    steps: [
      {
        title: ['只按星座计数', 'Count signs alone'],
        text: ['以月亮所在星座为零，沿较短方向数到木星星座。相隔二、三、四、六个星座时，依次记为六合、刑、拱、冲。同星座另记。',
          'Start at zero in the Moon’s sign and count the shorter distance to Jupiter’s sign. Two, three, four and six steps give sextile, square, trine and opposition respectively. Record a shared sign separately.'],
        ref: '第一书 第13章 星座的相位', tool: 'chart', focus: 'moon'
      },
      {
        title: ['检查一格与五格', 'Check one and five steps'],
        text: ['从月亮星座向两侧各数一格、五格，找出落在这四处的七曜。这些位置缺少上一章列出的四种相位，另查是否还有互望等关系。',
          'Count one and five signs in both directions from the Moon. List classical planets there. These positions lack the four aspects above. Check separately for other links such as signs that behold each other.'],
        ref: '第一书 第16章 不相关的星座', tool: 'bodies', focus: 'moon'
      },
      {
        title: ['再查实际角距', 'Check the actual angle'],
        text: ['回到月亮和木星，比较实际角距与最近的主要相位。若相位表收录这对行星，写下入相或出相；若没有，保留先前的星座记录。',
          'Return to the Moon and Jupiter. Compare their angular distance with the nearest major aspect. If the table lists the pair, record application or separation. Otherwise keep the sign-level observation.'],
        ref: '第一书 第24章 入相位，出相位和其他影响力', tool: 'aspects', focus: 'jupiter'
      }
    ]
  },
  {
    id: 'ancient-07', category: 'ancient', mode: 'natal',
    title: ['本命占星解读', 'The Judgments of Nativities'], author: 'Abū ʿAlī al-Khayyāṭ',
    intro: ['选一次已经结束的远行，用旅行章的不同线索复盘出发和停留的经历。',
      'Revisit a completed journey using the travel chapter’s separate clues for movement and staying put.'],
    steps: [
      {
        title: ['列出远行相关的行星', 'Build a travel list'],
        text: ['抄下第九宫宫头、传统宫主和宫内七曜，再单列火星。若火星已经在名单里，写明它兼任的角色，别算成两颗星。',
          'Note the ninth cusp, its traditional ruler and any classical planets in the house. Add Mars. If already listed, mark its second role without counting it twice.'],
        ref: 'PDF 25', tool: 'houses', focus: 'h9'
      },
      {
        title: ['看两位宫主能否接上', 'Compare the two rulers'],
        text: ['找上升主与九宫主的相位，核对哪颗正在靠近准确角度。若两宫同主，记为同一颗星兼任，跳过相位判断。',
          'Find the aspect between the rulers of the first and ninth houses and check which is moving toward exactness. If one planet rules both, note the shared role and skip this aspect test.'],
        ref: 'PDF 26', tool: 'aspects', focus: 'asc'
      },
      {
        title: ['给停留找一条证据', 'Test a clue for staying put'],
        text: ['找出月亮所在星座的传统守护星，检查两者有无主要相位。回忆旅途中哪段时间停留最久，写下一项能解释停留的现实原因。',
          'Identify the traditional ruler of the Moon’s sign and check for a major aspect between them. Recall your longest stop on the journey and give a practical reason for its length.'],
        ref: 'PDF 26', tool: 'aspects', focus: 'moon'
      }
    ]
  },
  {
    id: 'ancient-08', category: 'ancient', mode: 'horary',
    title: ['萨尔占星全集 ①', 'The Astrology of Sahl ibn Bishr I'], author: 'Sahl ibn Bishr',
    intro: ['用一次约见的问题追踪第三颗行星，辨别光线传递、收集和切断。',
      'Use a question about arranging a meeting to distinguish translation, collection and interruption by a third planet.'],
    steps: [
      {
        title: ['找传话的快星', 'Find a fast messenger'],
        text: ['用一宫主和七宫主代表约见双方。对照图 10，检查月亮是否刚离开其中一颗，又向另一颗入相。月亮若已代表一方，另找一颗更快的星。',
          'Use the first and seventh rulers for the two people. As in figure 10, check whether the Moon separates from one and applies to the other. If it already represents a person, look for another faster planet.'],
        ref: 'PDF 89', tool: 'horary', focus: 'moon'
      },
      {
        title: ['寻找共同接收者', 'Find a common recipient'],
        text: ['若双方没有直接相位，检查是否都向同一颗较慢的行星入相。像图 11 那样画两支朝向它的箭头，缺一支就暂不判作收集。',
          'If the two rulers lack a direct aspect, check whether both apply to the same slower planet. Draw two arrows toward it as in figure 11. With only one arrow, leave collection unconfirmed.'],
        ref: 'PDF 89–90', tool: 'aspects'
      },
      {
        title: ['谁会先到达', 'Which contact comes first?'],
        text: ['若两位宫主正在入相，查有无第三颗星抢先与其中一颗成相。按速度和剩余角距估计次序，遇到留或逆行就标作待复核。',
          'If the rulers are applying, check whether a third planet perfects an aspect to either first. Estimate the order from speed and remaining arc. Flag stations and retrogrades for review.'],
        ref: 'PDF 90–91', tool: 'bodies'
      }
    ]
  }
);
