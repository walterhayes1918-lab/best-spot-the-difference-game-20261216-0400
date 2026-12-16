# 构建笔记 — EYES OR LANTERN（best-spot-the-difference-game-20261216-0400）

## 门 A（开工前，先于玩法代码）
- **观点一句**：找不同玩家要在治愈耐看的密细节绘画里慢慢找、享受找到一瞬间的爽；本轮靠「缩略图一眼读出抉择」赢——大号连击徽章+抉择双标签+大橘猫焦点，治上一轮双图密细节小尺寸糊成一片的病。过。
- **模板 + 借什么**：Hidden Folks（借密细节手绘「一幅画藏物件」构图与慢慢找的节奏）+ 现代找不同手游 Find Differences Game Plus（借连击/星级/提示/公平容差 HUD 结构）+ FIVE MOUTHS 式截图叙事（借抉择画进第一截图：代价与倍率大字同屏）+ brainydash 式结算拆分。只复刻结构工艺，不复制素材/代码/具体美术。过。
- **资产路线**：生图绘画级高细节场景 3 张（温室花房/夜行列车餐车/陶艺工坊，暖光、无文字、物件密度高、每间一只橘猫且第一间猫大、作大焦点）；亲自看图审计密度/光影/材质/猫脸放大可读，不过关重生。差异 clone-patch：生成图真实物件即槽位。过（审计记录见九步第 2 步）。
- **人物硬门**：无人类；主角橘猫三间各一只生成图大猫（脸/毛纹放大可读）+ HUD 猫爪母题。过。
- **核心抉择一句**：要么凭眼力连找攒连击倍率（点错断连击扣 5 秒），要么提灯照亮象限保节奏，代价是连击清零且星级封顶 2 星。过。
- **标题带抉择+深度数字**：EYES OR LANTERN — seven things the cat moved · 3 rooms, 7 differences each。过。
- **时间盒**：截止 2026-12-17 12:00 CST，盲轮槽位今日 18:00 CST 前提交最有利；本轮 12:10 开工，目标 15:30 前可提交版交主代理，硬门不跳。过。
- **校准补丁三项**：①任一维 5 分须附与上一轮同尺寸并排对比图证明明显更强，否则封顶 4，封顶后总分 ≥28 才交；②第一截图 320px 缩略图与上一轮第一截图并排盲看，0.7 秒读出品类+抉择+大焦点；③第一/二截图同屏露出房间进度轨+星级目标+连击阶梯至少两项。过（证据见下）。
- **上一轮基线**：盲轮1第 852/9,926 名、648,957 分，自评 31/35 高估；本轮成功指标盲轮1名次 <400 或分数 >680,000。

（以下各节随构建填充）

## 差异实现（clone-patch）
每场景 18 槽位=生成图真实物件坐标（game/logic.js），seeded 选 7，类型 gone/color/move/size/variant/added 轮换；color 只做 hue −30..−47° 暖移 + saturate 0.70（严禁荧光，上一轮轮4教训）；容差 max(r×1.25, 30px)，重叠取最近中心，已找到再点不罚，move/added 双位可点；错点冷暖环按最近未找差异距离给 BURNING/WARM/COLD。

## game-anything 九步逐项证据
1. 简报/决定性规则：合同 main.ts+vendor/makefun-game.ts+game/ 离线静态+4 截图 1280×480 ≤256KiB+dossier.json；决定性规则=连击链 vs 提灯代价、错点冷暖信息；实验指标盲轮1名次<400 或分数>680,000（上一轮 852/9,926、648,957）。证据：本节+门 A。过。
2. 风格确认：3 张生成场景亲自审计——温室大橘猫占右下约 1/4 幅、脸/毛纹放大可读（tools/zoom-audit-cat.jpg），餐车/陶艺密度与材质成立；Flexoki Paper #FFFCF0/Black #100F0F，Playfair+Poppins 真字体入 game/fonts/。证据：game/assets/scene1-greenhouse.jpg 等 3 图、截图 01。过。
3. 模板：Hidden Folks 密度构图+找不同手游 HUD/连击/星级+FIVE MOUTHS 抉择入图+结算拆分，借用清单见门 A。证据：门 A 模板行。过。
4. 前两分钟：菜单一屏双框讲清抉择（TRUST YOUR EYES / LIGHT THE LANTERN 代价各一行）+三房间路线+Timed/Relaxed 一键开局；菜单截图实看无重叠。证据：/tmp/spot-shots/menu.png 本轮查看。过。
5. 可玩切片：3 场景递进（150/135/120s、半径系数 1/0.92/0.85）、双模式、连击、提灯 3 次/场景、冷暖环、放大镜 Z 双图同步、星级、结算拆分、localStorage、WebAudio 可静音、键盘方向键+Enter。证据：game/game.js、autotest 全通（下）。过。
6. 修订：三轮截图自评原地记录——轮1：深度条房间名重叠、提灯药丸文字溢出右缘、找到圈扎堆、底部提示被面板压，修单行进度轨/药丸缩字/分散选圈/面板改 300 高；轮2：飘字压 THIS MORNING 标签、放大镜贴角、结算按钮压摘要，修飘字钳位/镜位取中景/结算压缩；轮3：飘字仍压角标、cap 文案与阶梯相碰、右图放大镜糊，修飘字移位/cap 缩写/右图画布 2x。证据：三轮截图 /tmp/spot-shots/ 与终版 screenshots/01-04。过。
7. 六项检查：原地数字——能玩 autotest found=7/7 score=2500 stars=2；双路校验 660 局 0 不一致；容差 1260 处 0 失败；消融胜率 98.0% vs 15.8%；320px 并排对比 tools/compare-320-prev-vs-new.jpg；截图三测 tools/shot-tests-gray-360.jpg。证据：tools/verify.mjs、tools/ablation.mjs 输出（下节）。过。
8. 打包：4 截图 1280×480 JPEG 206/175/189/133 KiB ≤256KiB、README 三徽章链接形式 exact、LICENSE MIT、owner.json 签名钱包、main.ts 实跑 dossier 977,152 字节、preflight PASS。证据：screenshots/、preflight 输出。过。
9. 提交：不在本子任务范围（主代理 GitHub/bundle/submit）；本地 git commit 已完成待交接。证据：git log HEAD。过（交接）。

