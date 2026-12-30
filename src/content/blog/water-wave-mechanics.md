---
title: 《Water Wave Mechanics for Engineers and Scientists》读书笔记
description: 从流体运动方程到小振幅波、长波、波谱与波浪力，附推导和插图。
date: 2026-12-02
pinned: true
category: 读书笔记
tags:
  - Water Wave Mechanics
  - 流体力学
  - 波浪力
image: media/feature-78596a88-e732-41e2-a625-9ada56d9937d.webp
imageAlt: Water wave mechanics for engineers and Scientists_Dean & Dalrymple
---

**用于方便自己学习，结合书本使用最佳**

## 流体力学基础

不可压缩流体的质量守恒方程：

$$
\boxed{\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}+\frac{\partial w}{\partial z}=0}\tag{2.13}
$$

欧拉方程（不考虑剪应力）：

$$
\boxed{
\begin{aligned}
\frac{Du}{Dt}&=-\frac{\partial p}{\partial x}\qquad(\text{2.38a})\\
\frac{Dv}{Dt}&=-\frac{\partial p}{\partial y}\qquad(\text{2.38b})\\
\frac{Dw}{Dt}&=-\frac{\partial p}{\partial z}-g\qquad(\text{2.38c})
\end{aligned}}
$$

在许多实际流动情况中，流动是湍流，剪切应力受到湍流的影响，因此必须保留先前的应力项。如果流动是层流，即流体中没有湍流，则应力由牛顿剪应力关系决定，加速度由下式决定(N-S方程)：

$$
\frac{Du}{Dt}=-\frac{1}{\rho}\frac{\partial p}{\partial x}+\frac{\mu}{\rho}\left(\frac{\partial^2u}{\partial x^2}+\frac{\partial^2u}{\partial y^2}+\frac{\partial^2u}{\partial z^2}\right)+X\tag{2.39a}
$$

$$
\frac{Dv}{Dt}=-\frac{1}{\rho}\frac{\partial p}{\partial y}+\frac{\mu}{\rho}\left(\frac{\partial^2v}{\partial x^2}+\frac{\partial^2v}{\partial y^2}+\frac{\partial^2v}{\partial z^2}\right)+Y\tag{2.39b}
$$

$$
\frac{Dw}{Dt}=-\frac{1}{\rho}\frac{\partial p}{\partial z}+\frac{\mu}{\rho}\left(\frac{\partial^2w}{\partial x^2}+\frac{\partial^2w}{\partial y^2}+\frac{\partial^2w}{\partial z^2}\right)+Z\tag{2.39c}
$$

以下方程的稳态形式，即运动方程的积分形式，称为伯努利方程，它在整个流体中都有效。在本书中，我们将参考方程式（2.92）作为伯努利方程的非定常形式，或者为了简洁起见，简单地作为伯努利方程。函数 C ( t ) 称为伯努利项，是稳定流的常数：

$$
\boxed{-\frac{\partial\phi}{\partial t}+\frac{1}{2}(u^2+w^2)+\frac{p}{\rho}+gz=C(t)}\tag{2.92}
$$

## 3 Small-Amplitude Water Wave Theory Formulaion and Solution

#### 3.2.2 Boundary Condition

**Kinematic boundary condition运动边界条件**
任何固定或运动的表面都可以用 $F(x,y,z,t)=0$ 表示，其关于时间的全导数为零，可得

$$
\boxed{\pmb{u}\cdot\pmb{n}=\frac{-\partial F/\partial t}{|\nabla F|}
\;\;\;\;\;\;\;\;on\;\;F(x,y,z,t)=0}\tag{3.6}
$$

其中 $\pmb{n}=\frac{\partial F}{\nabla F}$
**Bottom Boundary Condition(BBC)底部边界条件**
$F(x,z)=z+h(x)=0$，可由[Eq.(3.6)]得

$$
\frac{w}{u}=-\frac{dh}{dx}
$$

![图 3.3](/media/wwm-figure3-3.png)

**Kinematic Free Surface Boundary Condition(KFSBC)自由表面运动边界条件**
$F(x,z)=z-\eta(x,y,t)=0$，可得

$$
w=\frac{\partial\eta}{\partial t}+u\frac{\partial\eta}{\partial x}+v\frac{\partial\eta}{\partial y}|_{on\;z=\eta(x,y,t)}\tag{3.11c}
$$

**Dynamic Free Surface Boundary Condition(DFSBC)自由表面动态边界条件**
动态自由面边界条件要求自由面上的压力沿波形均匀，可用伯努利方程

$$
-\frac{\partial\phi}{\partial t}+\frac{p_\eta}{\rho}+\frac{1}{2}[(\frac{\partial\phi}{\partial x})^2+(\frac{\partial\phi}{\partial z})^2]+gz=C(t),\;\;\;\;z=\eta(x,t)\tag{3.13}
$$

其中 $p_\eta$ 是个常数通常取为0

**周期性条件**

$$
\phi(x,t)=\phi(x+L,t)
$$

$$
\phi(x,t)=\phi(x,t+T)
$$

**总结**:控制周期性二维水波体运动的二阶微分方程是拉普拉斯方程，该方程在整个由一个波组成的流体域中成立，如图3.7所示。

