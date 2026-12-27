# 星体角线地图

加载 `css/astro-map.css`、`js/astro-land.js` 和 `js/astro-map.js`。地图不请求外部服务，也不储存选点。

```js
const dispose = AstroMap.mount(container, chart, {
  en: false,
  onLocation(lat, lon) { /* 主页面沿用 chart.ms，按新地点排迁移盘 */ }
});
```

输入的 `chart.gmst` 在本接口中指格林尼治**视**恒星时，单位为度。`chart.bodies` 中每项提供 `id`、视赤经 `ra`、视赤纬 `dec`，均为同一时刻的地心赤道坐标，单位为度。`chart.source.lat` 和 `chart.source.lon` 为原始地点的纬度和经度，北纬和东经为正。回调只在用户按下迁移按钮时触发，传入未按界面显示精度舍入的数值。未提供回调时隐藏该按钮。返回的清理函数移除本实例。

默认显示太阳、月亮、金星及四条角线。星体和线型各至少保留一项。点选地图或用方向键调整地点，每步 1°，按住 Shift 每步 5°。放大时以选点为中心，到达图边后保持地图边缘可见。选中表中经度可跳转到该纬度的对应角线。回到原点同时重置缩放。

## 几何与边界

依据 [美国海军天文台的高度角公式](https://aa.usno.navy.mil/faq/alt_az)，当地时角 H = GAST + λ − α，λ 是地理经度，α 是视赤经。MC 取 H = 0°，IC 取 H = 180°。令高度角为零，得 cos H = −tan φ tan δ，其中 φ 为地理纬度，δ 为视赤纬。ASC 取负时角，DSC 取正时角。结果经度统一到 [−180°, 180°)。

当 |φ| + |δ| > 90° 时无升落交点。相等时曲线在极限纬度相切，南北地理极点本身不列升落经度。赤纬为零时升落线沿经线绘制。曲线以正弦分布取样，在相切端加密，跨反经线时分段。经度表按所选纬度重新计算，不从图上插值。

采用几何地平线和天体中心，未修正大气折射、地平视差、地形或天体视半径。月球的地心角线与实际目视升落位置会有差异。交点等虚点使用同一几何定义。经纬等距圆柱投影在高纬度有明显形变，图上距离不代表地面距离。

## 底图与许可

Made with Natural Earth. [Natural Earth 1:110m Land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) 的矢量数据属于[公有领域](https://www.naturalearthdata.com/about/terms-of-use/)。感谢 Tom Patterson、Nathaniel Vaughn Kelso 和其他贡献者。

[源压缩包](https://naturalearth.s3.amazonaws.com/110m_physical/ne_110m_land.zip) 中的 `ne_110m_land.VERSION.txt` 标记为 4.1.0。压缩包 SHA-256 为 `1926c621afd6ac67c3f36639bb1236134a48d82226dc675d3e3df53d02d2a3de`。离线文件 `js/astro-land.js` 使用 Shapefile 的 128 个多边形环，将每个经纬度点投影为 (180 + λ, 90 − φ)，保留两位小数，去掉重复闭合点后用 SVG 的 M 和 Z 命令组成路径，以 evenodd 填充。底图仅含陆地轮廓，不绘制行政边界。

运行 `node --test tests/astro-map.test.js` 可检查升落方向、高度角、极限纬度、反经线分段和底图范围。
