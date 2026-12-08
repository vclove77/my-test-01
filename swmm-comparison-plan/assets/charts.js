// assets/charts.js — SWMM 多版本×多降雨对比分析方案 v2.0 示例图表（示意数据）
(function() {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();    // 深蓝：V1/改造后
  var accent2 = style.getPropertyValue('--accent2').trim();  // 橙：V0/现状/风险
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();
  var gray = '#9fb0ba';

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

  // ---------- 图 6-1 P-V 阈值曲线 ----------
  var Ps = ['2', '5', '10', '20', '50'];
  mk('chart-pv', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 70, right: 30, bottom: 50 },
    xAxis: Object.assign({ type: 'category', name: '重现期 P(年)', data: Ps }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '系统总溢流量(m³)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'line', data: [120, 1260, 3800, 6850, 14320],
        symbolSize: 8, lineStyle: { color: accent2, width: 2.5 }, itemStyle: { color: accent2 },
        markLine: {
          symbol: 'none', label: { formatter: '规范允许值', color: muted, position: 'insideEndTop' },
          lineStyle: { color: muted, type: 'dashed' },
          data: [{ yAxis: 500 }]
        } },
      { name: 'V1 改造A', type: 'line', data: [20, 180, 1100, 2940, 9510],
        symbolSize: 8, lineStyle: { color: accent, width: 2.5, type: 'dashed' }, itemStyle: { color: accent } },
      { name: 'V2 改造B', type: 'line', data: [10, 60, 420, 1750, 6800],
        symbolSize: 8, lineStyle: { color: gray, width: 2.5, type: 'dotted' }, itemStyle: { color: gray } }
    ]
  });

  // ---------- 图 6-2 版本×降雨 溢流总量热力图 ----------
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

  // ---------- 图 6-3 过程线（t′ 对齐） ----------
  var tp = [];
  for (var t = -60; t <= 180; t += 10) tp.push(t);
  function pulse(peak, center, width) {
    return tp.map(function(x) {
      var d = peak * Math.exp(-Math.pow(x - center, 2) / (2 * width * width));
      return +d.toFixed(2);
    });
  }
  mk('chart-timeseries', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 60, right: 30, bottom: 50 },
    xAxis: Object.assign({ type: 'category', name: "t′ = t − t_peak (min)", data: tp, boundaryGap: false }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '积水深度(m)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'line', smooth: true, symbol: 'none', data: pulse(0.42, 10, 28),
        lineStyle: { color: accent2, width: 2.5 }, itemStyle: { color: accent2 },
        areaStyle: { color: accent2, opacity: 0.12 } },
      { name: 'V1 改造A', type: 'line', smooth: true, symbol: 'none', data: pulse(0.16, 22, 25),
        lineStyle: { color: accent, width: 2.5 }, itemStyle: { color: accent },
        areaStyle: { color: accent, opacity: 0.12 } },
      { name: '内涝阈值 0.15m', type: 'line', symbol: 'none',
        data: tp.map(function() { return 0.15; }),
        lineStyle: { color: muted, type: 'dashed', width: 1.5 }, itemStyle: { color: muted } }
    ]
  });

  // ---------- 图 6-4 差分曲线 ΔH(t′) ----------
  var v0s = pulse(0.42, 10, 28), v1s = pulse(0.16, 22, 25);
  var diff = tp.map(function(_, i) { return +(v1s[i] - v0s[i]).toFixed(3); });
  mk('chart-diff', {
    tooltip: tip,
    grid: { top: 30, left: 60, right: 30, bottom: 50 },
    xAxis: Object.assign({ type: 'category', name: "t′ (min)", data: tp, boundaryGap: false }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: 'ΔH(m)' }, baseAxis),
    series: [{
      name: 'ΔH = H(V1) − H(V0)', type: 'line', smooth: true, symbol: 'none', data: diff,
      lineStyle: { color: ink, width: 2 },
      itemStyle: { color: ink },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: accent2 + '55' },
            { offset: 0.5, color: bg2 },
            { offset: 1, color: accent + '66' }
          ]
        }
      },
      markLine: { symbol: 'none', label: { show: false }, lineStyle: { color: muted, type: 'dashed' }, data: [{ yAxis: 0 }] }
    }],
    visualMap: null
  });

  // ---------- 图 6-5 BI Top10 横条 ----------
  var biNames = ['C1023','C0871','C0455','C0330','C0512','C0667','C0788','C0912','C0201','C0556'];
  var biVals  = [0.91, 0.74, 0.58, 0.41, 0.36, 0.31, 0.27, 0.22, 0.18, 0.12];
  var biType  = [0, 0, 1, 2, 0, 1, 0, 1, 0, 1];  // 0自身 1顶托 2转移
  var typeColor = [accent2, gray, accent];
  mk('chart-bi', {
    tooltip: { appendToBody: true, formatter: function(p) {
      var t = ['自身能力不足', '下游顶托', '瓶颈转移'][biType[p.dataIndex]];
      return p.name + '<br/>BI: ' + p.value + '<br/>归因: ' + t;
    }},
    legend: {
      top: 0, textStyle: { color: ink },
      data: ['自身能力不足', '下游顶托', '瓶颈转移']
    },
    grid: { top: 40, left: 70, right: 40, bottom: 40 },
    xAxis: Object.assign({ type: 'value', name: 'BI', max: 1.0 }, baseAxis),
    yAxis: Object.assign({ type: 'category', data: biNames.slice().reverse() }, baseAxis),
    series: [
      { name: '自身能力不足', type: 'bar', stack: 'x', data: [], itemStyle: { color: typeColor[0] } },
      { name: '下游顶托', type: 'bar', stack: 'x', data: [], itemStyle: { color: typeColor[1] } },
      { name: '瓶颈转移', type: 'bar', stack: 'x', data: [], itemStyle: { color: typeColor[2] } },
      { name: 'BI', type: 'bar',
        data: biVals.slice().reverse().map(function(v, i) {
          var idx = biVals.length - 1 - i;
          return { value: v, itemStyle: { color: typeColor[biType[idx]] } };
        }),
        barWidth: '55%',
        label: { show: true, position: 'right', color: muted, formatter: function(p){ return p.value.toFixed(2); } }
      }
    ]
  });

  // ---------- 图 6-6 瓶颈迁移热力图：管段 × 版本 BI ----------
  var migConduits = ['C1023','C0871','C0455','C0330','C0512','C0667'];
  var migVers = ['V0 现状', 'V1 改造A', 'V2 改造B'];
  var migBI = [
    [0.91, 0.74, 0.58, 0.41, 0.36, 0.31],
    [0.32, 0.28, 0.45, 0.66, 0.22, 0.18],
    [0.40, 0.35, 0.38, 0.50, 0.30, 0.20]
  ];
  var migData = [];
  for (var mi = 0; mi < migVers.length; mi++)
    for (var mj = 0; mj < migConduits.length; mj++)
      migData.push([mi, mj, migBI[mi][mj]]);
  mk('chart-migrate', {
    tooltip: { appendToBody: true, formatter: function(p) {
      return migConduits[p.value[1]] + ' @ ' + migVers[p.value[0]] + '<br/>BI: ' + p.value[2].toFixed(2);
    }},
    grid: { top: 30, left: 80, right: 90, bottom: 40 },
    xAxis: Object.assign({ type: 'category', data: migVers, splitArea: { show: false } }, baseAxis),
    yAxis: Object.assign({ type: 'category', data: migConduits, splitArea: { show: false } }, baseAxis),
    visualMap: {
      min: 0, max: 1, calculable: true, orient: 'vertical', right: 5, top: 'center',
      inRange: { color: [bg2, accent + '88', accent2] },
      textStyle: { color: muted }
    },
    series: [{
      type: 'heatmap', data: migData,
      label: { show: true, color: ink, formatter: function(p) { return p.value[2].toFixed(2); } },
      itemStyle: { borderColor: '#fff', borderWidth: 2 }
    }]
  });

  // ---------- 图 6-7 瓶颈管段超载时长占比 V0 vs V1 ----------
  var conduits = ['C1023','C0871','C0455','C0330','C0512','C0667'];
  mk('chart-pairs', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 70, right: 30, bottom: 45 },
    xAxis: Object.assign({ type: 'category', data: conduits, name: '管段' }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '超载时长占比(%)' }, baseAxis),
    series: [
      { name: 'V0 现状', type: 'bar', data: [38,29,21,12,9,6], itemStyle: { color: accent2 }, barGap: '10%' },
      { name: 'V1 改造A', type: 'bar', data: [14,7,15,26,6,4], itemStyle: { color: accent } }
    ]
  });

  // ---------- 图 6-8 充满度箱线图 ----------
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

  // ---------- 图 6-9 降雨-响应散点 + 拟合 ----------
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

  // ---------- 图 6-10 溢流超越概率曲线 ----------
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

  // ---------- 图 6-11 瓶颈管段帕累托 ----------
  var parNames = ['P-101','P-102','P-210','P-215','P-305','P-118','P-142','P-087','P-190','其他'];
  var parVals  = [5.8, 4.6, 3.4, 2.6, 1.9, 1.5, 1.2, 0.9, 0.7, 1.6];
  var total = parVals.reduce(function(a,b){return a+b;}, 0);
  var cum = 0;
  var parCum = parVals.map(function(v){ cum += v; return +(cum/total*100).toFixed(1); });
  mk('chart-pareto', {
    tooltip: tip,
    legend: { textStyle: { color: ink }, top: 0 },
    grid: { top: 40, left: 60, right: 60, bottom: 45 },
    xAxis: Object.assign({ type: 'category', data: parNames }, baseAxis),
    yAxis: [
      Object.assign({ type: 'value', name: '超载时长(h)' }, baseAxis),
      Object.assign({ type: 'value', name: '累计占比(%)', max: 100, splitLine: { show: false } }, baseAxis)
    ],
    series: [
      { name: '超载时长', type: 'bar', data: parVals, itemStyle: { color: accent2 }, barWidth: '55%' },
      { name: '累计占比', type: 'line', yAxisIndex: 1, data: parCum, symbolSize: 7,
        lineStyle: { color: accent, width: 2.5 }, itemStyle: { color: accent },
        markLine: { symbol: 'none', label: { formatter: '80%', color: muted }, lineStyle: { color: muted, type: 'dashed' }, data: [{ yAxis: 80 }] } }
    ]
  });

  // ---------- 图 6-12 改造优先级四象限 ----------
  // x = V0 超载时长(h)（瓶颈严重程度）, y = V1 峰值削减率(%)（改造收益）
  var quad = [
    { name: 'P-101', v: [5.8, 42] }, { name: 'P-102', v: [4.6, 38] }, { name: 'P-210', v: [3.4, 25] },
    { name: 'P-215', v: [2.6, 6] },  { name: 'P-305', v: [1.9, 18] }, { name: 'P-118', v: [1.5, 22] },
    { name: 'P-142', v: [1.2, 4] },  { name: 'P-087', v: [0.9, 12] }, { name: 'P-190', v: [0.7, 30] }
  ];
  mk('chart-quadrant', {
    tooltip: { appendToBody: true, formatter: function(p) {
      return p.name + '<br/>基准超载时长: ' + p.value[0] + ' h<br/>改造峰值削减率: ' + p.value[1] + '%';
    }},
    grid: { top: 40, left: 70, right: 40, bottom: 55 },
    xAxis: Object.assign({ type: 'value', name: '瓶颈严重程度：V0 超载时长(h)', min: 0 }, baseAxis),
    yAxis: Object.assign({ type: 'value', name: '改造收益：峰值削减率(%)', min: 0 }, baseAxis),
    series: [{
      type: 'scatter', symbolSize: 16,
      data: quad.map(function(d) { return { name: d.name, value: d.v }; }),
      itemStyle: { color: function(p) {
        return (p.value[0] >= 2 && p.value[1] >= 15) ? accent2 : accent;
      }},
      label: { show: true, position: 'top', color: ink, formatter: function(p) { return p.name; } },
      markLine: {
        symbol: 'none', label: { show: false },
        lineStyle: { color: muted, type: 'dashed' },
        data: [{ xAxis: 2 }, { yAxis: 15 }]
      },
      markArea: {
        silent: true,
        itemStyle: { color: accent2 + '14' },
        label: { show: true, position: 'insideTopRight', color: accent2, formatter: '优先改造区' },
        data: [[{ xAxis: 2, yAxis: 15 }, { xAxis: 7, yAxis: 50 }]]
      }
    }]
  });

  // ---------- 图 6-13 版本综合能力雷达 ----------
  mk('chart-radar', {
    tooltip: { appendToBody: true },
    legend: { textStyle: { color: ink }, top: 0 },
    radar: {
      indicator: [
        { name: '峰值削减', max: 100 }, { name: '溢流控制', max: 100 },
        { name: '达标率', max: 100 }, { name: '积水点控制', max: 100 },
        { name: '超载缓解', max: 100 }, { name: '雨型鲁棒性', max: 100 }
      ],
      axisName: { color: ink },
      splitLine: { lineStyle: { color: rule } },
      splitArea: { areaStyle: { color: ['#fff', bg2] } },
      axisLine: { lineStyle: { color: rule } }
    },
    series: [{
      type: 'radar',
      data: [
        { name: 'V0 现状', value: [35, 28, 42, 30, 33, 50], lineStyle: { color: accent2, width: 2 }, itemStyle: { color: accent2 }, areaStyle: { color: accent2, opacity: 0.15 } },
        { name: 'V1 改造A', value: [68, 75, 70, 72, 66, 62], lineStyle: { color: accent, width: 2 }, itemStyle: { color: accent }, areaStyle: { color: accent, opacity: 0.15 } }
      ]
    }]
  });
})();