![图 3.7](/media/wwm-figure3-7.png)

### 3.4 Solution to Linearized Water Wave Boundary Value Problem for A Horizontal Bottom

由**线性化的DFSBC条件**解拉普拉斯方程得**自由表面波高**与**速度势函数**（驻波解）为

$$
\eta=\frac{H}{2}\cos kx\;\cos\sigma t\tag{3.31}
$$

$$
\boxed{\phi=\frac{Hg\;\cosh k(h+z)}{2\sigma\;\cosh kh}\cos kx\;\sin \sigma x}\tag{3.32}
$$

行波解

$$
\eta=\frac{H}{2}\cos(kx-\sigma t)\tag{3.43}
$$

$$
\phi=-\frac{H}{2}\frac{g}{\sigma}\frac{\cosh k(h+z)}{\cosh kh}\sin(kx-\sigma x)\tag{3.42}
$$

由**线性化的KFSBC条件**解得 **$\sigma$ 和 $k$ 的关系**为
这种关系被称为**Dispersion Equition色散（弥散）方程**

$$
\boxed{\sigma^2=gk \; \tanh \; {kh}}\tag{3.34}
$$

其中$\sigma=\frac{2\pi}{T}$，$k=\frac{2\pi}{L}$

## 4 Engineering Wave Properties

### 4.2 Water Particle Kinematics for Progressive

通过速度势函数可以解得粒子运动的速度与位移,轨迹在浅水波中为椭圆,深水波中为圆

![图 4.3](/media/wwm-figure4-3.png)

### 4.3 Pressure Field Under A Progressive Wave

$$
p=-\rho gz+\rho g\frac{H}{2}\frac{\cosh k(h+z)}{\cosh kh}\cos(kx-\sigma t)\tag{4.22}
$$

or

$$
p=-\rho gz+\rho g\eta K_p(z)\tag{4.23}
$$

where

$$
K_p(z)=\frac{\cosh k(h+z)}{\cosh kh}\tag{4.24}
$$

被称为**压力响应
因子**

![图 4.4](/media/wwm-figure4-4.png)

### 4.7 Energy And Energy Propagation In Progressive Waves

#### 4.7.1 Potential Energy

每单位长度波的平均势能

$$
\bar{PE}=\frac{1}{L}\int_{x}^{x+L}\rho g\frac{(h+\eta)^2}{2}dx=\frac{1}{16}\rho gH^2
$$

![图 4.10](/media/wwm-figure4-10.png)

![图 4.11](/media/wwm-figure4-11.png)

#### 4.7.2 Kinetic Emergy

每单位长度波的平均动能

$$
\bar{KE}=\frac{1}{L}\int_{x}^{x+L}\int_{-h}^{\eta}\rho\frac{u^2+w^2}{2}dzdx=\frac{1}{16}\rho gH^2\tag{4.74}
$$

值得强调的是，**平均势能（波长范围内）和单位面积动能**都不依赖于水深或波长，而它们**与波高的平方成正比。**

单位表面总能量

$$
E=\bar{PE}+\bar{KE}=\frac{1}{8}\rho gH^2\tag{4.75}
$$

#### 4.7.3 Energy Flux

小幅度水波在传播过程中不会传递质量,但会传递能量。能量传递的速率称为**能量通量**（**energy flux**），对于线性理论来说，它是流体在垂直截面一侧对另一侧流体所做功的速率。每单位宽度$[p_D=p +\rho gz]$由动态压力作功的瞬时速率为:

$$
\mathscr{F}=\int_{-h}^{\eta}p_d\cdot u\;dz\tag{4.77}
$$

**平均能量通量**如前一样通过对一个波周期进行平均得到:

$$
\begin{aligned}
\bar{\mathscr{F}}&=\frac{1}{T}\int_{t}^{t+T}\int_{-h}^{\eta}p_d\cdot u\;dzdt\qquad(\text{4.78})\\
&=(\frac{1}{8}\rho gH^2)\frac{\sigma}{k}[\frac{1}{2}(1+\frac{2kh}{\sinh 2kh})]\\
&=ECn\qquad(\text{4.81})
\end{aligned}
$$

其中 $C_g=Cn$为波能量传播的速度，被称为**群速度(Group Velocity)**。在深水中，能量的传输速度仅为波浪的一半；在浅水区，波浪和能量的传播速度相同。

> 注意 $C_g=\frac{\Delta\sigma}{\Delta k}$ ,详情见书本

### 4.8 Transformation of Waves Entering Shallow Water

#### 4.8.1 The Conservation of Wave Equition

波数矢量的任何时间变化都必须与波角频率的空间变化相平衡。

$$
\frac{\partial\pmb{k}}{\partial t}+\nabla\sigma=0\tag{4.101}
$$

#### 4.8.2 Fraction

