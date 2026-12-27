/* Mystagogus © Josephine McCarthy 2022. English titles follow the Card
 * Keyword Index. Chinese titles follow the Grind Uncut Jade first edition.
 * The Chinese readings are condensed for the card view. */
const mystagogusSource = "Josephine McCarthy《Mystagogus》· 琢璞（Grind Uncut Jade）简体中文第一版";

function getMystagogusImagePath(num) {
  var n = num < 10 ? "0" + num : String(num);
  return "assets/cards/m/m-" + n + ".jpeg";
}

const mystagogusDeck = [
  {
    number: 1,
    nameEn: "Progenitor",
    name: "祖气",
    legacyName: "始源者",
    uprightKeywords: ["思想成形", "神圣临在", "先入之见", "黎明之前"],
    uprightMeaning: "所问之事有神圣力量参与，转变可能还看不出端倪。身处困境时也指神圣的陪伴。落在受限或否定的位置，则表示没有这种介入。"
  },
  {
    number: 2,
    nameEn: "Fate Creation",
    name: "命运创造",
    legacyName: "命运创生",
    uprightKeywords: ["新的开始", "重大变化", "创造性的力量", "诞生与重生", "新路"],
    uprightMeaning: "一段新的命运周期正在萌芽。眼前看似短暂的小事，可能改变往后许多年的方向。问修习，也可指旧信念瓦解、灵魂觉醒。"
  },
  {
    number: 3,
    nameEn: "Fate Weavers",
    name: "命运织者",
    legacyName: "命运编织者",
    uprightKeywords: ["有益的影响", "命运的馈赠", "护佑", "长期的影响"],
    uprightMeaning: "小小的决定可能影响一生。落在有利或未来的位置，诸行星之灵会助你前行。受阻则表示走的路与自身命运相逆。"
  },
  {
    number: 4,
    nameEn: "Harvester",
    name: "收割者",
    uprightKeywords: ["死亡", "改变", "解放", "时间有限", "命运周期的终结"],
    uprightMeaning: "一个阶段、一套信念或一项魔法工作将要结束，或必须结束。落在过去或受阻的位置，不预示新的终结。"
  },
  {
    number: 5,
    nameEn: "Awakening",
    name: "觉醒",
    uprightKeywords: ["醒来", "涌现", "启示", "觉醒于力量", "直面真相"],
    uprightMeaning: "走出迷惑或魔法上的蛰伏期，重新有了活力，也看清了实情。若问自己是否已觉醒，落在过去或受阻的位置都指尚未醒来。"
  },
  {
    number: 6,
    nameEn: "Student",
    name: "学生",
    uprightKeywords: ["学习", "仍在发展", "纯真", "未完成", "新技能"],
    uprightMeaning: "眼前的经历能教会你重要的本领。落在警告位，所学还不足以承担这项工作。受阻也可能表示在这里已学无可学。"
  },
  {
    number: 7,
    nameEn: "Path",
    name: "道路",
    uprightKeywords: ["命运道路", "信任", "肯定", "正确", "向前迈进"],
    uprightMeaning: "问方向，落在当下、近期或答案位，表示路走对了。近过去指旧路逐渐消退，远过去指机会已逝。受阻则眼下此路不通。"
  },
  {
    number: 8,
    nameEn: "Daimon",
    name: "守护者",
    legacyName: "守护灵",
    uprightKeywords: ["谨慎前行", "见证", "指引", "命运攸关", "是"],
    uprightMeaning: "守护者的靠近往往意味着命运到了关口。选择时须诚实谨慎，肯为自己的决定负责。落在困难位置，可能要靠自己脱困。"
  },
  {
    number: 9,
    nameEn: "Purification",
    name: "净化",
    uprightKeywords: ["仪式清理", "净化", "祝圣", "沐浴", "清洁空间"],
    uprightMeaning: "开始魔法工作前，先净化自身和场地。新设的空间可能还需祝圣。日常可指打扫住所或调整起居。"
  },
  {
    number: 10,
    nameEn: "Dreams",
    name: "梦境",
    uprightKeywords: ["睡眠", "做梦", "灵视", "梦中交流", "需要休息"],
    uprightMeaning: "可指睡眠、梦中讯息或灵视工作。落在内在世界，睡梦中仍可能在学习。受阻时，日常可指睡眠不安，问方法则不宜借梦或灵视推进。"
  },
  {
    number: 11,
    nameEn: "Wheel",
    name: "轮转",
    legacyName: "轮盘",
    uprightKeywords: ["改变", "成长", "决定", "成熟", "扩展"],
    uprightMeaning: "当前的命运周期正在变化，牌位指出变化发生在哪个领域。落在过去，局面趋稳。受阻时，所求的变化暂不会发生。"
  },
  {
    number: 12,
    nameEn: "Perception",
    name: "感知",
    uprightKeywords: ["留意", "征兆", "预知", "真相", "揭露隐藏的信息"],
    uprightMeaning: "牌位指出你忽略了什么。问魔法对策，宜先观察，暂缓施法。受阻时，可能没看清真相，也可能把自己的担忧当成了征兆。"
  },
  {
    number: 13,
    nameEn: "Magic",
    name: "魔法",
    uprightKeywords: ["魔法活动", "仪式场所", "学识与技艺", "造福他人"],
    uprightMeaning: "所问之事涉及魔法活动，或需要运用已有的知识与技艺。受阻时，问行动则不宜施法，问成因则排除魔法影响。"
  },
  {
    number: 14,
    nameEn: "Silence",
    name: "缄默",
    legacyName: "静默",
    uprightKeywords: ["保持缄默", "不要行动", "不要追问", "三思而后言", "保密"],
    uprightMeaning: "眼下宜保密或暂不行动。追查隐情时，先凭已知事实作决定。落在受阻位，则可能需要说出来，或本来就没有隐情。"
  },
  {
    number: 15,
    nameEn: "Service",
    name: "服务",
    uprightKeywords: ["服务", "伟大工作", "团队合作", "无私", "承担责任"],
    uprightMeaning: "有人需要援手，或已有一群人合力助人。问魔法工作，通常宜与人协作，受阻则须独自完成。日常也可指一项服务告一段落。"
  },
  {
    number: 16,
    nameEn: "Healing",
    name: "治疗",
    legacyName: "疗愈",
    uprightKeywords: ["健康", "再生", "医药", "修复", "是"],
    uprightMeaning: "身体、土地或局面有望恢复生机。落在忍耐位，修复需要时间和力气。受阻则表示所选办法无助于修复。"
  },
  {
    number: 17,
    nameEn: "Defence",
    name: "防御",
    uprightKeywords: ["保护", "守护者", "免疫反应", "检视自身防御", "保持洁净"],
    uprightMeaning: "问危险时，落在代表自己的首位，表示已有保护。关系位兼有警告，仍须加强防备。受阻时则要检查防御的缺口。"
  },
  {
    number: 18,
    nameEn: "Stargazers (Fellowship)",
    name: "观星者（团契）",
    uprightKeywords: ["团契", "奥秘", "黄金之路", "占星术", "指引"],
    uprightMeaning: "同道或内在的精通者在分担重负，也可能有良师益友引你深入研习奥秘。受阻时，所问的团体或方法并不适合你。"
  },
  {
    number: 19,
    nameEn: "Utterance",
    name: "言语",
    legacyName: "言说",
    uprightKeywords: ["沟通", "神圣言语", "魔法书写或诵念", "祈祷"],
    uprightMeaning: "有些话需要说出口，也需要有人听见。魔法工作中，书写与诵念都能传递力量和知识。受阻时宜保持缄默，暂不行动。"
  },
  {
    number: 20,
    nameEn: "Creating",
    name: "创造",
    uprightKeywords: ["创造", "绘画", "写作", "神圣艺术", "创造性的服务"],
    uprightMeaning: "亲手创作能让过剩的力量找到去处。问魔法难题，创作可能带来转机。落在困难位置要留意作品本身的失衡，受阻则宜暂缓。"
  },
  {
    number: 21,
    nameEn: "Loadsharer",
    name: "共负者",
    legacyName: "负重分担者",
    uprightKeywords: ["分担重负", "扶持他人", "维系魔法工作", "辛勤付出"],
    uprightMeaning: "你可能在不知不觉中支撑着某个人、地方或一项魔法工作。过去位指负担正减轻。受阻时不宜接手，也可能并无共负发生。"
  },
  {
    number: 22,
    nameEn: "Dead End",
    name: "死路",
    uprightKeywords: ["前方无路", "受阻", "终结", "停止", "否"],
    uprightMeaning: "问能否走通，答案为否。若近未来有利、远未来才见死路，眼下仍可受益。落在过去，阻碍已消。落在忍耐位，宜等待。"
  },
  {
    number: 23,
    nameEn: "Four Creatures",
    name: "四圣兽",
    legacyName: "四活物",
    uprightKeywords: ["天使守护", "进化", "灵性启示", "认清自身的价值"],
    uprightMeaning: "一次短暂的启示，可能让人认出自身的神性，从此改变一生。灵视中受四圣兽护送，象征自然发生的提升，不可强求。"
  },
  {
    number: 24,
    nameEn: "Chariot",
    name: "战车",
    uprightKeywords: ["灵视之旅", "前进", "旅行", "天使之桥", "是"],
    uprightMeaning: "灵视之旅可能带来神圣的助力，推动内在成长。也可能需要亲身前往某地。日常可指车辆、旅行或搬迁，问是非时答是。"
  },
  {
    number: 25,
    nameEn: "Leadership",
    name: "领袖",
    legacyName: "领导",
    uprightKeywords: ["领导力", "正直", "责任", "保护", "挺身而出"],
    uprightMeaning: "有人挺身担责，也可能轮到你带头。无论带领群体还是照料土地，都要约束强者，保护弱者。受阻时不宜领头，或所问之人缺乏担当。"
  },
  {
    number: 26,
    nameEn: "Hidden Knowledge",
    name: "隐秘知识",
    uprightKeywords: ["秘密", "隐藏的潜能", "未知", "看不见的水", "灵魂的暗夜"],
    uprightMeaning: "有看不见的因素影响局势，吉凶未定。问修习，可能已接近须亲身领悟的奥秘。受阻时，这条路通不到那里。"
  },
  {
    number: 27,
    nameEn: "Inner Desert",
    name: "内在荒漠",
    uprightKeywords: ["深渊", "内在神殿", "界阈", "内在灵视", "神圣审判"],
    uprightMeaning: "面临重要界阈，须看清行动的后果，并愿意承担。问魔法方法，有利位置可用内在灵视，过去位或受阻位则表示眼下不宜采用。"
  },
  {
    number: 28,
    nameEn: "Test",
    name: "考验",
    legacyName: "试炼",
    uprightKeywords: ["受考验", "法律", "正直", "命运的十字路口", "考试"],
    uprightMeaning: "诚实、正直或本领将受到考验，牌位指出考验来自哪里。落在命运模式的位置，考验会持续一段时间。日常也可指考试或面试。"
  },
  {
    number: 29,
    nameEn: "Wisdom",
    name: "智慧",
    uprightKeywords: ["简朴", "明智的抉择", "长远的未来", "神圣的护佑", "知足"],
    uprightMeaning: "经历带来领悟，眼前的选择是明智的。问如何前行，可回到简朴的生活，留心身边的自然。问时间，多指年长以后或遥远的将来。"
  },
  {
    number: 30,
    nameEn: "Phanos",
    name: "Phanos",
    legacyName: "法诺斯（圣灯）",
    uprightKeywords: ["相信自己", "神圣之光", "中心", "灯", "是"],
    uprightMeaning: "困境中，照亮前路的是自己的内在之光，有些决定须独自作出。问魔法道路，眼下方向合适，落在过去或受阻位则已不再适合。"
  },
  {
    number: 31,
    nameEn: "Akh",
    name: "Akh",
    legacyName: "阿赫（光明灵）",
    uprightKeywords: ["进化", "光明", "自我认知", "更高的意识", "开悟的灵魂"],
    uprightMeaning: "人正在发挥自身最高的潜能。问魔法行动，所拟的工作平衡且有益于内在进化。若指内在联系方，可指已化为光明的人类灵魂。"
  },
  {
    number: 32,
    nameEn: "Foundation Stone",
    name: "基石",
    uprightKeywords: ["核心", "大地", "第一阶段完成", "稳定", "庇护"],
    uprightMeaning: "可指身体、脚下的大地，或一项事业正在打下的根基。落在过去，基础早已打好。受阻则根基不稳，事情难以持久。"
  },
  {
    number: 33,
    nameEn: "East Gate",
    name: "东门",
    uprightKeywords: ["开端", "扩展", "新的潜能", "可能", "是"],
    uprightMeaning: "新机会正在成形。落在忍耐位，起步虽难却有望成功。若问失落的知识，近过去位尚可找回，远过去位则很难恢复。"
  },
  {
    number: 34,
    nameEn: "South Gate",
    name: "南门",
    uprightKeywords: ["南方", "未来", "创造之火", "易变的能量", "是"],
    uprightMeaning: "潜能已充分发挥，势头强劲多变，能否长久取决于如何驾驭。落在近过去，塑造未来的关键事件已经发生。"
  },
  {
    number: 35,
    nameEn: "West Gate",
    name: "西门",
    uprightKeywords: ["很近的过去", "离开", "放缓", "大概不会", "不再可行"],
    uprightMeaning: "事情正走向终结，原来的路渐渐走不通了。若远未来也受阻，这条路便没有前景。魔法上还可指与新逝者的联系。"
  },
  {
    number: 36,
    nameEn: "North Gate",
    name: "北门",
    uprightKeywords: ["北方", "祖先", "地下世界的通道", "已逝", "否"],
    uprightMeaning: "所问之物早已远去，不会再回来，或已失去用途。问魔法途径，可指在地下世界入口做灵视工作，也可能涉及祖先。"
  },
  {
    number: 37,
    nameEn: "Profane Place",
    name: "亵渎之地",
    uprightKeywords: ["贪婪", "污染", "有毒", "压迫", "否"],
    uprightMeaning: "局面背后可能藏着贪欲与压迫，场所也可能存在污染。问人时还可指病痛或衰老带来的损耗，不能据此评判品行。"
  },
  {
    number: 38,
    nameEn: "Hearth",
    name: "炉灶",
    uprightKeywords: ["家", "家庭", "安全", "滋养", "休息"],
    uprightMeaning: "家人和共同体能提供庇护，眼下可能需要在家休养。落在困难位置，家中或有纷扰。忍耐位则指家庭重担可逐渐化解。"
  },
  {
    number: 39,
    nameEn: "Obscure Path",
    name: "飘渺之路",
    legacyName: "幽暗之路",
    uprightKeywords: ["隐藏的因素", "相信直觉", "等待", "保持隐藏", "否"],
    uprightMeaning: "关键因素尚未显露，过早行动容易误判。暂缓重大决定，留心直觉。问魔法时宜隐去行迹，暂停占卜，以免引起注意。"
  },
  {
    number: 40,
    nameEn: "Inner Library",
    name: "内在书库",
    legacyName: "内在图书馆",
    uprightKeywords: ["深层学习", "获取知识", "与奥秘相连", "向自然学习"],
    uprightMeaning: "有些知识须靠实践领会。内在领域可指内在书库或联系方，家宅位多指亲友传授。受阻时，沿所选途径难有所得。"
  },
  {
    number: 41,
    nameEn: "Sanctuary",
    name: "避难所",
    legacyName: "圣所",
    uprightKeywords: ["退避", "隐身", "寻求庇护", "恢复精力", "尚未"],
    uprightMeaning: "退到安全处休整，遇到冲突宜暂时隐身。问时机，多指时候未到。问某人或某地是否安全，落在显要位置则答是。"
  },
  {
    number: 42,
    nameEn: "Nature",
    name: "自然",
    uprightKeywords: ["土地之力", "自然之力", "与自然相通", "元素之力"],
    uprightMeaning: "人与环境相互影响，土地灵可能需要帮助。问魔法途径，可与当地自然力量合作。落在不利位置时要留意自然环境中的危险。"
  },
  {
    number: 43,
    nameEn: "Underworld",
    name: "地下世界",
    legacyName: "冥界",
    uprightKeywords: ["潜在的危险", "失衡", "亡者的领域", "直面自我", "接受考验"],
    uprightMeaning: "局势可能暗藏欺瞒或腐败，及时改变做法仍可避险。问魔法时，若内在世界或关系位置有利，可在灵视中与地下世界的力量合作。"
  },
  {
    number: 44,
    nameEn: "Sacred Place",
    name: "圣地",
    uprightKeywords: ["神圣之地", "洁净", "平衡", "安全", "自然力量点"],
    uprightMeaning: "地点洁净平衡，适合魔法工作。若问有无寄生或闹鬼，通常答否。落在负面或受阻位置，则表示该地失衡。"
  },
  {
    number: 45,
    nameEn: "Wind Spirits",
    name: "风之灵",
    uprightKeywords: ["风暴", "与自然沟通", "言语", "元素意识", "倾听"],
    uprightMeaning: "有人想与你联系，或有话需要说清、听明白。问魔法时，可能是风或其他自然力量在寻求回应。问建筑则多指当地的元素灵。"
  },
  {
    number: 46,
    nameEn: "Firestorm",
    name: "烈焰风暴",
    legacyName: "火风暴",
    uprightKeywords: ["火元素", "愤怒", "失控的火", "燃烧", "战争"],
    uprightMeaning: "火的力量过盛，可表现为暴怒、冲突或火灾隐患。问建筑是否宜居或适合作圣殿，落在活跃位时答否。问用何种元素，则指火。"
  },
  {
    number: 47,
    nameEn: "Water of Life",
    name: "生命之水",
    uprightKeywords: ["灵魂的滋养", "神圣之爱", "疗愈", "重生", "水之能量"],
    uprightMeaning: "长久的痛苦开始缓解，灵魂重新感受到爱，也可象征久病后的恢复。问魔法工作，可借祝圣过的水或水的力量促成更新。"
  },
  {
    number: 48,
    nameEn: "Balance",
    name: "平衡",
    uprightKeywords: ["真实", "平衡", "努力", "解决", "正确的道路"],
    uprightMeaning: "长期失衡正走向结束，眼前的拉扯也可能促成稳定。问方向时答是，仍须查明真相、公平行事，才能兼顾各方。"
  },
  {
    number: 49,
    nameEn: "Ancient One",
    name: "古老存在",
    legacyName: "古者",
    uprightKeywords: ["祖先", "土地女神", "坟冢", "年长女性", "女性血脉"],
    uprightMeaning: "可指古老的祖先、土地女神或强势的年长女性。问土地可指古墓或丰收。若寻找地下世界的入口，须先获女神接纳。"
  },
  {
    number: 50,
    nameEn: "Companions",
    name: "同伴",
    uprightKeywords: ["生灵伙伴", "照料生灵", "占兆", "动物或鸟"],
    uprightMeaning: "一只动物可能是魔法工作的关键，或将成为生活中的伙伴。观察鸟兽虫群的习性能辨认先兆，落在内在世界可指生灵相伴或守护。"
  },
  {
    number: 51,
    nameEn: "Secret Commonwealth",
    name: "隐秘共同体",
    uprightKeywords: ["土地灵", "仙灵", "难以预测", "不要承诺", "诚信"],
    uprightMeaning: "土地灵可能出于好奇靠近，带来帮助或威胁。问人或选择时，局势难料。弄清约定前不要许诺，既已答应就须守信。"
  },
  {
    number: 52,
    nameEn: "Threshold Guardians",
    name: "界阈守护者",
    legacyName: "门槛守卫",
    uprightKeywords: ["屏障", "停下", "重新思考", "守卫", "否"],
    uprightMeaning: "按原计划走不通，强闯有险。近期受阻而远景良好，可等候时机，否则宜改道。问安全时，有利位置反而表示受到保护。"
  },
  {
    number: 53,
    nameEn: "Light Bearer",
    name: "承光者",
    legacyName: "持光者",
    uprightKeywords: ["新的黎明", "黑暗中的光", "仁慈", "巨大潜能"],
    uprightMeaning: "看似平常的开端蕴藏着深远的转机。魔法工作的善果可能远超预期。即使当下无人领情，一次仁慈之举也能改变困境。"
  },
  {
    number: 54,
    nameEn: "Divine Servants",
    name: "神圣之仆",
    legacyName: "神圣仆役",
    uprightKeywords: ["天使存有", "圣地", "重要的命运", "魔法层面的进化"],
    uprightMeaning: "天使存有正参与命运的展开。问魔法途径，可循天使运作的结构与之合作。问地点或物品，则可能曾受祝圣。"
  },
  {
    number: 55,
    nameEn: "Oracle",
    name: "神谕",
    uprightKeywords: ["讯息", "内在沟通", "进一步占卜", "写作或发言"],
    uprightMeaning: "犹豫是否开口时，答案是该说，牌位指出听者。问魔法方案，可能还需进一步占卜。落在梦境位，留意梦中讯息。"
  },
  {
    number: 56,
    nameEn: "College",
    name: "学社",
    legacyName: "学院",
    uprightKeywords: ["学习", "灵视接触", "建议", "学习之梦", "集体知识"],
    uprightMeaning: "内在联系方可能通过灵视或梦境引导学习。若已在灵视中与某位存有共事，仍须独立判断。日常可指进修或传授专长。"
  },
  {
    number: 57,
    nameEn: "Ghost",
    name: "鬼魂",
    legacyName: "幽灵",
    uprightKeywords: ["鬼魂", "临在", "虚弱", "能量枯竭", "残存"],
    uprightMeaning: "某种力量已衰退，却仍留有痕迹。问场所，须区分亡灵的活动与旧住户留下的回响。也可指魔法残余或名存实亡的关系。"
  },
  {
    number: 58,
    nameEn: "Parasite",
    name: "寄生生物",
    legacyName: "寄生体",
    uprightKeywords: ["寄生生物", "疾病", "吸血鬼", "寄生侵扰", "腐朽"],
    uprightMeaning: "通常象征寄生侵扰，受阻位则表示没有。问魔法工作时，若落在内在领域，其他各牌连同结果都好，表示寄生生物靠近却未能进入。"
  },
  {
    number: 59,
    nameEn: "Choppers",
    name: "啮噬者",
    legacyName: "砍伐者",
    uprightKeywords: ["腐烂", "崩解", "切断联系", "清理", "清除枯木"],
    uprightMeaning: "囤积的旧物、未拆解的魔法工作或只进不出的能量，可能已造成严重失衡。需要清理积压，或切断有害的联系。"
  },
  {
    number: 60,
    nameEn: "Partnership",
    name: "伙伴关系",
    uprightKeywords: ["能量连接", "契约", "结合", "友谊", "互动"],
    uprightMeaning: "双方已有联系，或需要平等地建立联系。可涉及感情、合作、契约或能量往来。问内在接触，困难位置要辨别对方的真实身份。"
  },
  {
    number: 61,
    nameEn: "Separation",
    name: "分离",
    uprightKeywords: ["失去", "分离", "放手", "新开端", "否"],
    uprightMeaning: "一段联系走到尽头，为新的生活腾出空间。可能要离开某地或结束魔法工作。问防护成效，结果位可指已经脱离危险。"
  },
  {
    number: 62,
    nameEn: "Limiter",
    name: "限制",
    legacyName: "限制者",
    uprightKeywords: ["暂停", "限制", "保护", "等待", "不"],
    uprightMeaning: "事情受限，进度放缓，所求的许可可能遭拒或延期。问安全时，结果位可指防护有效。受阻位则需要主动设限。"
  },
  {
    number: 63,
    nameEn: "Endurance",
    name: "忍耐",
    legacyName: "耐力",
    uprightKeywords: ["必要的艰难", "挑战", "坚持", "转化", "自律"],
    uprightMeaning: "眼前的难关需要靠自律和坚持渡过。魔法工作可能格外耗费精力。受阻时硬撑无益，忍耐也从不要求人承受虐待。"
  },
  {
    number: 64,
    nameEn: "Voice of Truth",
    name: "真实之声",
    legacyName: "真理之声",
    uprightKeywords: ["是", "正确", "真实", "自我觉察", "平衡"],
    uprightMeaning: "有利位或近未来位肯定眼下的选择，远未来位指经历终将引向正途。受阻时要辨别人或方法是否可信。"
  },
  {
    number: 65,
    nameEn: "Gift",
    name: "礼物",
    uprightKeywords: ["礼物", "资源", "给予", "接受", "支持"],
    uprightMeaning: "所需的资源可能以钱物、住处或关爱的形式到来，无须回报。问该怎么做，则要拿出资源帮助他人。问内在接触可指献礼。"
  },
  {
    number: 66,
    nameEn: "Lightning Strike",
    name: "雷击",
    legacyName: "闪电打击",
    uprightKeywords: ["突发事件", "必要的破坏", "风暴", "钉镇", "电力问题"],
    uprightMeaning: "突发变故有好有坏，也可能扫除更大的威胁。魔法工作中，力量可能远超预期。问建筑时要留意电力隐患。"
  },
  {
    number: 67,
    nameEn: "Splendour",
    name: "辉煌",
    legacyName: "荣光",
    uprightKeywords: ["是", "成功", "成就", "喜悦", "和谐"],
    uprightMeaning: "事情有望成功，哪怕成就鲜有人知。问魔法工作的结果，还要看各种力量怎样和谐配合。寻物时可指明大致方向。"
  },
  {
    number: 68,
    nameEn: "True Justice",
    name: "真实正义",
    legacyName: "真正义",
    uprightKeywords: ["正义", "平衡", "律法", "收获", "因果"],
    uprightMeaning: "一个周期走到尽头，失衡之处有望恢复和谐。日常可指合约、裁决或和解。受阻时，正义受到压制，须另作选择。"
  },
  {
    number: 69,
    nameEn: "Unraveller",
    name: "分解者",
    legacyName: "解开者",
    uprightKeywords: ["分崩离析", "渐次消散", "松动", "缓慢瓦解"],
    uprightMeaning: "问困局的结局，近未来位指局势渐渐松动，远未来有利才可望彻底化解。若问如何应对，也可能是现有做法正逐渐拖垮自己。"
  },
  {
    number: 70,
    nameEn: "Defeat",
    name: "失败",
    legacyName: "挫败",
    uprightKeywords: ["失败", "时机不对", "考验", "认清极限", "不是现在"],
    uprightMeaning: "所选的路眼下难以成功。若最终结果有利，途中的挫折可能是必要的考验。认清自己的极限，低潮过后仍有转机。"
  },
  {
    number: 71,
    nameEn: "Voice of Untruth",
    name: "虚假之声",
    legacyName: "虚妄之声",
    uprightKeywords: ["谎言", "虚假信息", "刻意误导", "欺骗", "成瘾"],
    uprightMeaning: "有人蓄意误导，也可能是自欺。受阻时可指并无欺骗，过去位可指谎言已止或局面仍建立在谎言之上。专问某个选项时，宜另选。"
  },
  {
    number: 72,
    nameEn: "Binder",
    name: "收束者",
    legacyName: "束缚者",
    uprightKeywords: ["限制", "受约束", "被困", "脱离流通", "不能"],
    uprightMeaning: "前路收窄，行动、思考或情感可能受困。问该怎么做，宜退出消耗自己的处境，克制过度放纵。魔法工作中须平衡收束与扩张。"
  },
  {
    number: 73,
    nameEn: "Danger",
    name: "危险",
    uprightKeywords: ["危险", "警告", "改变计划", "不要冒险", "保持明智"],
    uprightMeaning: "除受阻位外，当前选择可能使人陷入险境。近远未来都平稳，风险或许短暂。换了方案仍反复出现，要找出周围环境的共同风险。"
  },
  {
    number: 74,
    nameEn: "Fall",
    name: "堕落",
    legacyName: "坠落",
    uprightKeywords: ["排斥", "失去地位", "严重误判", "回到起点"],
    uprightMeaning: "严重误判或懈怠可能断送已有成果。问魔法时，内在世界位或未来位多是预警，首位、关系位或忍耐位则多指跌落已经开始。"
  },
  {
    number: 75,
    nameEn: "Serpent of Chaos",
    name: "混沌之蛇",
    uprightKeywords: ["危险", "混沌", "退化", "被魅惑", "洗脑"],
    uprightMeaning: "诱惑可能经由身边人传来，也可能源于自己沉溺的幻想。留意许诺金钱或权力的人，警惕以美好面貌出现的破坏性力量。"
  },
  {
    number: 76,
    nameEn: "Destruction",
    name: "毁灭",
    uprightKeywords: ["失去", "毁灭", "危险的失衡", "重大改变", "灾难"],
    uprightMeaning: "问一天可能只是小挫折，问长期则须留意重大损失。反复落在中央可指持续的损害。问能否施行魔法，结果位答否，有反噬之虞。"
  },
  {
    number: 77,
    nameEn: "Magical Death",
    name: "魔法死亡",
    legacyName: "魔法之死",
    uprightKeywords: ["停止", "危险", "暴露秘密", "惩罚", "保持缄默"],
    uprightMeaning: "越界的言行可能断送自己的前路。先停下来，检查是否会损害他人的未来，或在强求灵性进展。日常可指滥用权力招致惩处。"
  },
  {
    number: 78,
    nameEn: "Empty Vessel",
    name: "空洞容器",
    legacyName: "空容器",
    uprightKeywords: ["不", "零", "空洞", "空壳", "功能丧失"],
    uprightMeaning: "看似有内容，细究却一无所有，也可指无知妄言。问有无时答否。问魔法能力，可能徒有形式。所拟的工作恐怕无效，甚至有害。"
  }
];

