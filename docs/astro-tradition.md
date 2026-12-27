# 传统占星计算说明

模块 `js/astro-tradition.js` 通过 `globalThis.AstroTradition` 和 CommonJS 导出。星座编号从白羊 0 到双鱼 11，宫位从 1 到 12。角度区间包含起点、不含终点。所有时间段以 Unix 毫秒表示，恰好落在交界时归下一段。这里只复现文献所述的传统算法，测试验证的是计算过程，不验证预测效力。

## 昼夜与尊贵

`sect(chart)` 取制盘模块根据太阳相对地平线位置给出的昼夜。日、木、土属昼，月、金、火属夜。水星按相对太阳的黄经判晨昏，位于太阳以西时属昼，以东时属夜，精确合相或对分时返回空值。此法不模拟地平遮挡或晨昏可见性。

`dignity(id, lon, sect)` 仅接受古典七曜。庙主按传统守护，旺按整座，陷与落分别取庙与旺的对宫。三分主按[多罗修斯第一卷](https://www.skyscript.co.uk/dorotheus1.pdf)区分昼夜。火、土、风、水的昼主依次是日、金、土、金，夜主依次是木、月、水、火。第三主仅以 `participating` 返回。界采用 [Jones 与 Steele 整理的埃及界表](https://archive.nyu.edu/jspui/bitstream/2451/49545/2/Jones%20and%20Steele%202011%20New%20discovery%20of%20a%20component%20of%20Gk%20astrology%20ISAW%20Papers%201.pdf#page=5)，例如白羊 6°00′ 已进入金星界。面从白羊第一面火星起，每 10° 依迦勒底次序推进。

庙、旺、当令三分、界、面依次加 5、4、3、2、1 分，陷减 5，落减 4。分数只汇总以上项目。游走指没有任何一项正尊贵，可能与陷落并存，不重复扣分，也不因互容而抹去。可对照 [Lilly 的游走判例与评注](https://www.skyscript.co.uk/dig4.html)。这是明确选定的一组表与权重，未复刻任何单一作者的全部强弱判断。

`receptions(chart)` 按落点的五类正尊贵查找接纳者。若甲落在乙的界，乙是 host，甲是 guest，by 包含 term。双向成立时仅记一行，reverse 列出反向依据。此处包括混合尊贵和单项弱尊贵，不要求入相，也不推断事件能否成就。

## 七个希腊点

按[保卢斯《占星入门》第 23 章](https://zodiac.stream/library/paulus/23-23-on-the-seven-lots-in-the-panaretos/)，昼盘用上升黄经加终点减起点，夜盘交换起终点。先求福点与精神点，再用同一昼夜盘所得的两点计算余下五点。结果归一到 0° 至不足 360°。宫位取当前宫制的宫头，由 `AstroHouses.houseOf` 计算，缺少宫头或该模块时返回空值。

| 键 | 昼盘起点 | 昼盘终点 |
| --- | --- | --- |
| fortune 福点 | 太阳 | 月亮 |
| spirit 精神点 | 月亮 | 太阳 |
| eros 爱欲点 | 精神点 | 金星 |
| necessity 必要点 | 水星 | 福点 |
| courage 勇气点 | 火星 | 福点 |
| victory 胜利点 | 精神点 | 木星 |
| nemesis 报应点 | 土星 | 福点 |

## 时主与分期

- `profection(chart, age)` 以实足年龄的小限推运。出生为第 1 宫，满一岁顺推一座，每十二年回到上升星座。年主取该座古典庙主，宫序始终按整宫计算。
- `firdaria(chart)` 返回首个 75 年周期。昼盘从太阳起，夜盘从月亮起，依迦勒底次序轮完七曜，再排北交三年、南交两年。采用两交点都在末尾的版本。各行星大限从本星起七等分，交点不分。以固定 365.25 日为年，因此与按日历生日或太阳回归换限的软件可能有日期差。参见 [Astrodienst 法达说明](https://www.astro.com/astrowiki/en/Firdaria)。
- `releasing(chart, lotKey, years)` 参考瓦伦斯《占星集》第四卷第 4 至 6 节，另见 [Chris Brennan 对小限与黄道释放的说明](https://www.astro.com/astrology/tma_article190314_e.htm)。默认从精神点起，福点与精神点同座时，仅将精神点的释放起座顺推一座，不更改点本身。其他点也可按相同周期作扩展计算。第一层从白羊到双鱼依次用 15、8、20、25、19、20、8、15、12、27、30、12 年，每年 360 日。第二层从父期星座起，沿用该表，以 30 日为月。走完 211 个月仍未到父期末时跳到父期对宫，标记 `loosing`，随后顺行。子期在父期末截断。默认返回起点在前 100 个此类年内的完整父期，仅计算两层。

本地运行 `node --test tests/astro-tradition.test.js` 可复核界、面、逆转公式、接纳方向、分期连续性及断链。