**斯涅尔定律(Snell's Law)** 对于具有直线平行等高线的海岸线，波浪入射角随着浪驶入浅滩而减小，使波浪趋向于正常靠近岸边。

$$
\boxed{\frac{\sin\theta}{C}=\frac{\sin\theta_0}{C_0}}\tag{4.109}
$$

#### 4.8.3 Conservation of Energy

由于能量守恒，所以有

$$
(EnC)_1b_1=(EnC)_2b_2\tag{4.114}
$$

将[Eq.(4.75)]代入可得

$$
\begin{aligned}
H_2 &= H_1\sqrt{\frac{C_{g1}}{C_{g2}}}\sqrt{\frac{b_1}{b_2}}\qquad(\text{4.116})\\
&= H_0\sqrt{\frac{C_{0}}{2C_{g2}}}\sqrt{\frac{b_0}{b_2}}\\
&= H_0K_sK_r\qquad(\text{4.117})
\end{aligned}
$$

其中是$K_s$是**浅化系数（Shoaling coefficient）**，$K_r$是**折射系数（refraction coefficient）**

![图 4.17](/media/wwm-figure4-17.png)

## 5 Long Waves

在浅水中传播的波，$kh < \pi/10$，通常称为**长波**（**long waves**）或浅水波

### 5.2 Asymptotic Long Waves

小振幅形波的速度和形状公式：

$$
u=\frac{H}{2}\frac{gk}{\sigma}\frac{\cosh\;k(h+z)}{\cosh\;kh}\cos(kx-\sigma t)
$$

$$
w=\frac{H}{2}\frac{gk}{\sigma}\frac{\sinh\;k(h+z)}{\cosh\;kh}\sin(kx-\sigma t)
$$

$$
\eta=\frac{H}{2}\cos(kx-\sigma t)\tag{5.1}
$$

在浅水渐近形式下，即 $kh<<\pi/10$ 时，近似得长波水颗粒速度方程：

$$
\begin{aligned}
u_s&=\frac{gHk}{2\sigma}\;\cos(kx-\sigma t)=\frac{\eta C}{h}\qquad(\text{5.2})\\
w_s&=\frac{gHk}{2\sigma}[k(h+z)]\;\sin(kx-\sigma t)\\
&=\frac{H}{2}\frac{C}{h}(kh)\left(1+\frac{z}{h}\right)\sin(kx-\sigma t) = -C\left(1+\frac{z}{h}\right)\frac{\partial \eta}{\partial x}\qquad(\text{5.3}) \\
\end{aligned}
$$

下标 $s$ 表示浅水，其中 $C=\sqrt {gh}$ 为浅水波速，可见对于同一垂面的水粒子而言，水平速度是相同的；垂直速度随深度线性变化，最大值远小于水平速度

由[Eq.(4.22)]可知长波下的压力是静水压：

$$
p=-\rho gz+\rho g\eta K_p(z)
$$

or

$$
\begin{aligned}
p_s&=-\rho gz+\rho g\eta \\
&=\rho g(\eta -z)\qquad(\text{5.5})
\end{aligned}
$$

### 5.3 Long Wave Theory

如果我们假设长波下的压力初始时为静水压力，则可以将控制方程在水深方向上积分，从而直接得到长波方程，而不是通过渐近方法。作为结果的进一步推广，流动将被允许是三维的。

#### 5.3.1 Continuity Equation

对三维不可压缩流体的质量守恒方程积分：

$$
\begin{gathered}
0=\int_{-h}^{\eta}\left(\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}+\frac{\partial w}{\partial z}\right)dz\\
=\int_{-h}^{\eta}\frac{\partial u}{\partial x}dz+\int_{-h}^{\eta}\frac{\partial v}{\partial y}dz+w(x,y,\eta)-w(x,y,-h)
\end{gathered}\tag{5.7}
$$

可得积分型连续性方程：

$$
\begin{gathered}
\frac{\partial}{\partial x}\int_{-h}^{\eta}u\;dz-u(x,y,\eta)\frac{\partial \eta}{\partial x}-u(x,y,-h)\frac{\partial h}{\partial x}\\
+\frac{\partial}{\partial y}\int_{-h}^{\eta}v\;dz-v(x,y,\eta)\frac{\partial \eta}{\partial y}-v(x,y,-h)\frac{\partial h}{\partial y}\\
+w(x,y,\eta)-w(x,y,-h)=0
\end{gathered}\tag{5.9}
$$

三维空间中的运动学自由表面的边界条件：

$$
\frac{\partial \eta}{\partial t}+u(x,y,\eta)\frac{\partial \eta}{\partial x}+v(x,y,\eta)\frac{\partial \eta}{\partial y}=w(x,y,\eta)\tag{5.11}
$$

固定（随时间不变）表面的底部边界条件：

$$
w(x,y,-h)=-u(x,y,-h)\frac{\partial h}{\partial x}-v(x,y,-h)\frac{\partial h}{\partial y\tag{5.12}}
$$

代入积分型连续性方程得**连续型方程最终形式**：

$$
\frac{\partial [U(h+\eta)]}{\partial x}+\frac{\partial [V(h+\eta)]}{\partial y}=-\frac{\partial \eta}{\partial t}\tag{5.13}
$$

其中$U=\frac{1}{h+\eta}\int_{-h}^{\eta}u\;dz$，$V=\frac{1}{h+\eta}\int_{-h}^{\eta}v\;dz$，即认为$u$，$v$在竖直方向上是不变的

![图 5.1](/media/wwm-figure5-1.png)

#### 5.3.2 Equation of Motion

流体在 $x$ 方向上的运动方程为[Eq.(2.35)]：