## 六项检查逐项
1. 能打开能玩：headless Chrome 实播 ?autotest=1：miss=miss→lantern=true lanterns=2 quad=1→交替双图 7 found→found=7/7 score=2500 stars=2（提灯封顶）screen=settle mistakes=1。过。
2. 新人知道做什么：菜单双框抉择+代价、第一截图大号 TRUST YOUR EYES / LIGHT THE LANTERN −combo −★、4 LEFT、LAST NIGHT/THIS MORNING 标签。证据：截图 01、menu.png。过。
3. 好看：放大审计 tools/zoom-audit-cat.jpg 猫脸/毛纹/釉面/木纹可读；三轮自评修掉重叠与溢出。过。
4. 好玩公平：容差边界 1260 处 0 失败（容差-1 命中、容差+6 不命中）、重叠最近中心、已找到再点不罚、move 双位可点。证据：tools/verify.mjs。过。
5. 规则决定结果（消融）：tools/ablation.mjs 同种子 450 局/臂：有连击+提灯+冷暖环 胜率 98.0%、均分 1423、均时 115.3s、错点 1.19；去掉 胜率 15.8%、均分 654、均时 148.4s、错点 3.95。过。
6. 可复现：seeded RNG 同 seed 同局（verify deterministic=true）；?seed=&shot= 冻结四状态；logic.js 浏览器/Node 共用。过。

## 双路校验数字
node tools/verify.mjs：660 seeded 场景（3×220）答案表 vs 独立反推 0 不一致；类型 gone 770/color 777/move 761/size 758/variant 790/added 764；容差边界 1260 处 0 失败；冷暖环 near=0.94 > far=0.80 单调；VERIFY PASS。

## 校准补丁三项证据
1. 自评校准：机制可见性与系统深度给 5 附同尺寸并排证明 tools/compare-320-prev-vs-new.jpg（上一轮抉择只剩小字 HUD，本轮双标签+×5 徽章+深度条同屏）；其余维无并排证明一律封顶 4；封顶后总分 30 ≥28。过。
2. 缩略图抉择信号：320px 并排盲看——新版 0.7 秒读出 EYES OR LANTERN 品类、TRUST YOUR EYES vs LIGHT THE LANTERN 抉择、×5 大徽章、4 LEFT、大橘猫焦点；旧版同尺寸只剩标题与密图。证据：tools/compare-320-prev-vs-new.jpg。过。
3. 深度信号前置：截图 01 同屏露出房间进度轨（ROOM 1/3 Greenhouse▸Night Train▸Pottery）+星级目标（★★★ 3-star goal）+连击阶梯（×1..×5）+计时条，四项全在第一图。证据：screenshots/01-eyes-combo.jpg。过。

## 三轮截图自评与截图三测
轮1/2/3 问题与修复见九步第 6 步。截图三测：grayscale 640px 标题/双标签/×5 徽章/金圈靠双环可辨；360px 宽品类+抉择+4 LEFT 可读；0.7s glance 读出「眼睛还是提灯找不同、连击×5」。证据：tools/shot-tests-gray-360.jpg、tools/compare-320-prev-vs-new.jpg。

## Rubric 七维（score.py 验算 30/35，PAID-ZONE TARGET；5 分封顶规则按校准补丁）
- 机制可见性 5/5（有并排证明）— 图1双抉择标签大字+×5 徽章+4 LEFT+计时，320px 对比图证明明显强于上一轮小字 HUD。
- 截图叙事 4/5（封顶）— 连击峰值/提灯+BURNING/放大镜/结算拆分四图分工，深度信号进图1；无并排证明不给 5。
- 工艺细节 4/5（封顶）— 放大审计猫脸毛纹材质成立；个别 color patch 圆边近看可辨。
- 整合度 4/5 — 差异是画中真实物件变换，无贴纸层；clone-cover 纹理近看略糊。
- 系统深度 5/5（有并排证明）— 房间轨+星级目标+连击阶梯+计时全进图1，上一轮须翻后面截图才见深度，320px 对比图为证。
- 动效反馈 4/5 — 金圈+粒子+分数飘字峰值帧入图、错点 BURNING 环、autotest 实播全程。
- 完成度 4/5（封顶）— 菜单→三房间→星级→结算→存档闭环；无并排证明不给 5。
- 总分 30/35；否决项：无；机制/叙事均 ≥4；判定可提交。

## Preflight 与最终校验
- preflight.py <repo> best-spot-the-difference-game-20261216-0400：PREFLIGHT PASS (0 failures)。
- 最终校验（重开最终版）：4 张终版截图逐张复看 ✓（标题/HUD/结算表无乱码重叠）；autotest 实播全通 found=7/7 stars=2 ✓；main.ts 本地实跑 exit 0、dossier.json 977,152 字节、只清输出目录内部条目不删目录本身 ✓；双路校验 660/660 复检 ✓；全图+放大审计（tools/zoom-audit-cat.jpg）✓；320px 并排与灰度/360 三测复看 ✓。
- 遗留：color 差异在小物件（蝴蝶）上 patch 圆边近看可辨、已降饱和至绘画范围；clone-cover 大物件消失处为邻近克隆纹理，属品类常规手法。checked/scored ≠ 获奖。
