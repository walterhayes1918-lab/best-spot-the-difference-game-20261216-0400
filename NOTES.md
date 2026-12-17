# 构建笔记 — EYES OR LANTERN 六房版（best-spot-the-difference-game-20261216-0400，v2 改进版）

单变量实验：真实扩量。现作品 3 房 21 处盲轮1第 3,374/9,261 名、540,849 分，未达指标
（<400 名或 >680,000），比上一轮 648,957 倒退 108,108；上一轮付费线 734,395、第一名
907,132，付费区规模下限实查 120 处。本版合并本轮温室/夜行列车/陶艺与上一轮自有
书店/市场/面包房，6 房 × 7 处 = 42 处，机制（连击 vs 提灯代价、冷暖环、放大镜、
星级封顶）保持可比；构图按回溯盲评教训收干净：抉择双键大而少、无小字行堆叠。
无新生成图片；旧资产原提示词已丢失，如实记缺失、不补假账、不声称提示词账本通过。

## 门 A（开工前）
- **观点一句**：找不同玩家要在治愈耐看的密细节绘画里享受找到一瞬间的爽；本版靠
  「真实 6 房 42 处 + 第一截图一眼读出抉择与代价」赢，治 21 处单薄与 HUD 堆叠两病。过。
- **模板 + 借什么**：Hidden Folks 密细节构图、现代找不同手游连击/星级/提示结构、
  FIVE MOUTHS 式抉择入图（代价与倍率大字同屏）。只复刻结构工艺，不复制素材/代码。过。
- **资产路线**：复用两轮自有生成绘画 6 张（温室/书店/夜行列车/市场/陶艺/面包房），
  坐标槽位复用两轮真实物件坐标并重新审计（见公平性审计）；无新图，故无新提示词账本，
  旧图原提示词缺失如实记录。过。
- **人物硬门**：无人类；橘猫为每间焦点（温室大猫占右下约 1/4 幅），且猫不进差异池。过。
- **核心抉择一句**：要么凭眼力连找攒连击 ×5（点错断连击扣 5 秒），要么提灯照亮
  四分之一房间，代价是连击清零且星级封顶 ★★。过。
- **标题带抉择+深度数字**：EYES OR LANTERN — 6 rooms, 42 differences。过。
- **时间盒**：悬赏 2026-12-17 12:00 CST 截止；本版 07:45 开工，目标 10:15 前交主代理
  验收盲评，过门才提交（目标 11:00 前）。过。
- **竞争水位**：第一名 907,132、付费线 734,395、付费区规模下限 120 处；我方 42 处
  仍只有下限的 35%，深度封顶 3（content_scale_check 实跑见下）。过（差距如实）。

## 差异实现（clone-patch，公平性审计后）
每场景槽位=生成图真实物件坐标（game/logic.js，102 个槽位）；审计剔除 15 个后池内
87 个，每房 seeded 选 7、间距贪心分散，类型 gone/colour/moved/resized/flipped
（上一轮 added=粘贴复制件属贴纸痕迹，本版淘汰）。colour 只做 hue −24..−37° 暖移 +
saturate 0.62、patch 收紧至 0.94R；容差 max(r×1.3, 30px)，重叠取最近中心，
已找到再点不罚，moved 双位可点；错点冷暖环 BURNING/WARM/COOL/COLD。

### 公平性审计（node tools/audit.mjs，面板 621×318 实际尺寸）
- Greenhouse：槽位 18，池 17，patch 半径 20–31px；剔除 butterfly（tiny，16px）。
  类型资格 gone 16/17、colour 14/17、moved 15/17、resized 17/17、flipped 17/17。
- Bookshop：槽位 16，池 11，半径 19–26px；剔除 sleeping cat（cat，39px）、
  bunting flag（crop，20px）、lavender jar（crop，21px）、cactus pot（edge，21px）、
  book stack（edge，25px）。资格 gone 11/11、colour 10/11、moved 10/11、
  resized 11/11、flipped 10/11（审计脚本输出，翻转弱项限制后 flipped 资格再降）。
- Night Train：槽位 18，池 17，半径 20–32px；剔除 candle（tiny，14px）。
  资格 gone 16/17、colour 14/17、moved 11/17、resized 17/17、flipped 17/17。
- Market：槽位 16，池 13，半径 20–36px；剔除 market cat（cat，31px）、
  butterfly（tiny，17px）、ground lemons（crop，25px）。
  资格 gone 9/13、colour 12/13、moved 6/13、resized 13/13、flipped 13/13。
- Pottery：槽位 18，池 17，半径 20–29px；剔除 shelf mug（tiny，16px）。
  资格 gone 17/17、colour 15/17、moved 12/17、resized 17/17、flipped 17/17。