// Official chapter groupings from Josephine McCarthy's Mystagogus guidebook.
const mystagogusChapterGroups = [
  { last: 4, id: "core-fate", roman: "I", name: "第一章 · 核心命运力量", nameEn: "I · The Core Fate Powers" },
  { last: 17, id: "magical-path-1", roman: "II", name: "第二章 · 魔法之路", nameEn: "II · The Magical Path" },
  { last: 31, id: "magical-path-2", roman: "III", name: "第三章 · 魔法之路 Ⅱ", nameEn: "III · The Magical Path II" },
  { last: 48, id: "structures", roman: "IV", name: "第四章 · 结构", nameEn: "IV · Structures" },
  { last: 59, id: "beings", roman: "V", name: "第五章 · 存有", nameEn: "V · Beings" },
  { last: 68, id: "dynamics-1", roman: "VI", name: "第六章 · 力量与动态", nameEn: "VI · Dynamics and Powers" },
  { last: 78, id: "dynamics-2", roman: "VII", name: "第七章 · 力量与动态 Ⅱ", nameEn: "VII · Dynamics and Powers II" }
];

mystagogusDeck.forEach(function (card) {
  card.chapter = mystagogusChapterGroups.find(function (group) {
    return card.number <= group.last;
  });
  card.id = "m-" + (card.number < 10 ? "0" + card.number : String(card.number));
  card.deck = "mystagogus";
  card.arcana = "mystagogus";
  card.image = getMystagogusImagePath(card.number);
  card.source = mystagogusSource;
  // M is upright-only. Keep the shared card shape without inventing reversed readings.
  card.reversedKeywords = card.uprightKeywords;
  card.reversedMeaning = card.uprightMeaning;
});

const mystagogusDeckFull = mystagogusDeck.slice();

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mystagogusDeck: mystagogusDeck,
    mystagogusDeckFull: mystagogusDeckFull,
    mystagogusChapterGroups: mystagogusChapterGroups,
    mystagogusSource: mystagogusSource,
    getMystagogusImagePath: getMystagogusImagePath
  };
}