$$
\frac{\partial u}{\partial t}+u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}+w\frac{\partial u}{\partial z}=-\frac{1}{\rho}\frac{\partial p}{\partial x}+\frac{1}{\rho}\left(\frac{\partial \tau_{xx}}{\partial x}+\frac{\partial \tau_{yx}}{\partial y}+\frac{\partial \tau_{zx}}{\partial z}\right)\tag{5.14}
$$

> 下面要用到一个书上没写的微分变换步骤：
>
> $$
> \frac{\partial u^2}{\partial x}+\frac{\partial uv}{\partial y}+\frac{\partial uw}{\partial z}
> $$
>
> $$
> \begin{gathered}
> =2u\frac{\partial u}{\partial x}+u\frac{\partial v}{\partial y}+v\frac{\partial u}{\partial y}+u\frac{\partial w}{\partial z}+w\frac{\partial u}{\partial z}\\
> =u\left(\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}+\frac{\partial w}{\partial z}\right)+u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}+w\frac{\partial u}{\partial z}\\
> =u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}+w\frac{\partial u}{\partial z}
> \end{gathered}
> $$

接着与5.3.1中的做法一致，在水深方向上积分，利用[Eq.(5.5)]的压强条件，以及[Eq.(5.11)]和[Eq.(5.12)]的边界条件（**建议从5.14到5.16自己推导一遍，多次用到Leibniz’s rule**），得到：

$$
\begin{gathered}
\frac{\partial}{\partial t}\int_{-h}^{\eta}u\;dz+\frac{\partial}{\partial x}\int_{-h}^{\eta}u^2\;dz+\frac{\partial}{\partial y}\int_{-h}^{\eta}uv\;dz\\
=-g(h+\eta)\frac{\partial \eta}{\partial x}+\frac{1}{\rho}(h+\rho)\left(\frac{\partial \tau_{xx}}{\partial x}+\frac{\partial \tau_{yx}}{\partial y}\right)+\frac{\tau_{zx}(\eta)-\tau_{zx}(-h)}{\rho}
\end{gathered}\tag{5.16}
$$

由于通常认为动量修正因子为 $1$ ，上式可化简为下式，同理可得 $y$ 方向上的方程：

$$
\frac{\partial U}{\partial t}+U\frac{\partial U}{\partial x}+V\frac{\partial U}{\partial y}=-g\frac{\partial \eta}{\partial x}+\frac{1}{\rho}\left(\frac{\partial \tau_{xx}}{\partial x}+\frac{\partial \tau_{yx}}{\partial y}\right)+\frac{1}{\rho (h+\eta)}[\tau_{zx}(\eta)-\tau_{zx}(-h)]\tag{5.18}
$$

$$
\frac{\partial V}{\partial t}+U\frac{\partial V}{\partial x}+V\frac{\partial V}{\partial y}=-g\frac{\partial \eta}{\partial y}+\frac{1}{\rho}\left(\frac{\partial \tau_{xy}}{\partial x}+\frac{\partial \tau_{yy}}{\partial y}\right)+\frac{1}{\rho (h+\eta)}[\tau_{zy}(\eta)-\tau_{zy}(-h)]\tag{5.19}
$$

控制方程，即连续性方程和运动方程，本质上是非线性的。为了将它们线性化以便进行解析求解，我们再次假设 U、V 和 q 很小；因此，它们的乘积也很小。在没有剪应力的情况下，
**线性化连续性方程为**：

$$
\frac{\partial(Uh)}{\partial x}+\frac{\partial(Vh)}{\partial y}=-\frac{\partial \eta}{\partial t}\tag{5.20}
$$

**线性无摩擦长波运动方程为**：

$$
\frac{\partial U}{\partial t}=-g\frac{\partial \eta}{\partial x}\tag{5.21}
$$

$$
\frac{\partial V}{\partial t}=-g\frac{\partial \eta}{\partial y}\tag{5.22}
$$

与线性化的连续性方程联立得到**波动方程**，最终解得的 $\eta$ 和 $U$ 与[E.q(5.1)]一致

$$
C^2\left(\frac{\partial^2\eta}{\partial x^2}+\frac{\partial^2\eta}{\partial y^2}\right)=\frac{\partial^2\eta}{\partial t^2}\tag{5.23}
$$

其中，$C=\sqrt{gh}$ ，这被称为“波动方程”，在其他领域中也相当常见;例如，它控制膜振动和平面声波。

#### 5.3.3 The Energy and Energy Flux in a Long Wave

对于一个渐进的长波，总平均能量可以像以前一样通过动能（KE）和势能（PE）部分的贡献来获得。由于垂直速度分量远小于水平速度分量，因此没有必要考虑垂直速度（在相同精度阶下）。适当的表达式为（代入[E.q(5.1)]中的 $\eta$ 和 $U$）:

$$
KE=\frac{1}{L}\int_{x}^{x+L}\int_{-h}^{0}\rho\;\frac{U^2}{2}\;dz\;dx=\frac{1}{16}\rho gH^2\tag{5.27}
$$

$$
PE=\frac{1}{L}\int_{x}^{x+L}\int_{-h}^{0}\rho g(h+z)\;dz\;dx-\frac{\rho gh^2}{2}=\frac{1}{16}\rho gH^2\tag{5.28}
$$

**平均能量通量**是[Eq.4.78]：

