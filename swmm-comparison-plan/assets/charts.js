// assets/charts.js — SWMM 多工况对比分析方案示例图表（示意数据）
(function() {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();    // 深蓝：V1/改造后/正向
  var accent2 = style.getPropertyValue('--accent2').trim();  // 橙：V0/现状/负向
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();

  var baseAxis = {
    axisLine: { lineStyle: { color: rule } },
    axisLabel: { color: muted },
    splitLine: { lineStyle: { color: rule } }
  };
  var tip = { trigger: 'axis', appendToBody: true };

  function mk(id, option) {
    var el = document.getElementById(id);
    if (!el) return null;
    var c = echarts.init(el, null, { renderer: 'svg' });
    option.animation = false;
    c.setOption(option);
    window.addEventListener('resize', function() { c.resize(); });
    return c;
  }

  // ---------- 图 6-1 版本×降雨 溢流总量热力图 ----------
  var versions = ['V0 现状', 'V1 改造A', 'V2 改造B'];
  var storms = ['2a', '5a', '10a', '20a', '50a', '实测暴雨'];
  var flood = [
    [320, 1260, 3800, 6850, 14320, 11800],
    [ 20,  180, 1100, 2940,  9510,  6900],
    [ 60,  420, 1750, 4100, 11050,  8300]
  ];
  var hmData = [];
  for (var i = 0; i < versions.length; i++)
    for (var j = 0; j < storms.length; j++)
      hmData.push([j, i, flood[i][j]]);
  mk('chart-heatmap', {
    tooltip: { appendToBody: true, formatter: function(p) {
      return versions[p.value[1]] + ' × ' + storms[p.value[0]] + '<br/>总溢流量: ' + p.value[2].toLocaleString() + ' m³';
    }},
    grid: { top: 30, left: 90, right: 90, bottom: 40 },
    xAxis: Object.assign({ type: 'category', name: '降雨工况', data: storms, splitArea: { show: false } }, baseAxis),
    yAxis: Object.assign({ type: 'category', name: '模型版本', data: versions, splitArea: { show: false } }, baseAxis),
    visualMap: {
      min: 0, max: 15000, calculable: true, orient: 'vertical', right: 5, top: 'center',
      inRange: { color: [bg2, accent + '66', accent2] },
      textStyle: { color: muted }
    },
    series: [{
      type: 'heatmap', data: hmData,
      label: { show: true, color: ink, formatter: function(p) { return (p.value[2]/1000).toFixed(1) + 'k'; } },
      itemStyle: { borderColor: '#fff', borderWidth: 2 }
    }]
  });

  // ---------- 图 6-2 节点积水深度过程线 ----------
  var hours = [];
  for (var t = 0; t <= 240; t += 10) hours.push((t/60).toFixed(1));
  function pulse(peak, center, width) {
    return hours.map(function(h) {
      var x = parseFloat(h);
      var d = peak * Math.exp(-Math.pow(x - center, 2) / (2 * width * width));
      return +d.toFixed(2);
    });
  }
  mk('chart-timeseries', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 60, right: 30, bottom: 45 },
    xAxis: Object.assign({ type: 'category', name: '时间(h)', data: hours, boundaryGap: false }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '积水深度(m)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'line', smooth: true, symbol: 'none', data: pulse(0.42, 1.4, 0.45),
        lineStyle: { color: accent2, width: 2.5 }, itemStyle: { color: accent2 },
        areaStyle: { color: accent2, opacity: 0.12 } },
      { name: 'V1 改造A', type: 'line', smooth: true, symbol: 'none', data: pulse(0.16, 1.55, 0.4),
        lineStyle: { color: accent, width: 2.5 }, itemStyle: { color: accent },
        areaStyle: { color: accent, opacity: 0.12 } },
      { name: '内涝阈值 0.15m', type: 'line', symbol: 'none',
        data: hours.map(function() { return 0.15; }),
        lineStyle: { color: muted, type: 'dashed', width: 1.5 }, itemStyle: { color: muted } }
    ]
  });

  // ---------- 图 6-3 降雨-响应散点 + 回归 ----------
  var ptsV0 = [[26,320],[38,820],[52,1260],[63,3800],[79,6850],[94,14320],[96,11800]];
  var ptsV1 = [[26,20],[38,60],[52,180],[63,1100],[79,2940],[94,9510],[96,6900]];
  function linreg(pts) {
    var n = pts.length, sx=0, sy=0, sxy=0, sxx=0;
    pts.forEach(function(p){ sx+=p[0]; sy+=p[1]; sxy+=p[0]*p[1]; sxx+=p[0]*p[0]; });
    var b = (n*sxy - sx*sy) / (n*sxx - sx*sx);
    var a = (sy - b*sx) / n;
    return [[20, +(a+b*20).toFixed(0)], [100, +(a+b*100).toFixed(0)]];
  }
  mk('chart-scatter', {
    tooltip: { appendToBody: true },
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 70, right: 30, bottom: 50 },
    xAxis: Object.assign({ type: 'value', name: '总雨量(mm)', min: 15, max: 105 }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '系统总溢流量(m³)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'scatter', data: ptsV0, symbolSize: 12, itemStyle: { color: accent2 } },
      { name: 'V0 线性趋势', type: 'line', data: linreg(ptsV0), symbol: 'none',
        lineStyle: { color: accent2, type: 'dashed' }, itemStyle: { color: accent2 } },
      { name: 'V1 改造A', type: 'scatter', data: ptsV1, symbolSize: 12, itemStyle: { color: accent } },
      { name: 'V1 线性趋势', type: 'line', data: linreg(ptsV1), symbol: 'none',
        lineStyle: { color: accent, type: 'dashed' }, itemStyle: { color: accent } }
    ]
  });

  // ---------- 图 6-4 瓶颈管段超载历时 V0 vs V1 ----------
  var conduits = ['C1023','C0871','C0455','C0330','C0512','C0667'];
  mk('chart-pairs', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 70, right: 30, bottom: 45 },
    xAxis: Object.assign({ type: 'category', data: conduits, name: '管段' }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '超载历时(h)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'bar', data: [2.4,1.9,1.2,0.7,0.5,0.3], itemStyle: { color: accent2 }, barGap: '10%' },
      { name: 'V1 改造A', type: 'bar', data: [0.9,0.4,0.6,0.5,0.3,0.2], itemStyle: { color: accent } }
    ]
  });

  // ---------- 图 6-5 管段充满度箱线图 ----------
  mk('chart-box', {
    tooltip: { appendToBody: true },
    grid: { top: 40, left: 70, right: 30, bottom: 45 },
    xAxis: Object.assign({ type: 'category', data: ['V0 现状','V1 改造A','V2 改造B'] }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: 'max(q/qfull)', max: 1.3 }, baseAxis),
    series: [{
      type: 'boxplot',
      data: [
        [0.42, 0.61, 0.78, 0.95, 1.18],
        [0.30, 0.45, 0.58, 0.74, 1.02],
        [0.33, 0.50, 0.65, 0.82, 1.08]
      ],
      itemStyle: { color: bg2, borderColor: accent },
      boxWidth: ['30%']
    }, {
      name: '满流临界 1.0', type: 'line', symbol: 'none',
      data: [[-0.5, 1.0], [2.5, 1.0]],
      lineStyle: { color: accent2, type: 'dashed' }, itemStyle: { color: accent2 }
    }]
  });

  // ---------- 图 6-6 溢流超越概率曲线 ----------
  function exceed(arr) {
    var s = arr.slice().sort(function(a,b){return b-a;});
    return s.map(function(v, i){ return [v, +(((i+1)/(s.length+1))*100).toFixed(1)]; });
  }
  mk('chart-exceed', {
    tooltip: { appendToBody: true, formatter: function(p) {
      return '溢流体积 ≥ ' + p.value[0] + ' m³<br/>超越概率: ' + p.value[1] + '%';
    }},
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 70, right: 30, bottom: 50 },
    xAxis: Object.assign({ type: 'value', name: '单节点溢流体积(m³)' }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '超越概率(%)', max: 100 }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
        data: exceed([1500,1200,950,800,700,620,540,480,410,350,300,260,220,180,150,120,90,60,40,20,10]),
        lineStyle: { color: accent2, width: 2.5 }, itemStyle: { color: accent2 } },
      { name: 'V1 改造A', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
        data: exceed([900,700,520,380,280,200,150,100,60,30,10]),
        lineStyle: { color: accent, width: 2.5 }, itemStyle: { color: accent } }
    ]
  });
})();
