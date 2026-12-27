# 星盘离线地名与当地时间

地名与坐标来自 [GeoNames](https://www.geonames.org/)，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[原始文件说明](https://download.geonames.org/export/dump/readme.txt) 和 [使用条款](https://www.geonames.org/export/) 允许署名后再利用。本项目进行了筛选、合并、坐标取舍与四舍五入，补充了中文名和检索别名，调整了内地的默认时区。转发数据时请保留来源、许可链接和改动说明。

2026-12-27 的快照共有 15,173 条记录，涵盖 244 个国家和地区，其中中国内地 3,229 条。8,646 条带中文名，其他地点用拉丁字母显示。程序按城市、行政区、常用别名匹配，所有查询和时间换算都在设备上完成。

- 内地采用 GeoNames 二、三级行政区。能按省份和名称匹配到城区时优先用城区坐标，区县优先用所在地的驻地坐标，缺失时采用行政区参考点。少量旧行政区仍沿用历史名称。地图点可能远离医院或实际出生地，精确排盘请核对经纬度。
- 其他地区在 cities15000 中选取人口至少 5 万的地点、首都、一级行政区首府，并保留港澳台的记录。各地人口统计年份不同，同一地区同名记录仅保留排序在前的一条。选地点时应同时核对国家或地区和州省。
- 内地统一默认北京时间 Asia/Shanghai，包含设备时区库所载的中国夏令时。如果原始记录明确使用新疆地方时间，可改用 Asia/Urumqi。港澳台使用各自的 IANA 时区。
- 当地日期使用前推公历，输入支持 1000 至 2500 年。历史记录的时间制度可能早于标准时区，未来规则也可能改变。设备自带的 Intl 和时区数据库版本会影响结果。已知当时准确时差时可直接指定固定偏移量，例如 +05:30。

## 接口

浏览器先加载 js/astro-atlas.js，再加载 js/astro-places.js。CommonJS 可直接 require 后者。

- AstroPlaces.search(query, limit = 12) 返回包含 name、nameEn、country、lat、lon、zone 的数组，纬度北正，经度东正。先匹配完整名称或别名，再匹配前缀、子串和行政区组合。重音、空格、连字符和大小写不影响常用拉丁拼写。
- AstroPlaces.resolve({ date, time, zone, fold = 0 }) 接受 YYYY-MM-DD 和 HH:mm 或 HH:mm:ss。返回 UTC 毫秒 ms、东正西负的分钟偏移 offset，以及当地时间是否重复的 ambiguous。回拨时 fold 为 0 选较早的瞬间，1 选较晚的瞬间。跳时缺口抛出 code 为 gap 的错误，非法日期或时间为 invalid，不支持的时区为 zone。
- AstroPlaces.local(ms, zone) 返回 date、time 和 offset。time 包含秒。历史时差可能包含零头秒，因此 offset 有时是小数。

## 重建数据

在独立临时目录准备以下文件。GeoNames 每日刷新，复现同一版本需使用校验值一致的快照。新快照需重新检查旧地名修订和覆盖率。

| 保存名 | 下载地址 | SHA-256 |
| --- | --- | --- |
| world.zip | [cities15000.zip](https://download.geonames.org/export/dump/cities15000.zip) | 5F51364A6F016C6A957C30716A0BD2A358BD949E8F089B636E9E47FE7F1EDCEE |
| cn.zip | [CN.zip](https://download.geonames.org/export/dump/CN.zip) | ED0312E3733F166D720236CE7D7E5AA4278FE973F87B66B2F2FA78B7F55DBD1E |
| regions.tsv | [admin1CodesASCII.txt](https://download.geonames.org/export/dump/admin1CodesASCII.txt) | F8F097F17C62CE2D751A235BE3CAE5CA5D099C5794D8EAB3AFB0385F08F05813 |

将下面的 Python 代码保存为 build.py，使用 UTF-8 模式运行。构建环境为 Python 3.14.7、opencc-python-reimplemented 0.1.7、pypinyin 0.56.0 和 Node.js 24.22.1（ICU 78.3，用于生成地区显示名）。这些工具只在构建时使用。生成的 astro-atlas.js 使用 UTF-8 和 LF，SHA-256 为 7C76A816566D53BBF4779E704C4B1839773B16409B1976AB49F7B5780FD3CBFE。核对文件后放入 js 目录，执行 node --test tests/astro-places.test.js。

<details>
<summary>展开数据生成脚本</summary>

```python
import json, re, zipfile, collections, subprocess
from pathlib import Path
from opencc import OpenCC
from pypinyin import lazy_pinyin

def dump(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))

def read(filename, member):
    with zipfile.ZipFile(filename) as z, z.open(member) as lines:
        for line in lines:
            yield line.decode().rstrip('\n').split('\t')

def chinese(r):
    return [a for a in r[3].split(',') if re.fullmatch('[一-鿿]+', a)]

simplify = OpenCC('t2s').convert
regions = {r[0]:r[1] for r in [s.split('\t') for s in Path('regions.tsv').read_text().splitlines()]}
province = dict(zip('01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 18 19 20 21 22 23 24 25 26 28 29 30 31 32 33'.split(),
    '安徽 浙江 江西 江苏 吉林 青海 福建 黑龙江 河南 河北 湖南 湖北 新疆 西藏 甘肃 广西 贵州 辽宁 内蒙古 宁夏 北京 上海 山西 山东 陕西 天津 云南 广东 海南 四川 重庆'.split()))
cn = [r for r in read('cn.zip','CN.txt') if r[7] in ('ADM2','ADM3','PPLA','PPLA2','PPLC','PPLA3')]
seats = {}
for r in sorted([r for r in read('world.zip','cities15000.txt') if r[8]=='CN'],key=lambda r:int(r[14])):
    for name in chinese(r):
        if r[7] in ('PPLA','PPLA2','PPLC') or int(r[14])>=50000:
            seats[r[10],name.removesuffix('市')] = r
towns = {tuple(r[10:13]):r for r in cn if r[7] == 'PPLA3'}
manual = dict(zip('Sogxian|Hoxud Xian|Hejing Xian|Yufeng District|Chengzhong District|Liubei District|Shayibake|Alxa Left Banner|Ejina Banner|Alxa Right Banner|Kangxian|Dongchuan District|Xinshao County|Anzhou|Jingdong Yi Autonomous County|Xiling District|Zhongmu County|Pengze County|Zhangjiagang|Fularji District'.split('|'),
    '索县 和硕县 和静县 鱼峰区 城中区 柳北区 沙依巴克区 阿拉善左旗 额济纳旗 阿拉善右旗 康县 东川区 新邵县 安州区 景东彝族自治县 西陵区 中牟县 彭泽县 张家港市 富拉尔基区'.split()))
rows = []
parents = {}
def add(r, zh, en, region, rank, aliases=()):
    keys = '|'.join(dict.fromkeys(a for a in aliases if a and a not in (zh,en)))
    rows.append((rank,zh,en,r[8],'Asia/Shanghai' if r[8]=='CN' else r[17],region,
                 round(float(r[4]),4),round(float(r[5]),4),keys))

for level in ('ADM2','ADM3'):
    for r in cn:
        if r[7] != level: continue
        names = list(dict.fromkeys(map(simplify,chinese(r)))) or [manual.get(r[1],'')]
        if not names[0]: continue
        prov = province[r[10]]
        key = tuple(r[10:12])
        city = level == 'ADM2'
        if city:
            zh = next((n for n in reversed(names) if n.endswith('市')), names[0])
            zh = {'思茅市':'普洱市','锡林':'锡林郭勒','迪庆藏族自治州':'迪庆'}.get(zh,zh)
            if len(zh)>2: zh = zh.removesuffix('市')
            if zh=='襄樊': zh='襄阳'
            parents[key] = zh
            site = seats.get((r[10],zh),r) if zh+'市' in names or prov==zh or zh=='襄阳' else r
            region = prov if prov != zh else ''
        else:
            zh = next((n for n in names if n.endswith(('区','县','旗','市'))),names[0])
            zh = {'延庆县':'延庆区','密云县':'密云区'}.get(zh,zh)
            parent = parents.get(key,'')
            if parent==zh.removesuffix('市') and zh.endswith('市'): continue
            region = prov + ('·'+parent if parent and prov != parent else '')
            site = towns.get(tuple(r[10:13]),r) if r[12] else r
        en = ''.join(lazy_pinyin(zh)).capitalize()
        alt = re.split(' (?:Shi|Qu|Xian|County|District|City|Prefecture|Diqu|Xinqu|Region)$',r[2])[0]
        if len(zh)>2 and zh[-1] in '区县市': en = ''.join(lazy_pinyin(zh[:-1])).capitalize()
        aliases = [alt,site[2] if city else '',*chinese(r)]
        if city and site!=r:
            en,aliases[1] = site[1],en
        elif re.fullmatch("[A-Za-z’']+",alt) and alt!=en:
            en,aliases[0] = alt,en
        if zh=='乌鲁木齐': en='Urumqi'
        if zh=='朝阳区': en='Chaoyang'
        if zh.endswith('自治县') and ' ' in alt: en=alt.split()[0]
        if zh=='重庆': aliases.append('重慶')
        add(site,zh,en,region,10**9+int(site[14]) if city else 0,aliases)

world = [r for r in read('world.zip','cities15000.txt') if r[8]!='CN' and
         (int(r[14])>=50000 or r[7] in ('PPLC','PPLA') or r[8] in ('TW','HK','MO'))]
override = {'Kinshasa':'金沙萨','Istanbul':'伊斯坦布尔','Johannesburg':'约翰内斯堡','Jakarta':'雅加达',
    'Ahmedabad':'艾哈迈达巴德','Abidjan':'阿比让','Dar es Salaam':'达累斯萨拉姆','Saitama':'埼玉',
    'Giza':'吉萨','Monaco':'摩纳哥','Nay Pyi Taw':'内比都','Queens':'皇后区','The Bronx':'布朗克斯',
    'Vatican City':'梵蒂冈','Nizhniy Novgorod':'下诺夫哥罗德','Fes':'非斯','Saipan':'塞班岛',
    'Juba':'朱巴','Tarawa':'塔拉瓦','Majuro':'马朱罗','Funafuti':'富纳富提','Saint Helier':'圣赫利尔',
    'New York City':'纽约','San Francisco':'旧金山','Washington':'华盛顿','Seattle':'西雅图',
    'Vancouver':'温哥华','Montreal':'蒙特利尔','Auckland':'奥克兰','Wellington':'惠灵顿','Paris':'巴黎',
    'Amsterdam':'阿姆斯特丹','Zurich':'苏黎世','Munich':'慕尼黑','Frankfurt am Main':'法兰克福',
    'Kyoto':'京都','Osaka':'大阪','Macau':'澳门','Macao':'澳门','Taipei':'台北','Los Angeles':'洛杉矶'}
override.update({'Saint-Denis':'圣但尼','Gitega':'基特加','Mamoudzou':'马穆楚','Mariehamn':'玛丽港',
    "Saint George's":'圣乔治','Saint-Pierre':'圣皮埃尔','West Island':'西岛','Ngerulmud':'恩吉鲁穆德',
    'Faisalabad':'费萨拉巴德','Kanpur':'坎普尔','Gazipur':'加济布尔','Makassar':'望加锡',
    'Santa Cruz de la Sierra':'圣克鲁斯','Krasnoyarsk':'克拉斯诺亚尔斯克','Voronezh':'沃罗涅日',
    'Goyang-si':'高阳市','Guarulhos':'瓜鲁柳斯','Howrah':'豪拉','Sadr City':'萨德尔城'})
extras = {'New York City':['NYC','New York'],'Los Angeles':['LA'],'San Francisco':['三藩市','旧金山','SF'],
          'Washington':['Washington DC'],'Macau':['Macao'],'Macao':['Macau'],'Bengaluru':['Bangalore'],'Taipei':['臺北'],'Taichung':['臺中'],'Tainan':['臺南']}
for r in world:
    names = chinese(r)
    zh = simplify(names[0]) if names else ''
    if r[2] not in extras or r[8] in ('US','MO','IN','TW'):
        zh = override.get(r[2],zh)
    region = regions.get(r[8]+'.'+r[10],'')
    add(r,zh,r[2],region,int(r[14])+(10**8 if r[7]=='PPLC' else 0),
        [*names,*map(simplify,names),*(extras.get(r[2],[]) if r[8] in ('US','MO','IN','TW') else [])])
countries = sorted(set(r[3] for r in rows))
labels = json.loads(subprocess.check_output(['node','-e',
    'const f=new Intl.DisplayNames("zh-CN",{type:"region"}); console.log(JSON.stringify('+dump(countries)+'.map(c=>f.of(c))))']))
labels = dict(zip(countries,labels))
labels.update(HK='中国香港',TW='中国台湾',MO='中国澳门')
counts = collections.Counter((r[3],r[1] or r[2]) for r in rows)
groups = []
places = []
seen = set()
for rank,zh,en,cc,zone,region,lat,lon,aliases in sorted(rows, reverse=True):
    if not zone: continue
    if cc!='CN' and counts[cc,zh or en]<2: region=''
    group = [labels[cc],zone,region]
    if group not in groups: groups.append(group)
    key = (zh or en,cc,region)
    if key in seen: continue
    seen.add(key)
    places.append([zh,en,groups.index(group),lat,lon]+([aliases] if aliases else []))
print(len(places),len(groups),len(countries),sum(bool(r[0]) for r in places),sum(groups[r[2]][0]=='中国' for r in places))
text = """// Adapted from GeoNames https://www.geonames.org/ (CC BY 4.0 https://creativecommons.org/licenses/by/4.0/).
// Filtered, localized and rounded. Sources and build notes in docs/astro-atlas.md.
(function (root) {
  "use strict";
  const groups = """+dump(groups)+""";
  const places = [
"""+',\n'.join(map(dump,places))+"""
  ];
  root.AstroAtlas = { groups, places };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AstroAtlas;
})(globalThis);
"""
Path('astro-atlas.js').write_text(text,encoding='utf8',newline='\n')
```

</details>
