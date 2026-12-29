---
title: 从水位曲线看涌波的到达时刻
description: 用一组示例数据，比较阈值选取对波前识别的影响。
date: 2026-05-06
category: 学习笔记
tags: [溃坝涌波, 数据分析, Python]
sample: true
---
给定一条水位随时间变化的曲线，如何标出波前到达测点的时刻？这里用一段**人工构造的序列**演示一种简单的判定办法。所有读数仅供排版和算法演示。

## 规定一个阈值

设第 $i$ 次采样时刻为 $t_i$，水位为 $h_i$。起始水位为 $h_0$，给定正的水位增量阈值 $\delta$，把第一次达到阈值的采样时刻记为

$$
t_{\mathrm{a}}(\delta) = \min\{t_i \mid h_i-h_0 \geq \delta\}.
$$

下面取 $h_0=0$，以毫米为单位记录水位。若整段序列都没有越过阈值，则不报告到达时间。

| 时间（s） | 水位（mm） | 相对起点的增量（mm） |
| ---: | ---: | ---: |
| 0.0 | 0 | 0 |
| 0.1 | 1 | 1 |
| 0.2 | 4 | 4 |
| 0.3 | 9 | 9 |
| 0.4 | 12 | 12 |

## 两种实现

下方的 Python 与 MATLAB 代码都从左到右查找第一个满足条件的样本。

```python
def arrival(times, levels, threshold):
    return next((t for t, h in zip(times, levels)
                 if h - levels[0] >= threshold), None)

times = [0, 0.1, 0.2, 0.3, 0.4]
print(arrival(times, [0, 1, 4, 9, 12], 3))
```

```matlab
times = 0:0.1:0.4;
levels = [0, 1, 4, 9, 12];
index = find(levels - levels(1) >= 3, 1);
arrival = times(index);
```

## 不同阈值下的结果

将增量阈值从 $3$ 毫米改为 $6$ 毫米，首次满足条件的采样点就从 $0.2$ 秒移到了 $0.3$ 秒。两次结果相差一个采样间隔。记录结果时，一并保留采样间隔和判定阈值，才方便重新计算。
