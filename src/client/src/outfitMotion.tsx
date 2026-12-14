// Animated outfit figures (2026-12-12, +33 world-tour sets
// 2026-12-13, +33 adventure sets 2026-12-14): every one of the 165 outfits
// loops a motion that fits the clothes — stage/idol rock out with
// notes, sport runs in place, raincoat hops in puddles, ski carves,
// pajama sways sleepily, yukata/kimono turn gracefully, maid bows…
// Pure CSS transforms + particles over the existing transparent
// outfit art, so it stays light on phones. Amplitudes use cqw units
// (container width) so the same motion scales from the room figure
// down to the wardrobe preview cards.
import type { CSSProperties } from "react";

export type ParticleMode =
  | "rise"
  | "fall"
  | "orbit"
  | "splash"
  | "confetti"
  | "rain"
  | "spray"
  | "drift";

export interface OutfitMotion {
  /** Short zh-TW name of the loop, shown in the wardrobe. */
  label: string;
  glyphs: string[];
  colors: string[];
  particle: ParticleMode;
  aura?: "spotlight" | "sun" | "moon" | "pink" | "gold" | "mint";
}

export const OUTFIT_MOTIONS: Record<string, OutfitMotion> = {
  school: { label: "元氣揮手跳跳", glyphs: ["✦", "♥", "✧"], colors: ["#f5b942", "#f06a8a", "#ffd98a"], particle: "rise", aura: "pink" },
  sport: { label: "原地跑步衝刺", glyphs: ["●", "○", "●"], colors: ["#d8c8b8", "#e8dcc8", "#cbb69e"], particle: "spray" },
  winter: { label: "搓手哈氣取暖", glyphs: ["○", "◦", "○"], colors: ["#ffffff", "#eaf4ff", "#ffffff"], particle: "rise", aura: "mint" },
  autumn: { label: "踩落葉散步", glyphs: ["❀", "●", "❀"], colors: ["#e8833a", "#d95f43", "#e8a33d"], particle: "fall" },
  yukata: { label: "祭典優雅轉圈", glyphs: ["✦", "❀", "✧"], colors: ["#ffd98a", "#f7a8c4", "#fff3b0"], particle: "orbit", aura: "pink" },
  punk: { label: "抱吉他甩頭搖滾", glyphs: ["♪", "♫", "♪"], colors: ["#e5484d", "#5b3a2e", "#f06a8a"], particle: "rise" },
  kimono: { label: "摺扇優雅轉身", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#e8c86a", "#fbd3e0"], particle: "fall", aura: "gold" },
  stage: { label: "舞台彈吉他搖擺", glyphs: ["♪", "♫", "✦"], colors: ["#e5484d", "#f5b942", "#f06a8a"], particle: "rise", aura: "spotlight" },
  raincoat: { label: "撐傘踩水花跳", glyphs: [""], colors: ["#7cc4e8"], particle: "splash" },
  spring: { label: "碎花裙轉圈圈", glyphs: ["❀", "✿", "❀"], colors: ["#f7a8c4", "#fbd3e0", "#a8d8a8"], particle: "fall", aura: "pink" },
  pajama: { label: "抱枕打哈欠搖晃", glyphs: ["Z", "z", "✦"], colors: ["#7c6bb0", "#9a8ac8", "#ffd98a"], particle: "rise", aura: "moon" },
  korean: { label: "清新小碎步", glyphs: ["♥", "✧", "♥"], colors: ["#f06a8a", "#f5b942", "#f7a8c4"], particle: "rise" },
  beach: { label: "海風吹髮扇扇子", glyphs: ["〜", "✦", "●"], colors: ["#7cc4e8", "#ffd98a", "#f7a8c4"], particle: "drift", aura: "sun" },
  coat: { label: "圍巾飄飄大步走", glyphs: ["○", "◦", "❄"], colors: ["#ffffff", "#eaf4ff", "#cfe6f7"], particle: "fall" },
  french: { label: "抱麵包輕快跳步", glyphs: ["♪", "✦", "♥"], colors: ["#e8a33d", "#f06a8a", "#f5b942"], particle: "rise" },
  maid: { label: "端托盤鞠躬招呼", glyphs: ["♥", "✧", "♥"], colors: ["#f06a8a", "#ffd98a", "#f7a8c4"], particle: "rise", aura: "pink" },
  starry: { label: "櫃檯忙碌擦桌子", glyphs: ["♪", "✦", "♫"], colors: ["#e5484d", "#f5b942", "#2e7d8c"], particle: "rise" },
  culture: { label: "拿麥克風開唱搖擺", glyphs: ["♪", "♫", "♪"], colors: ["#2e7d8c", "#f06a8a", "#f5b942"], particle: "rise", aura: "spotlight" },
  idol: { label: "偶像舞步轉圈跳", glyphs: ["♥", "✦", "★"], colors: ["#f06a8a", "#ffd98a", "#f7a8c4"], particle: "orbit", aura: "spotlight" },
  qipao: { label: "金繡優雅踏步", glyphs: ["✦", "❀", "✧"], colors: ["#e8c86a", "#f7a8c4", "#ffd98a"], particle: "fall", aura: "gold" },
  christmas: { label: "搖鈴鐺跳聖誕舞", glyphs: ["❄", "✦", "❄"], colors: ["#ffffff", "#ffd98a", "#cfe6f7"], particle: "fall", aura: "mint" },
  hiking: { label: "拄登山杖踏步前進", glyphs: ["●", "❀", "●"], colors: ["#b8a888", "#a8d8a8", "#d8c8a8"], particle: "spray" },
  ski: { label: "雪地左右滑行", glyphs: ["●", "○", "●"], colors: ["#ffffff", "#eaf4ff", "#cfe6f7"], particle: "spray", aura: "mint" },
  halloween: { label: "南瓜蹦跳討糖果", glyphs: ["✦", "●", "✧"], colors: ["#e8833a", "#7c6bb0", "#ffd98a"], particle: "rise", aura: "moon" },
  birthday: { label: "捧蛋糕慶祝撒花", glyphs: [""], colors: ["#f06a8a", "#f5b942", "#7cc4e8", "#22a06b"], particle: "confetti", aura: "gold" },
  denim: { label: "提帆布包輕快跳步", glyphs: ["✦", "♥", "✧"], colors: ["#6f9fd8", "#f06a8a", "#ffd98a"], particle: "rise" },
  hoodie: { label: "戴耳機跟著節奏晃", glyphs: ["♪", "♥", "♪"], colors: ["#f06a8a", "#7cc4e8", "#ffd98a"], particle: "rise" },
  gingham: { label: "提野餐籃轉圈圈", glyphs: ["❀", "✿", "❀"], colors: ["#e5484d", "#a8d8a8", "#fbd3e0"], particle: "fall", aura: "sun" },
  sailor: { label: "敬禮元氣跳跳", glyphs: ["✦", "♥", "✧"], colors: ["#2e4a7a", "#e5484d", "#ffd98a"], particle: "rise" },
  trench: { label: "風衣飄飄大步走", glyphs: ["○", "❀", "○"], colors: ["#c8a878", "#e8833a", "#ffffff"], particle: "fall" },
  overalls: { label: "蹦蹦跳跳喝果汁", glyphs: ["✦", "●", "✧"], colors: ["#e8a33d", "#f06a8a", "#a8d8a8"], particle: "rise" },
  floral_long: { label: "長裙飄飄優雅轉身", glyphs: ["❀", "✿", "❀"], colors: ["#7cc4a8", "#f7a8c4", "#fff3b0"], particle: "fall", aura: "pink" },
  turtleneck: { label: "捧熱飲輕輕搖晃", glyphs: ["○", "◦", "♥"], colors: ["#ffffff", "#eaf4ff", "#f7a8c4"], particle: "rise", aura: "mint" },
  shorts_summer: { label: "拿冰棒蹦跳消暑", glyphs: ["✦", "●", "〜"], colors: ["#ffd98a", "#7cc4e8", "#f7a8c4"], particle: "drift", aura: "sun" },
  hanbok: { label: "提裙優雅轉圈", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#7cc4a8", "#ffd98a"], particle: "fall", aura: "pink" },
  thai: { label: "雙手合十優雅行禮", glyphs: ["❀", "✦", "❀"], colors: ["#e8c86a", "#f7a8c4", "#ffffff"], particle: "fall", aura: "gold" },
  india: { label: "捧油燈優雅踏步", glyphs: ["✦", "❀", "✧"], colors: ["#2e8c7a", "#e8c86a", "#ffd98a"], particle: "orbit", aura: "gold" },
  mexico: { label: "搖沙鈴熱情跳舞", glyphs: ["❀", "♪", "❀"], colors: ["#e5484d", "#e8a33d", "#22a06b"], particle: "rise", aura: "sun" },
  british: { label: "抱書輕快踏步", glyphs: ["✦", "♥", "✧"], colors: ["#2e4a7a", "#e5484d", "#ffd98a"], particle: "rise" },
  italy: { label: "舉面具優雅轉身", glyphs: ["✦", "❀", "✧"], colors: ["#e5484d", "#e8c86a", "#7c6bb0"], particle: "orbit", aura: "gold" },
  spain: { label: "揮扇熱情舞步", glyphs: ["❀", "♪", "✦"], colors: ["#e5484d", "#ffd98a", "#f7a8c4"], particle: "rise", aura: "sun" },
  dutch: { label: "木鞋踏踏抱鬱金香", glyphs: ["❀", "✿", "❀"], colors: ["#e5484d", "#ffd98a", "#f7a8c4"], particle: "fall" },
  egypt: { label: "捧卷軸神秘踏步", glyphs: ["✦", "☀", "✧"], colors: ["#e8c86a", "#ffd98a", "#7cc4e8"], particle: "orbit", aura: "gold" },
  greek: { label: "抱里拉琴輕盈轉身", glyphs: ["❀", "✦", "❀"], colors: ["#ffffff", "#e8c86a", "#a8d8a8"], particle: "fall", aura: "gold" },
  nordic: { label: "提燈籠雪地踏步", glyphs: ["❄", "○", "❄"], colors: ["#ffffff", "#cfe6f7", "#ffd98a"], particle: "fall", aura: "mint" },
  hawaii: { label: "彈烏克麗麗搖擺", glyphs: ["❀", "♪", "❀"], colors: ["#f06a8a", "#ffd98a", "#22a06b"], particle: "drift", aura: "sun" },
  vietnam: { label: "拿斗笠優雅踏步", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#ffffff", "#ffd98a"], particle: "fall", aura: "pink" },
  hanfu: { label: "揮團扇優雅轉身", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#e8c86a", "#fbd3e0"], particle: "fall", aura: "gold" },
  miko: { label: "揮御幣祈福搖鈴", glyphs: ["✦", "❀", "✧"], colors: ["#e5484d", "#ffffff", "#ffd98a"], particle: "rise", aura: "pink" },
  nurse: { label: "拿病歷板溫柔點頭", glyphs: ["♥", "✧", "♥"], colors: ["#f7a8c4", "#ffffff", "#7cc4e8"], particle: "rise", aura: "pink" },
  chef: { label: "端蛋糕開心跳步", glyphs: ["✦", "♥", "✧"], colors: ["#ffffff", "#f7a8c4", "#ffd98a"], particle: "rise" },
  astronaut: { label: "無重力漂浮揮手", glyphs: ["✦", "★", "✧"], colors: ["#ffd98a", "#7cc4e8", "#f7a8c4"], particle: "orbit", aura: "moon" },
  firefighter: { label: "扛水槍帥氣踏步", glyphs: ["●", "✦", "●"], colors: ["#e8a33d", "#7cc4e8", "#e5484d"], particle: "spray" },
  police: { label: "敬禮帥氣踏步", glyphs: ["✦", "★", "✧"], colors: ["#2e4a7a", "#ffd98a", "#7cc4e8"], particle: "rise" },
  mail: { label: "背郵包送信跳步", glyphs: ["✉", "♥", "✉"], colors: ["#7cc4e8", "#f7a8c4", "#ffd98a"], particle: "rise" },
  painter: { label: "揮畫筆開心轉圈", glyphs: ["✦", "●", "✧"], colors: ["#e5484d", "#e8a33d", "#7cc4e8"], particle: "orbit" },
  scientist: { label: "搖試管驚喜跳跳", glyphs: ["○", "✦", "○"], colors: ["#7cc4e8", "#a8d8a8", "#f7a8c4"], particle: "rise", aura: "mint" },
  librarian: { label: "抱書輕輕搖晃", glyphs: ["✦", "❀", "✧"], colors: ["#c8a878", "#a8d8a8", "#ffd98a"], particle: "fall" },
  gardener: { label: "澆水照顧花花", glyphs: ["❀", "●", "❀"], colors: ["#22a06b", "#ffd98a", "#7cc4e8"], particle: "fall", aura: "sun" },
  baker: { label: "端麵包輕快跳步", glyphs: ["✦", "♥", "✧"], colors: ["#e8a33d", "#f7a8c4", "#ffd98a"], particle: "rise" },
  pilot: { label: "舉小飛機飛翔跳", glyphs: ["✦", "☁", "✧"], colors: ["#7cc4e8", "#ffffff", "#ffd98a"], particle: "drift", aura: "mint" },
  conductor_train: { label: "指差確認帥氣站姿", glyphs: ["✦", "★", "✧"], colors: ["#2e7d8c", "#ffd98a", "#7cc4e8"], particle: "rise" },
  idol_star: { label: "偶像舞步星光轉圈", glyphs: ["★", "✦", "♥"], colors: ["#ffd98a", "#7cc4e8", "#f7a8c4"], particle: "orbit", aura: "spotlight" },
  classical: { label: "拉小提琴優雅搖擺", glyphs: ["♪", "✦", "♫"], colors: ["#2e8c7a", "#ffd98a", "#f7a8c4"], particle: "rise", aura: "gold" },
  jazz: { label: "吹薩克斯風搖擺", glyphs: ["♪", "♫", "♪"], colors: ["#e8c86a", "#7c6bb0", "#ffd98a"], particle: "rise", aura: "moon" },
  hiphop: { label: "跟著節拍彈跳", glyphs: ["♪", "✦", "♫"], colors: ["#7cc4e8", "#f06a8a", "#ffd98a"], particle: "rise" },
  country: { label: "彈木吉他踏步", glyphs: ["♪", "❀", "♫"], colors: ["#e8a33d", "#a8d8a8", "#ffd98a"], particle: "rise", aura: "sun" },
  enka: { label: "深情演唱優雅轉身", glyphs: ["♪", "❀", "♫"], colors: ["#7c6bb0", "#e8c86a", "#f7a8c4"], particle: "fall", aura: "gold" },
  conductor_music: { label: "揮指揮棒帶領樂團", glyphs: ["♪", "✦", "♫"], colors: ["#5b3a2e", "#ffd98a", "#f7a8c4"], particle: "rise", aura: "spotlight" },
  dj: { label: "刷碟跟著電音跳", glyphs: ["♪", "✦", "♫"], colors: ["#7cc4e8", "#f06a8a", "#a8d8a8"], particle: "rise", aura: "moon" },
  metal: { label: "抱吉他甩頭吶喊", glyphs: ["♪", "⚡", "♫"], colors: ["#e5484d", "#5b3a2e", "#ffd98a"], particle: "rise" },
  acoustic: { label: "輕彈木吉他搖晃", glyphs: ["♪", "❀", "♫"], colors: ["#e8a33d", "#f7a8c4", "#a8d8a8"], particle: "fall", aura: "sun" },
  marching: { label: "吹小號行進踏步", glyphs: ["♪", "★", "♫"], colors: ["#e5484d", "#e8c86a", "#ffd98a"], particle: "rise", aura: "gold" },
  opera: { label: "高歌優雅轉身", glyphs: ["♪", "✦", "♫"], colors: ["#a8324a", "#e8c86a", "#ffd98a"], particle: "orbit", aura: "gold" },
  cheerleader: { label: "揮彩球跳躍應援", glyphs: ["✦", "♥", "★"], colors: ["#e5484d", "#ffffff", "#ffd98a"], particle: "rise", aura: "spotlight" },
  ballet: { label: "踮腳尖優雅旋轉", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#ffffff", "#ffd98a"], particle: "orbit", aura: "pink" },
  judo: { label: "柔道架勢踏步", glyphs: ["✦", "●", "✧"], colors: ["#ffffff", "#5b3a2e", "#ffd98a"], particle: "spray" },
  kendo: { label: "握竹劍專注踏步", glyphs: ["✦", "●", "✧"], colors: ["#2e4a7a", "#ffffff", "#ffd98a"], particle: "spray" },
  kyudo: { label: "拉長弓專注瞄準", glyphs: ["✦", "❀", "✧"], colors: ["#ffffff", "#7c6bb0", "#ffd98a"], particle: "rise", aura: "mint" },
  tennis: { label: "揮拍擊球跳躍", glyphs: ["●", "✦", "●"], colors: ["#a8d8a8", "#ffffff", "#ffd98a"], particle: "spray", aura: "sun" },
  baseball: { label: "投球帥氣踏步", glyphs: ["●", "★", "●"], colors: ["#e5484d", "#ffffff", "#7cc4e8"], particle: "spray" },
  soccer: { label: "盤球射門跳躍", glyphs: ["●", "✦", "●"], colors: ["#22a06b", "#ffffff", "#ffd98a"], particle: "spray" },
  figure_skating: { label: "冰面優雅滑行旋轉", glyphs: ["❄", "✦", "❄"], colors: ["#7cc4e8", "#ffffff", "#f7a8c4"], particle: "fall", aura: "mint" },
  magical_girl: { label: "揮魔杖變身轉圈", glyphs: ["★", "✦", "♥"], colors: ["#f06a8a", "#ffd98a", "#f7a8c4"], particle: "orbit", aura: "spotlight" },
  elf: { label: "森林法杖輕盈漂浮", glyphs: ["❀", "✦", "❀"], colors: ["#22a06b", "#ffd98a", "#a8d8a8"], particle: "orbit", aura: "mint" },
  catmaid: { label: "端茶壺喵喵鞠躬", glyphs: ["♥", "✧", "♥"], colors: ["#f7a8c4", "#ffd98a", "#ffffff"], particle: "rise", aura: "pink" },
  bear: { label: "抱蜂蜜罐搖搖晃晃", glyphs: ["Z", "♥", "z"], colors: ["#c8a878", "#ffd98a", "#f7a8c4"], particle: "rise", aura: "moon" },
  dino: { label: "搖尾巴蹦蹦跳跳", glyphs: ["✦", "●", "✧"], colors: ["#22a06b", "#ffd98a", "#a8d8a8"], particle: "rise" },
  penguin: { label: "企鵝搖擺走路", glyphs: ["❄", "♥", "❄"], colors: ["#7cc4e8", "#ffffff", "#ffd98a"], particle: "fall", aura: "mint" },
  steampunk: { label: "看懷錶齒輪轉圈", glyphs: ["⚙", "✦", "⚙"], colors: ["#c8a878", "#e8c86a", "#7cc4e8"], particle: "orbit", aura: "gold" },
  cyberpunk: { label: "霓虹吉他未來搖滾", glyphs: ["♪", "✦", "♫"], colors: ["#7cc4e8", "#f06a8a", "#a8d8a8"], particle: "rise", aura: "moon" },
  furisode_newyear: { label: "揮羽毛板新年跳跳", glyphs: ["❀", "✦", "❀"], colors: ["#e5484d", "#e8c86a", "#f7a8c4"], particle: "fall", aura: "gold" },
  valentine_choco: { label: "捧巧克力害羞搖晃", glyphs: ["♥", "✧", "♥"], colors: ["#a85a3a", "#f06a8a", "#f7a8c4"], particle: "rise", aura: "pink" },
  easter_bunny: { label: "提彩蛋籃蹦蹦跳", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#a8d8a8", "#ffd98a"], particle: "rise", aura: "pink" },
  dragonboat: { label: "拿粽子划龍舟跳", glyphs: ["❀", "✦", "❀"], colors: ["#22a06b", "#ffd98a", "#e5484d"], particle: "rise", aura: "sun" },
  tanabata: { label: "拿短冊許願轉圈", glyphs: ["★", "✦", "★"], colors: ["#ffd98a", "#7cc4e8", "#f7a8c4"], particle: "orbit", aura: "moon" },
  midautumn: { label: "提燈籠賞月搖晃", glyphs: ["☾", "✦", "★"], colors: ["#ffd98a", "#ffffff", "#f7a8c4"], particle: "orbit", aura: "moon" },
  thanksgiving: { label: "捧南瓜派開心跳步", glyphs: ["❀", "●", "❀"], colors: ["#e8833a", "#e8a33d", "#a85a3a"], particle: "fall", aura: "sun" },
  countdown_gown: { label: "倒數慶祝撒花跳", glyphs: ["", ""], colors: ["#e8c86a", "#f06a8a", "#7cc4e8", "#ffd98a"], particle: "confetti", aura: "gold" },
  swiss_alpine: { label: "吹阿爾卑斯號踏步", glyphs: ["♪", "❀", "♫"], colors: ["#e5484d", "#22a06b", "#ffd98a"], particle: "rise", aura: "sun" },
  iceland_knit: { label: "提燈籠等極光搖晃", glyphs: ["✦", "★", "✧"], colors: ["#7cc4a8", "#7c6bb0", "#ffd98a"], particle: "orbit", aura: "moon" },
  norway_bunad: { label: "抱花束優雅轉圈", glyphs: ["❀", "✦", "❀"], colors: ["#2e4a7a", "#f7a8c4", "#ffffff"], particle: "fall", aura: "mint" },
  prague_folk: { label: "拿煙囪捲輕快跳步", glyphs: ["✦", "♥", "✧"], colors: ["#e8a33d", "#e5484d", "#ffd98a"], particle: "rise" },
  santorini_dress: { label: "捧藍頂教堂轉圈圈", glyphs: ["✦", "❀", "✧"], colors: ["#2e7dc8", "#ffffff", "#ffd98a"], particle: "drift", aura: "sun" },
  barcelona_mosaic: { label: "抱蜥蜴娃娃開心跳", glyphs: ["✦", "●", "✧"], colors: ["#e5484d", "#e8a33d", "#2e8c7a"], particle: "rise" },
  canada_maple: { label: "端鬆餅楓葉飄飄", glyphs: ["❀", "✦", "❀"], colors: ["#e5484d", "#e8833a", "#ffd98a"], particle: "fall" },
  peru_andean: { label: "抱羊駝娃娃搖搖晃", glyphs: ["♥", "✦", "♥"], colors: ["#ffffff", "#e8a33d", "#f7a8c4"], particle: "rise", aura: "sun" },
  rio_carnival: { label: "搖沙鈴森巴熱舞", glyphs: ["❀", "♪", "❀"], colors: ["#e5484d", "#ffd98a", "#22a06b"], particle: "rise", aura: "sun" },
  bali_kebaya: { label: "捧花籃優雅行禮", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#ffd98a", "#ffffff"], particle: "fall", aura: "gold" },
  peranakan: { label: "提珠繡包優雅踏步", glyphs: ["✦", "❀", "✧"], colors: ["#7cc4e8", "#f7a8c4", "#ffd98a"], particle: "fall", aura: "pink" },
  cambodia_sampot: { label: "捧蓮花看日出搖晃", glyphs: ["❀", "☀", "❀"], colors: ["#e8c86a", "#f7a8c4", "#ffd98a"], particle: "rise", aura: "gold" },
  turkey_kaftan: { label: "熱氣球飄飄轉身", glyphs: ["✦", "●", "✧"], colors: ["#e8833a", "#7cc4e8", "#ffd98a"], particle: "orbit", aura: "sun" },
  morocco_kaftan: { label: "提燈籠市集踏步", glyphs: ["✦", "☾", "✧"], colors: ["#2e8c7a", "#e8c86a", "#ffd98a"], particle: "orbit", aura: "gold" },
  manila_terno: { label: "揮摺扇優雅轉身", glyphs: ["❀", "✦", "❀"], colors: ["#f7a8c4", "#ffffff", "#ffd98a"], particle: "fall", aura: "pink" },
  taipei_arena: { label: "攻蛋彈吉他搖擺", glyphs: ["♪", "♫", "✦"], colors: ["#e5484d", "#f5b942", "#f7a8c4"], particle: "rise", aura: "spotlight" },
  taichung_stage: { label: "主場彈吉他跳跳", glyphs: ["♪", "☀", "♫"], colors: ["#e8833a", "#ffd98a", "#e5484d"], particle: "rise", aura: "spotlight" },
  kaohsiung_stage: { label: "港都海風彈吉他", glyphs: ["♪", "〜", "♫"], colors: ["#2e7dc8", "#ffffff", "#ffd98a"], particle: "drift", aura: "spotlight" },
  tokyo_dome: { label: "巨蛋舞台彈吉他", glyphs: ["♪", "★", "♫"], colors: ["#e5484d", "#e8c86a", "#ffd98a"], particle: "rise", aura: "spotlight" },
  osaka_stage: { label: "拿章魚燒熱情跳", glyphs: ["♪", "✦", "♫"], colors: ["#e8833a", "#ffd98a", "#e5484d"], particle: "rise", aura: "sun" },
  seoul_kpop: { label: "韓流愛心舞步跳", glyphs: ["♥", "✦", "★"], colors: ["#f06a8a", "#ffd98a", "#7cc4e8"], particle: "orbit", aura: "spotlight" },
  hongkong_coliseum: { label: "紅館舞台彈吉他", glyphs: ["♪", "♫", "✦"], colors: ["#e5484d", "#e8c86a", "#ffd98a"], particle: "rise", aura: "spotlight" },
  sydney_opera: { label: "白帆禮服高歌轉身", glyphs: ["♪", "✦", "♫"], colors: ["#ffffff", "#7cc4e8", "#ffd98a"], particle: "orbit", aura: "gold" },
  broadway: { label: "百老匯歌舞踢踏", glyphs: ["♪", "★", "♫"], colors: ["#e8c86a", "#5b3a2e", "#ffd98a"], particle: "rise", aura: "spotlight" },
  paris_fashion: { label: "時裝週走秀踏步", glyphs: ["✦", "♥", "✧"], colors: ["#e5484d", "#5b3a2e", "#f7a8c4"], particle: "rise", aura: "pink" },
  hollywood_redcarpet: { label: "捧獎盃紅毯撒花", glyphs: ["", ""], colors: ["#e8c86a", "#e5484d", "#ffd98a", "#f7a8c4"], particle: "confetti", aura: "gold" },
  stockholm_aurora: { label: "極光舞台彈吉他", glyphs: ["♪", "✦", "♫"], colors: ["#7cc4a8", "#7c6bb0", "#ffd98a"], particle: "orbit", aura: "moon" },
  vienna_waltz: { label: "拉小提琴華爾滋轉", glyphs: ["♪", "✦", "♫"], colors: ["#e8c86a", "#ffffff", "#f7a8c4"], particle: "orbit", aura: "gold" },
  sapporo_snow: { label: "抱雪雕雪地踏步", glyphs: ["❄", "✦", "❄"], colors: ["#ffffff", "#7cc4e8", "#ffd98a"], particle: "fall", aura: "mint" },
  songkran: { label: "潑水節水花四濺", glyphs: [""], colors: ["#7cc4e8"], particle: "splash", aura: "sun" },
  kiwi_onesie: { label: "奇異鳥搖擺走路", glyphs: ["❀", "♥", "❀"], colors: ["#a8845a", "#a8d8a8", "#ffd98a"], particle: "rise" },
  cablecar_conductor: { label: "搖鈴叮噹車踏步", glyphs: ["✦", "★", "✧"], colors: ["#2e7d8c", "#ffd98a", "#7cc4e8"], particle: "rise" },
  toronto_hockey: { label: "冰上滑行揮桿", glyphs: ["❄", "●", "❄"], colors: ["#e5484d", "#ffffff", "#7cc4e8"], particle: "spray", aura: "mint" },
  fuji_sunrise: { label: "拄登山杖看日出", glyphs: ["☀","✦","●"], colors: ["#ffd98a","#e5484d","#fff3b0"], particle: "rise", aura: "sun" },
  yushan_summit: { label: "舉拳歡呼攻頂", glyphs: ["✦","★","✧"], colors: ["#22a06b","#ffd98a","#a8d8a8"], particle: "rise", aura: "sun" },
  matterhorn_alpine: { label: "吹阿爾卑斯號搖鈴", glyphs: ["♪","❀","♫"], colors: ["#e5484d","#ffd98a","#ffffff"], particle: "rise", aura: "mint" },
  everest_prayerflag: { label: "經幡飄飄踏雪", glyphs: ["❄","✦","❄"], colors: ["#7cc4e8","#e5484d","#ffd98a"], particle: "fall", aura: "mint" },
  kilimanjaro_safari: { label: "拿望遠鏡看草原", glyphs: ["☀","❀","✦"], colors: ["#e8a33d","#a8d8a8","#ffd98a"], particle: "drift", aura: "sun" },
  huangshan_pine: { label: "揮摺扇雲海踏步", glyphs: ["❀","✦","❀"], colors: ["#7cc4a8","#ffffff","#ffd98a"], particle: "fall", aura: "mint" },
  montblanc_glacier: { label: "冰河上輕盈滑步", glyphs: ["❄","✦","❄"], colors: ["#7cc4e8","#ffffff","#cfe6f7"], particle: "fall", aura: "mint" },
  okinawa_snorkel: { label: "抱蛙鞋蹦跳下水", glyphs: ["●","✦","○"], colors: ["#7cc4e8","#ffd98a","#f7a8c4"], particle: "splash", aura: "sun" },
  kenting_swimring: { label: "抱泳圈搖搖晃晃", glyphs: ["〜","✦","●"], colors: ["#f7a8c4","#7cc4e8","#ffd98a"], particle: "drift", aura: "sun" },
  phuket_clownfish: { label: "提小桶沙灘跳步", glyphs: ["●","✦","○"], colors: ["#e8833a","#ffffff","#7cc4e8"], particle: "splash", aura: "sun" },
  bali_surf: { label: "抱衝浪板踏浪", glyphs: ["〜","✦","●"], colors: ["#7cc4e8","#f06a8a","#ffd98a"], particle: "spray", aura: "sun" },
  waikiki_canoe: { label: "划船槳出海搖擺", glyphs: ["〜","❀","✦"], colors: ["#7cc4e8","#f7a8c4","#ffd98a"], particle: "drift", aura: "sun" },
  maldives_lagoon: { label: "捧椰子潟湖轉圈", glyphs: ["✦","●","✧"], colors: ["#7cc4e8","#a8e6e0","#ffd98a"], particle: "orbit", aura: "sun" },
  rio_beachsoccer: { label: "抱足球沙灘跳躍", glyphs: ["●","✦","●"], colors: ["#ffd98a","#22a06b","#ffffff"], particle: "spray", aura: "sun" },
  taipei101_shopping: { label: "提購物袋開心跳步", glyphs: ["✦","♥","✧"], colors: ["#22a06b","#f06a8a","#ffd98a"], particle: "rise", aura: "pink" },
  ginza_window: { label: "提小包優雅踏步", glyphs: ["✦","❀","✧"], colors: ["#ffffff","#f7a8c4","#ffd98a"], particle: "fall", aura: "gold" },
  myeongdong_beauty: { label: "拿唇膏招呼客人", glyphs: ["♥","✦","♥"], colors: ["#f06a8a","#f7a8c4","#ffd98a"], particle: "rise", aura: "pink" },
  harbourcity_cruise: { label: "提購物袋海風踏步", glyphs: ["〜","✦","♥"], colors: ["#7cc4e8","#ffffff","#f7a8c4"], particle: "drift", aura: "mint" },
  lafayette_dome: { label: "穹頂禮服優雅轉圈", glyphs: ["✦","❀","✧"], colors: ["#e5484d","#7cc4e8","#ffd98a"], particle: "orbit", aura: "gold" },
  fifthave_flagship: { label: "提名牌袋走秀踏步", glyphs: ["★","✦","♥"], colors: ["#ffd98a","#e8c86a","#f7a8c4"], particle: "orbit", aura: "gold" },
  shimokitazawa_livehouse: { label: "抱星形吉他甩頭", glyphs: ["♪","♫","♪"], colors: ["#e5484d","#5b3a2e","#f06a8a"], particle: "rise", aura: "spotlight" },
  shinsaibashi_neon: { label: "拿麥克風霓虹開唱", glyphs: ["♪","✦","♫"], colors: ["#f06a8a","#ffd98a","#7cc4e8"], particle: "rise", aura: "spotlight" },
  hongdae_graffiti: { label: "揮螢光棒跟節奏跳", glyphs: ["✦","♪","✧"], colors: ["#7cc4e8","#f06a8a","#a8d8a8"], particle: "rise", aura: "moon" },
  xinyi_101night: { label: "夜景下深情演唱", glyphs: ["♪","✦","♫"], colors: ["#7cc4e8","#ffd98a","#f7a8c4"], particle: "orbit", aura: "moon" },
  khaosan_stringlights: { label: "搖沙鈴燈串跳舞", glyphs: ["♪","✦","♫"], colors: ["#ffd98a","#f06a8a","#22a06b"], particle: "rise", aura: "sun" },
  brooklyn_underground: { label: "地下搖滾甩頭彈奏", glyphs: ["♪","⚡","♫"], colors: ["#e5484d","#7cc4e8","#ffd98a"], particle: "rise", aura: "moon" },
  stardust_legend: { label: "與傳奇同台搖滾", glyphs: ["★","♪","✦"], colors: ["#ffd98a","#e5484d","#ffffff"], particle: "orbit", aura: "spotlight" },
  neon_citypop: { label: "夕陽下唱City Pop", glyphs: ["♪","☀","♫"], colors: ["#e8833a","#f06a8a","#ffd98a"], particle: "drift", aura: "sun" },
  blues_bigband: { label: "吹小號藍調搖擺", glyphs: ["♪","♫","♪"], colors: ["#e8c86a","#2e4a7a","#ffd98a"], particle: "rise", aura: "moon" },
  symphony_rock: { label: "拉小提琴交響搖擺", glyphs: ["♪","✦","♫"], colors: ["#e8c86a","#ffd98a","#f7a8c4"], particle: "orbit", aura: "gold" },
  aurora_choir: { label: "捧歌譜極光合唱", glyphs: ["✦","♪","✧"], colors: ["#22a06b","#7c6bb0","#ffd98a"], particle: "orbit", aura: "moon" },
  idol_starlight: { label: "比愛心偶像舞步", glyphs: ["♥","★","✦"], colors: ["#f06a8a","#ffd98a","#f7a8c4"], particle: "orbit", aura: "spotlight" },
  taitung_choir: { label: "提編織籃唱山海歌", glyphs: ["♪","❀","♫"], colors: ["#7cc4e8","#a8d8a8","#ffd98a"], particle: "drift", aura: "sun" },
};

// Deterministic particle slots (left %, delay s, size cqw, drift cqw).
const SLOTS: { left: number; top: number; delay: number; size: number; drift: number }[] = [
  { left: 6, top: 58, delay: 0, size: 11, drift: -6 },
  { left: 82, top: 44, delay: 0.7, size: 13, drift: 7 },
  { left: 18, top: 30, delay: 1.3, size: 9, drift: -4 },
  { left: 70, top: 66, delay: 1.9, size: 10, drift: 5 },
  { left: 46, top: 16, delay: 0.4, size: 9, drift: 3 },
  { left: 92, top: 70, delay: 2.4, size: 9, drift: 6 },
];

export function OutfitFigure({
  outfitId,
  src,
  alt,
  variant,
  motionOn,
  locked = false,
  overrideClass = null,
  imgClassName = "",
}: {
  outfitId: string;
  src: string;
  alt: string;
  variant: "room" | "preview";
  motionOn: boolean;
  locked?: boolean;
  /** Temporary interaction animation (jump/sway/sleep) that briefly
   *  takes over from the outfit loop in the room. */
  overrideClass?: string | null;
  imgClassName?: string;
}) {
  const motion = OUTFIT_MOTIONS[outfitId] ?? OUTFIT_MOTIONS.school!;
  const particleCount = variant === "room" ? 6 : 2;
  // Locked previews still move as a grey silhouette, so every outfit's
  // motion is visible in the wardrobe before it is unlocked.
  const animated = motionOn;
  return (
    <div
      className={`outfit-figure outfit-figure-${variant}${variant === "room" ? " flex h-full w-full items-end justify-end" : ""}${animated ? "" : " outfit-static"}${variant === "room" && animated ? " outfit-enter" : ""}`}
    >
      {/* Inner box hugs the artwork's own width (wide outfits
          overflow the fixed figure box), so the contact shadow,
          aura and particles centre on the character and the shadow
          sits directly under the feet for every outfit. */}
      <span
        className={`relative inline-block shrink-0${variant === "room" ? " h-full" : ""}`}
      >
        {animated && motion.aura && (
          <span className={`outfit-aura outfit-aura-${motion.aura}`} aria-hidden />
        )}
        <span className="outfit-shadow" aria-hidden />
        <img
          src={src}
          alt={alt}
          loading={variant === "preview" ? "lazy" : undefined}
          decoding="async"
          draggable={false}
          className={`outfit-figure-img block ${overrideClass ?? (animated ? `motion-${outfitId}` : "")} ${locked ? "opacity-35 grayscale" : ""} ${imgClassName}`}
        />
      {animated &&
        SLOTS.slice(0, particleCount).map((slot, i) => {
          const color = motion.colors[i % motion.colors.length];
          const style = {
            left: `${slot.left}%`,
            top: `${slot.top}%`,
            color,
            background:
              motion.particle === "confetti" ? color : undefined,
            fontSize: `${slot.size}cqw`,
            animationDelay: `${slot.delay}s`,
            "--drift": `${slot.drift}cqw`,
          } as CSSProperties;
          if (motion.particle === "splash") {
            return (
              <span
                key={i}
                className="outfit-particle outfit-particle-splash"
                style={{ ...style, left: `${18 + i * 13}%`, top: "auto" }}
                aria-hidden
              />
            );
          }
          if (motion.particle === "confetti") {
            return (
              <span
                key={i}
                className="outfit-particle outfit-particle-confetti"
                style={{ ...style, left: `${8 + i * 15}%`, top: "-4%" }}
                aria-hidden
              />
            );
          }
          if (motion.particle === "spray") {
            return (
              <span
                key={i}
                className="outfit-particle outfit-particle-spray"
                style={{
                  ...style,
                  left: i % 2 === 0 ? "16%" : "78%",
                  top: "auto",
                  fontSize: `${slot.size * 0.8}cqw`,
                }}
                aria-hidden
              >
                {motion.glyphs[i % motion.glyphs.length]}
              </span>
            );
          }
          return (
            <span
              key={i}
              className={`outfit-particle outfit-particle-${motion.particle}`}
              style={style}
              aria-hidden
            >
              {motion.glyphs[i % motion.glyphs.length]}
            </span>
          );
        })}
        {animated && outfitId === "raincoat" && (
          <span className="outfit-rain" aria-hidden />
        )}
      </span>
    </div>
  );
}