- Bakery：槽位 16，池 12，半径 21–31px；剔除 flour-sack cat（cat，35px）、
  copper lamp（crop，22px）、croissant plate（crop，27px）、bunting flag（crop，20px）。
  资格 gone 11/12、colour 12/12、moved 9/12、resized 12/12、flipped 12/12。
- 合计：102 槽位，池 87，剔除 15（tiny 4、cat 3、edge 2、crop 6），
  6 房 × 7 = 42 处/轮。42 处夜/晨裁切对照 tools/fairness-crops.jpg 逐处看过：
  轮4 据此再收紧——对称物（lamp/lavender/candle/clock/bunting）禁 flipped、
  sailboat 禁 gone（桅杆残片）、半径 >0.052 禁 colour（大面包篮变色泄题）。

## game-anything 九步逐项证据
1. 简报/决定性规则：合同 main.ts+vendor/makefun-game.ts+game/ 离线静态+4 截图
   1280×480 ≤256KiB+dossier.json；决定性规则=连击链 vs 提灯代价、错点冷暖信息；
   实验指标与水位见门 A（现作品 3,374/9,261、540,849；付费线 734,395）。证据：本节+门 A。过。
2. 风格确认：6 张自有绘画复用，Flexoki Paper #FFFCF0/Black #100F0F、Playfair+Poppins
   真字体入 game/fonts/；第一截图大橘猫焦点+双抉择键+六房轨。证据：game/assets/ 6 图、
   screenshots/01-eyes-combo.jpg、tools/compare-320-prev-vs-new.jpg。过。
3. 模板：Hidden Folks 密度+手游 HUD/连击/星级+FIVE MOUTHS 抉择入图，借用清单见门 A。过。
4. 前两分钟：菜单一屏双框讲清抉择与代价+六房卡（各 7 differences）+Timed/Relaxed
   一键开局；菜单截图实看无重叠（/tmp/spotv2/r1-menu.png，本轮查看）。过。
5. 可玩切片：6 房递进（150/145/140/135/130/125s、半径系数 1→0.85）、双模式、连击、
   提灯 3 次/房、冷暖环、放大镜 Z 双图同步、星级、房间轨进度+返回+重进、localStorage
   存档、结算拆分、WebAudio 可静音、键盘方向键+Enter。证据：game/game.js、autotest 全通。过。
6. 修订：四轮截图自评原地记录——轮1：三条飘字同框、边缘飘字被裁、变色偏饱和、
   未得星像已得、放大镜目标差异不明显、结算卡过宽；轮2：提灯图错点误中真差异致
   BURNING 环消失、兰花变色仍偏紫、放大镜对准消失贴片显糊；轮3：missNear 先用
   hitTest/warmth 验证再点、hue 收窄至 −24..−37°、放大镜改陶艺变色花瓶；
   轮4：42 处裁切审计收紧 flipped/gone/colour 资格（见审计节）。证据：/tmp/spotv2/r1–r4
   四轮截图与终版 screenshots/01–04。过。
7. 六项检查：原地数字——autotest 12 项全 ok、tour-42 ok；双路校验 1320 房 0 不一致；
   容差 1260 处 0 失败；消融全开胜率 85.0% vs 全关 0.2%；320px 并排
   tools/compare-320-prev-vs-new.jpg；三测 tools/shot-tests-gray-360.jpg。过。
8. 打包：4 截图 1280×480 JPEG 231/174/206/77 KiB ≤256KiB、README 三徽章链接形式 exact、
   LICENSE MIT、owner.json 沿用现仓库、main.ts 实跑 dossier.json 1,001,742 字节、
   preflight PASS。证据：screenshots/、preflight 输出。过。
9. 提交：不在本子任务范围（主代理验收、盲评、过门后 bundle/submit）；本地 git commit
   已完成待交接，不 push、不动现作品目录。证据：git log HEAD（汇报附）。过（交接）。

## 六项检查逐项
1. 能打开能玩：headless Chrome ?autotest=1 自玩全程：miss→lantern（×3→×2、连击清零）
   →温室 7/7 星级封顶 ≤2→进度存档→进书店找 3→回菜单→重进重置且星级保留→其余五房
   全通→tour-complete、tour-42、settle-open 全 ok，星级 2,3,3,3,3,3。过。
2. 新人知道做什么：菜单双框抉择+代价；第一截图 TRUST YOUR EYES ×4 / LIGHT THE
   LANTERN「combo gone, stars capped at ★★」、倒计时 1:47、3/7 FOUND、六房轨。
   证据：screenshots/01。过。
3. 好看：42 处裁切对照逐处审计（tools/fairness-crops.jpg）；四轮自评修掉堆叠与泄题；
   猫脸/毛纹/釉面/木纹放大可读。过。
4. 好玩公平：容差边界 1260 处 0 失败（容差−1 命中、容差+6 不命中）、重叠最近中心、
   已找到再点不罚、moved 双位可点、冷暖单调 0 失败、提灯星级封顶 0 失败。
   证据：tools/verify.mjs。过。