$$
\bar{\mathscr{F}}=EnC=E\sqrt{gh}
$$

这再次表明波浪能量与浅水波的相位速度同步传播。如果我们通过能量通量守恒来考察水深和河道宽度变化导致的波浪高度变化，会发现:

$$
H_2=H_1\left(\frac{h_1}{h_2}\right)^{1/4}\left(\frac{b_1}{b_2}\right)^{1/2}
$$

这是对方程（4.116）的浅水近似，对于 $b_1=b_2$ 的特殊情况，这种关系称为**格林定律(Green's law)**

#### 5.4.2 Channels with Variable Cross Sections

$$
\frac{g}{b}\frac{d}{dx}[bh\frac{d\eta(x)}{dx}]+\sigma^2\eta=0\tag{5.37}
$$

Lamb（1945）提供了该方程应用于宽度、深度线性变化或两者兼有的若干例子。在所有这些例子中，最终产生的波高都与格林定律预测的不同，因为方程（5.37）允许波形被地形变化反射，而格林定律假设水深变化非常缓慢，不会导致反射。
**Example5.1用到了贝塞尔方程**

#### 5.5.1 Seiching

SEICHE（/seɪʃ/ SAYSH）是一种在封闭或部分封闭水体中的驻波。湖泊、水库、游泳池、海湾、港口、洞穴和海洋上都观察到了相关的现象。形成seiche的关键要求是水体至少部分有边界，从而允许驻波形成。对于封闭矩形水体中的表面 seiche，可以用 Merian 公式来估算周期：

$$
\boxed{T=\frac{2l}{n\sqrt{gh}}}\tag{5.60}
$$

$l$ 和 $h$ 是水体的长度和平均深度

### 5.6 Long Waves With Bottom Friction

底部剪切应力 $\tau_b$ 减缓了流体在单向明渠流动中的运动，可以用公式表示：

$$
\tau_b=\frac{\rho fU^2}{8}\tag{5.61}
$$

其中 $f$ 是达西-魏斯巴赫摩擦因子，$U$ 是流体速度。对于振荡流，显然随着流体反向，底部摩擦也必须反转。因此引入了绝对值符号：

$$
\tau_b=\frac{\rho fU|U|}{8}\tag{5.62}
$$

对于波运动，底部摩擦是非线性函数，由于绝对值符号，直接处理变得困难。一种常见的方法是将摩擦项线性化。将 $U$ 视为时间上的周期函数 $U=U_m\cos\sigma t$，我们将剪切应力项展开傅里叶余弦级数，得到

$$
\tau_b=\frac{\rho fU_mU}{3\pi}\tag{5.66}
$$

对于均匀深度，x方向的垂直积分运动方程现在可以用 $\tau_b=\tau_{zx}(-h)$，结合运动方程[Eq.(5.18)]与连续性方程[Eq.(5.13)]可得**考虑摩擦的波动方程**：

$$
\frac{\partial^2\eta}{\partial t^2}+A\frac{\partial\eta}{\partial t}=gh\frac{\partial^2\eta}{\partial x^2},\;\;\;\;A=\frac{fU_m}{3\pi h}
$$

### 5.9 Storm Surge

长波方程可用于描述风吹过诸如大陆架（Freeman et al., 1957）或湖泊等水体所引起的水位变化。虽然风切应力通常很小，但它的影响，当整合到一大片水域上时，可能是灾难性的。飓风，吹过墨西哥湾的浅层大陆架，导致海岸的水位上升（风暴潮，而不是潮汐波！）超过6米。作用于水面的风切变应力表示为

$$
\tau_w=\rho kW|W|\tag{5.92}
$$

其中 $\rho$ 是水的质量密度，$W$ 是参考海拔10米处的风速矢量，$k$ 是1阶摩擦因子。关于$k$ 已有大量研究（参见Wu，1969），其中较为广泛使用的一组结果是Van Dorn（1953年）

$$
k=\tag{5.93}
\begin{cases}
1.2\times10^{-6},\;\;\;\;|W|\leqslant W_c\\
1.2\times10^{-6}+2.25\times10^{-6}\left(1-\frac{W_c}{|W|}\right)^2,\;\;\;\;|W|> W_c
\end{cases}
$$

其中，$W_c=5.6m/s$

如果我们采用一个垂直于海岸线的坐标系，风的角度为 $\theta$（Figure 5.11），该方向的线性化运动方程为（来自[Eq.(5.18)]，忽略侧向剪应力）

$$
\frac{\partial U}{\partial t}=-g\frac{\partial \eta}{\partial x}+\frac{1}{\rho (h+\eta)}[\tau_{zx}(\eta)-\tau_{zx}(-h)]\tag{5.94}
$$

![图 5.11](/media/wwm-figure5-11.png)

经过较长时间，由于海岸的存在，x方向的流动U必定为零，因此稳态方程表明风切应力与底部剪切应力及静水压梯度相互平衡。对于平均流（零）$U$ 我们不能再定义底层摩擦，所以我们定义一个因子 $n$ 满足：

$$
n=1-\frac{\tau_{zx}(-h)}{\tau_{zx}(\eta)}\tag{5.95}
$$

该因子将底部摩擦效应与风切应力合并，大于1，因为我们惯例中的底部剪切应力（见Figure 2.4）为负。典型值为 $n=1.15\sim1.30$（Shore Protection Manual, 1977）,现在方程变为：

$$
\boxed{\frac{\partial\eta}{\partial x}=\frac{n\tau_{zx}(\eta)}{\rho g(h+\eta)}}\tag{5.96}
$$

## 7 Wave Statistics and Spectra

### 7.2 Wave Height Distributions

**$H_{1/3}$ ——显著波高（significant wave height）**

**$H_{max}$ ——最大波高**
为了理解这些定义的含义，考虑一组在一点测量的 $N$ 个波高。将这些波从最大到最小排序，并赋予它们一个从1到$N$的数字，$H_p$ 定义为前 $pN$ 波的平均值（$H_1$是平均波高）
我们将波组的**均方根波高度(root-mean-square wave height)** 定义为

$$
H_{rms}=\sqrt{\frac{1}{N}\sum_{i=1}^{N}H_i^2}\tag{7.2}
$$

对于一个由两个高度相同且周期略有不同的正弦波组成的波群:

$$
H_p=\frac{2\sqrt{2}H_{rms}}{p\pi}\sin\frac{p\pi}{2}\tag{7.7}
$$

$$
H_{rms}=\sqrt{2}H_0,\;\;\;\;H_{max}=2H_0\tag{7.8}
$$

#### 7.2.3 Narrow-Banded Spectra: The Rayleigh  Distribution

更现实的情况下，我们假设海面由大量正弦波组成，但它们的频率接近一个共同值$\sigma$。这被称为窄带海（即所有频率都位于约$\sigma$的窄频带内）
在物理海洋学中，显著波高的分布大致遵循**瑞利分布**，因此波高大于等于任意波高的概率为

$$
P(H\geqslant\hat{H})=e^{-(\hat{H}/H_{rms})^2}\tag{7.13}
$$

结合[Eq.(7.1)]可得

$$
\frac{n}{N}=e^{-(\hat{H}/H_{rms})^2}\tag{7.14}
$$

被 $pN$ 个波超过的高度为

$$
\hat H=H_{rms}\sqrt{\ln\frac{1}{p}}\tag{7.17}
$$

#### 7.2.4 The Rayleigh Probability Density Function

波高概率密度函数fH可由雷利概率分布推导出：

$$
\begin{aligned}
f_H&=\frac{d}{dH}(P(H\leqslant\hat{H}))\qquad(\text{7.18})\\
&=\frac{d}{d\hat H}\left(1-e^{-(\hat{H}/H_{rms})^2}\right)\\
&=\frac{2He^{-({H}/H_{rms})^2}}{H_{rms}^2}
\end{aligned}
$$

该函数如图所示（Figure 7.1）。对H进行最大化可获得最大概率为$H/H_{rms}=1/\sqrt{2}$，即最常见波浪为$H = 0.707H_{rms}$。

![图 7.1](/media/wwm-figure7-1.png)

通过统计理论，我们可以利用波高分布函数获得重要的关系。**平均波高**定义为:

$$
\bar{H}=\frac{\int_0^\infin Hf_h(H)dH}{\int_0^\infin f_h(H)dH}=\frac{\sqrt{\pi}}{2}H_{rms}=0.886H_{rms}\tag{7.19}
$$

还可以计算前 $pN$ 个波的平均波高 $\bar H_p$

Forristall（l978）证明，对于大尺度的真实海域，瑞利分布往往高估较大波高。这大概是因为断裂现象“修剪”了这些较高的高度。

### 7.3 The Wave Spectrum

波谱仪记录的波通常由许多不同频率、振幅、相位的分量组成：

$$
\eta(t)=\sum_{n=0}^\infin a_n\cos(\sigma_n t-\epsilon_n)\tag{7.22}
$$

![图 7.2](/media/wwm-figure7-2.png)

如果绘制振幅与频率的关系图，就会得到振幅谱。然而，更常用的是能谱。这两个谱都是线谱或离散谱，因为每个频率分量都是离散的。另一方面，能量密度谱更流行，因为曲线下的面积是波场中总能量的度量。在自然界中，频谱更有可能由连续的频率范围组成

$$
\eta(t)=Re\left\{\int_{0}^{\infin}a(\sigma)e^{i[\sigma t-\epsilon(\sigma)]}d\sigma\right\}\tag{7.23}
$$

其中 $a(\sigma)d\sigma$ 是每个波的振幅，$a(\sigma)$ 可能称为振幅密度函数。这些频谱的示例如图 7.2a 所示。频谱的形状随海洋类型以及宽带还是窄带而变化（图 7.2b）

## 8 Wave Forces

稍后的讨论将把波浪力描述为由惯性和拖曳力分量组成。在结构相对于波长较大的情况下，尾流效应并不重要；惯性力占主导地位，并且存在精确的计算方法。对于较小的物体，尾流对拖曳力和惯性力分量都起主导作用，物体的粗糙度特征也很重要。对于后一种情况，没有可靠的分析方法可用，实验结果提供了主要的设计依据。

### 8.2 Potential Flow Approach

对圆柱体理想流动的处理将为随后的波浪力讨论提供一个框架。如果为了方便起见，我们考虑远离自由表面的一段垂直桩，那么为了获得波浪力的第一个近似值，我们使用势流对桩周围的压力分布进行积分。对于圆形桩，使用水平面内的极坐标 $(r,\theta,z)$ 比较方便。在该系统中，三维拉普拉斯方程为

$$
\nabla^2\phi=\frac{\partial^2\phi}{\partial r^2}+\frac{1}{r}\frac{\partial\phi}{\partial r}+\frac{1}{r^2}\frac{\partial^2\phi}{\partial\theta^2}+\frac{\partial^2\phi}{\partial z^2}=0\tag{8.1}
$$

$$
u_r=-\frac{\partial\phi}{\partial r},\;\;\;\;
u_\theta=-\frac{1}{r}\frac{\partial\phi}{\partial\theta},\;\;\;\;
u_z=-\frac{\partial\phi}{\partial z}\tag{8.2}
$$

在竖直方向上均匀可解得：

$$
\phi(r,\theta)=U(t)r\left(1+\frac{a^2}{r^2}\right)\cos\theta\tag{8.3}
$$

接下来使用伯努利方程，**看书上的推导得到**：

$$
p(a,\theta)-p(l,0)=\rho\left[\frac{U^2(t)}{2}(1-4\sin^2\theta)+2a\frac{dU}{dt}\cos\theta-l\frac{dU}{dt}\right]\tag{8.7}
$$

压力项由两个不同的贡献引起：与 $U^2(t)$ 成比例的**稳定流项**，以及由 $dU(t)/dt$ 引起的**加速度或惯性项**。让我们逐项检查它们

![图 8.1](/media/wwm-figure8-1.png)

#### 8.2.1 Steady Flow Term

正如压力对称性所预期的那样，在理想的稳定流动中，桩上不存在力。然而，这与根据实际流量确定的实际结果相反；这种差异被称为**达朗贝尔悖论**，它让早期的流体动力学家感到困惑。正如前面提到的，造成这一悖论的原因是对势流的不切实际的假设，它排除了边界层和尾流的形成。我们将每单位高度作用在桩上的力写为：

$$
dF_D=C_D(\mathbb{R})\rho D\frac{U^2(t)}{2}=C_D\rho\frac{AU^2(t)}{2}\tag{8.12}
$$

其中 D = 桩直径 = 2a，对于圆柱体，等于 A = 圆柱体的投影面积/单位高程（即 A = 2a）。方程的最后一种形式。 (8.12)适用于二维和三维物体，具有A的规定定义。函数 $C_D$ 称为"**拖曳力系数**"，根据经验，其随雷诺数的变化对于稳定流动是经验上已知的，如图 8.5 所示。对于圆形横截面的光滑圆柱体。在实践中，$C_D$ 通常为单位量级，并且除了雷诺数之外还取决于打桩粗糙度。

![图 8.5](/media/wwm-figure8-5.png)

#### 8.2.2 Unsteady Flow

检查压力势流表达式中的剩余项 [Eq. (8.7)]，我们对下游方向的力分量进行积分，得到

$$
\begin{aligned}
dF_I&=2\rho\pi a^2\frac{dU}{dt}\qquad(\text{8.14})\\
&=C_M\rho V\frac{dU}{dt}\qquad(\text{8.15})
\end{aligned}
$$

其中 $\pi a^2$ 表示桩单位长度的体积 $V$。其中 $C_M$ 定义为**惯性系数**，在本例中（绕圆柱体的势流），其值为 2.0。因此，即使没有摩擦，流体加速流过圆柱体时也会产生惯性力。惯性力分量的通用形式 [式 (8.15)] 适用于任意形状的二维和三维物体，只是惯性系数会随流动方向而变化。

实际上，惯性系数可以有意义地讨论为两项之和

$$
C_M=1+k_m\tag{8.16}
$$

其中第二项 $k_m$ 称为附加质量，它取决于物体的形状。惯性系数的解释是，加速流体所需的压力梯度会对物体施加所谓的“浮力”，这对应于式 (8.16) 中的单位项。此外，还会产生一个局部压力梯度来加速圆柱体周围的流体。加速圆柱体周围流体所需的力即为附加质量项 $k_m$

对于椭圆截面圆柱体的二维流动，附加质量系数 $k_m$, 可以表示为 (Lamb, 1945)

$$
k_m=\frac{b}{a}\tag{8.22}
$$

![图 8.6](/media/wwm-figure8-6.png)

![椭圆圆柱绕流惯性系数推导](/media/wwm-elliptic-cylinder.jpg)

附加质量系数表示随柱体加速的附加流体质量与柱体排出的流体质量之比。

### 8.3 Forces Due To Real Fluids

#### 8.3.1 The Morison Equition

我们独立地处理了惯性和稳态拖曳力分量。然而，在波场中，这两种力都会发生并随时间连续变化。莫里森等人。 (1950)提出了以下总波浪力公式；它只是拖曳力和惯性力这两个力的总和。下式通常被称为 **“Morison Equition”**

$$
\begin{aligned}
dF&=dF_D+dF_I\\
&=\frac{1}{2}C_D\rho Au|u|+C_M\rho V\frac{dU}{dt}\qquad(\text{8.32})
\end{aligned}
$$

值得注意的是，在等式中，速度项之一的绝对值符号确保拖曳力位于速度方向，速度随着波的通过而改变方向。

#### 8.3.2 Total Force Calculation
积分可得总力。但由于两个系数都随雷诺数改变，所以我们无法直接积分这些方程。然而，如果我们取$C_D$和$C_M$为**常数值**，并使用**线性波动论**，只考虑**局部加速度**项，从圆柱底部积分到**平均自由表面**，从而**近似**总力:

$$
\begin{aligned}
F &= \frac{\rho C_D D H^2 g}{4\sinh 2kh}\left(\frac{2kh+\sinh 2kh}{4}\right)\cos(kx_1-\sigma t)|\cos(kx_1-\sigma t)|\\
&+ C_M\frac{\rho\pi D^2}{4k}\frac{H}{2}\sigma^2\sin(kx_1-\sigma t)\qquad(\text{8.35})\\
&= C_D D n E \cos(kx_1-\sigma t)|\cos(kx_1-\sigma t)|\\
&+ C_M \pi D E\frac{D}{H}\tanh kh \sin(kx_1-\sigma t)\qquad(\text{8.36})
\end{aligned}
$$
总力矩也可求得，见书本。

#### 8.3.3 Methodology for Determining Drag and  Inertia Coefficients
即使运动学被准确预测，这仍有疑问，尤其是如果大波使用小振幅波理论，莫里森方程也只有一个带有两个未知数的方程，即CD和CM，这里有**两种方法**去求得这两个参数：

**第一种**是仅在水波的速度或加速度为零时去计算，这会浪费大量数据。

**第二种**是由Dean和Aagaard（1970年）使用，是最小化测量力与预测力之间的均方误差 $\epsilon$ 。为了考虑雷诺数的依赖性，这一过程涉及将数字化数据分类为雷诺数大致相同的组别。对于每个群， $\epsilon$ 相对于未知数 $C_D$ 和 $C_M$ 最小化:
$$
\epsilon^2 = \frac{1}{I}\sum_{i=1}^{I}(F_{mi}-F_{pi})^2\tag{8.40}
$$
其中小写下标rn和p表示测量和预测的力，I是该数据组的数据点总数。

最小化过程得到两个未知数中的两个方程，即：
$$
\begin{aligned}
\frac{\partial \epsilon^2}{\partial C_D} &= \frac{2}{I}\sum_{i=1}^{I}(F_{mi}-F_{pi})\frac{\partial F_{pi}}{\partial C_D}=0\\
\frac{\partial \epsilon^2}{\partial C_M} &= \frac{2}{I}\sum_{i=1}^{I}(F_{mi}-F_{pi})\frac{\partial F_{pi}}{\partial C_M}=0\qquad(\text{8.41})
\end{aligned}
$$
接下来的具体操作见书本，简而言之就是构造出了一个关于 $C_D$ 和 $C_M$ 的椭圆方程。

#### 8.3.5 拖曳力与惯性力分量的相对重要性
对于桩上的波力，我们知道最大速度发生在水柱的上部。作为一个合理的估计，我们来考察 z = 0 时的比值。
$$
\frac{(dF_I)_{max}}{(dF_D)_{max}}=\frac{(\rho C_M V\frac{\partial u}{\partial t})_{max}}{(\frac{C_D}{2}\rho Au|u|)_{max}}=\frac{(C_M\pi D\frac{\partial u}{\partial t})_{max}}{(C_D2u^2)_{max}}\tag{8.54}
$$
对于小振幅波，惯性力的最大值发生在静水穿越处，其中 $du/dt$ 为最大值。最大拖曳力发生在波峰处。如果我们代入第4章中的这些值（z = 0）:
$$
\begin{aligned}
(\frac{\partial u}{\partial t})_{max} &= \frac{H}{2}\sigma^2\coth kh\qquad(\text{8.55})\\
(u^2)_{max} &= (\frac{H}{2})^2\sigma^2\coth^2 kh\qquad(\text{8.56})
\end{aligned}
$$
得到：
$$
\frac{(dF_I)_{max}}{(dF_D)_{max}}=\frac{C_M\pi D}{C_D H}\tanh kh\tag{8.57}
$$
在深水中，这一比例为：
$$
\frac{(dF_I)_{max}}{(dF_D)_{max}}=\frac{C_M\pi D}{C_D H}\tag{8.58}
$$
在浅水中，这一比例为：
$$
\frac{(dF_I)_{max}}{(dF_D)_{max}}=\frac{C_M\pi D(kh)}{C_D H}\tag{8.59}
$$
两个水动力学系数量级一致，因此 $D/H$ 比值对决定惯性力的重要性具有重要性。对于直径远大于入射波高的大型结构，在深水中惯性力占主导;在较浅的水域，当 $kh$ 变小时，惯性力的重要性降低。为了确定哪种力占主导，我们将确定两力相等的曲线。将方程（8.57）等于1，我们得到：
$$
\frac{H}{D}=\frac{C_M\pi}{C_D}\tanh kh\tag{8.60}
$$
该曲线如图8.13所示，$CD/CM= 0.5$。对于曲线以上的 $H/D$ 比值，拖曳力占主导。注意，在浅水区，阻力力通常主导于惯性力。

![图 8.13](/media/wwm-figure8-13.png)