5. 规则决定结果（消融）：tools/ablation.mjs 同种子 600 轮/臂、模拟搜索者模型写明在
   脚本头：全开 胜率 85.0%、均分 7141、星 6.2/18、错点 48.0、600s；关连击 均分 4631
   （−35%，胜率不变——连击只管分数）；关提灯胜率 16.5%、错点 58.9；关冷暖环胜率
   为 19.0%、错点 59.2；全关胜率 0.2%、均分 2579、错点 76.8。判定：过。
6. 可复现：seeded RNG 同 seed 同局（verify deterministic=true）；?seed=&shot=
   combo|lantern|lens|settle 冻结四状态、?room=0..5 跳任意房、?autotest=1 自玩；
   logic.js 浏览器/Node 共用。过。

## 双路校验数字
node tools/verify.mjs：1320 seeded 房（6 场景×220）答案表 vs 独立逐槽反推 0 不一致；
类型 flipped 1807/gone 1888/colour 1843/moved 1722/resized 1980；容差边界 1260 处
0 失败；冷暖单调 0 失败；提灯星级封顶 0 失败；VERIFY PASS。

## 截图三测与 320px 盲看自检
tools/compare-320-prev-vs-new.jpg：320px 并排——新版读出 EYES OR LANTERN、双抉择键、
×4 徽章、1:47、6 ROOMS·42、六房轨与大橘猫；旧版同尺寸小字堆叠、抉择靠小标签。
tools/shot-tests-gray-360.jpg：灰度 640px 标题/双键/金圈双环可辨；360px 品类+抉择+
3/7 可读；0.7s glance 自检读出「眼睛还是提灯找不同、连击 ×4、6 房 42 处」。
注：这是构建者自检，不冒充盲评；盲评由主代理另派低上下文盲评者。

## 校准管线实际运行
- content_scale_check.py --ours 42 --paid-min 120：ratio=35.0%，gap=78，
  depth_cap=3（below half the paid-zone minimum）。深度维封顶 3，已按此打分。
- blind_calibration_check.py：构建者未跑（盲评输入须来自低上下文盲评者，主代理派）；
  本版不声称盲评通过。机制/叙事/整合/深度无 AB/BA，一律不给 5。
- prompt_ledger_check.py：无新生成图片；旧资产原提示词缺失，未建假账，未声称通过。

## Rubric 七维（封顶校准自评，score.py 验算 28/35）
- 机制可见性 4/5（无 AB/BA 封顶）— 图1双抉择键大字+代价一行+×4 徽章+倒计时同屏。
- 截图叙事 4/5（封顶）— 连击峰值（温室）/提灯+BURNING（夜行列车）/放大镜（陶艺）/
  六房结算，四图分工，深度数字图1兑现。
- 工艺细节 4/5（封顶）— 42 处裁切审计+放大看猫脸毛纹材质成立；个别 clone-cover 近看可辨。
- 整合度 4/5（无 AB/BA 封顶）— 差异是画中真实物件变换，added 贴纸型已淘汰；
  gone 覆盖纹理近看略糊。
- 系统深度 3/5（规模封顶）— 42 处为付费下限 120 的 35%，content_scale_check 封顶 3；
  六房轨/星级/结算在图内兑现但量级未到付费区。
- 动效反馈 4/5 — 金圈+粒子+飘字峰值帧入图、BURNING 环、autotest 实播全程 42 处。
- 完成度 5/5（同尺寸并排证明 tools/compare-settle-prev-vs-new.jpg：结算 3 房 21 处→
  6 房 42 处、17/18 星，另有进度存档/返回/重进 autotest 实测）— 菜单→六房→星级→
  结算→存档闭环。
- 总分 28/35；否决项：无；每维 ≥3、机制/叙事 ≥4。判定：可交主代理盲评验收；
  盲评若读不出抉择/代价，机制封顶 3、总分降至 27，届时按门规不覆盖现作品。

## Preflight 与最终校验
- preflight.py <repo> best-spot-the-difference-game-20261216-0400：PREFLIGHT PASS (0 failures)。
- 最终校验（重开最终版）：4 张终版截图逐张全图复看 ✓；图1文字区放大审计
  （/tmp/spotv2/zoom-text.jpg）无乱码/重叠/截断 ✓；autotest 实播 12 项全 ok ✓；
  main.ts 本地实跑 exit 0、dossier.json 1,001,742 字节、只清输出目录内部条目不删
  目录本身 ✓；双路校验 1320/1320 复检 ✓；320px 并排与灰度/360 三测复看 ✓；
  42 处裁切对照复看 ✓。
- 遗留：42 处仍远低于付费区下限 120 处（深度封顶 3 是实情）；colour 在粉色花上
  仍偏 mauve（已收窄）；gone 大物件覆盖纹理近看可辨。checked/scored/盲评名次 ≠ 获奖，
  收益未确认 $0。
