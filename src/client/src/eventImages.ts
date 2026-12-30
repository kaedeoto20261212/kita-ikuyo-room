// Dedicated event illustrations: every travel/onsen event has its own
// local-scenery illustration with the travelling members in matching
// poses (onsen events: correct yukata, towel on head, foot baths,
// wholesome); concert/battle/story events use stage and scene
// illustrations matching their setting and members. Generated in the
// user's 2D reference style, cropped from generated 3x3 sheets.
// 379 illustrations after the 1000-event expansion (2026-12-12), plus
// 56 Taichung coastal walk illustrations (coast_<slug>, 2026-12-12):
// one dedicated local-scenery panel per coastal spot, members and
// action matching the walk dialogue (Ryo always short blue hair).
// 2026-12-13 world expansion: 38 world-landmark panels
// (world_<slug>) and 38 world-tour stage panels (tour_<slug>, all
// four performing with the city landmark on the backdrop screen).
// 2026-12-13 illustration audit fix: 42 new dedicated panels
// (scene_*/battlew2_*/battlel2_*) replacing reused/mismatched art
// (e.g. shopping/guitar/concert/cozy splits, battle win/lose pools),
// plus redrawn jp_onsen_nyuto and jp3_jigokudani (foot bath /
// watching snow monkeys from outside the water; Ryo short blue hair).
// 2026-12-14 adventure expansion: 50 panels (mount_/beach_/
// mall_/club_/joint_<slug>, 880x550) for the 200 new gacha
// events — world mountains in hiking gear, beaches in modest
// sporty swimwear, department stores with shopping bags,
// music-club residencies and joint concerts with instruments,
// semi-realistic painted backgrounds; 12 mismatched panels
// redrawn, white-border scan clean on all 50.
// 2026-12-14 Taiwan Baiyue expansion: 27 panels (baiyue_<slug>,
// 880x550) for the 108 new gacha events — 27 Taiwan peaks in hiking
// gear against detailed semi-realistic painted mountain-forest
// scenery with each peak's own landmark; member counts and hair
// checked per panel, white-border scan clean on all 27.
// 2026-12-23 weekly batch: 80 panels (craft_/pet_/trad_/sci_<slug>,
// 880x550) for the 80 new gacha events — 手作工坊/寵物照顧/傳統工藝/
// 科學實驗各20, each event its own scene matching narration and
// members, cropped from generated 3x3 sheets (4 panels redrawn for
// member/eye-color/background errors), white-border scan clean.
// 2026-12-30 weekly batch 2: 69 panels (880x550) for the 69 new
// gacha events — 28 into existing categories （台灣旅遊/日本旅遊/溫泉/
// 手作工坊/寵物照顧/傳統工藝/科學實驗/世界旅遊/各國節日） and 41 in
// 園藝與花草/桌遊與益智/天文與宇宙/農場與田園， each event its own
// scene matching narration and members, cropped from generated 3x3
// sheets (src in assets/weekly2-src/), white-border scan clean,
// Ryo short blue hair, onsen yukata with towel on head.
// 2026-12-13 festival expansion: 18 world-festival panels
// (fest_<slug>) and 18 special-activity panels (act_<slug>), members,
// festival clothing, actions and scenery matching each narration
// (Ryo short blue hair; yukata correct; carnival in modest Baiana
// long dresses; Oktoberfest lemonade, no alcohol).

import img0 from "./assets/ev/battlel_01.webp";
import img1 from "./assets/ev/battlel_02.webp";
import img2 from "./assets/ev/battlel_03.webp";
import img3 from "./assets/ev/battlel_04.webp";
import img4 from "./assets/ev/battlel_05.webp";
import img5 from "./assets/ev/battlel_06.webp";
import img6 from "./assets/ev/battlel_07.webp";
import img7 from "./assets/ev/battlel_08.webp";
import img8 from "./assets/ev/battlel_09.webp";
import img9 from "./assets/ev/battlew_01.webp";
import img10 from "./assets/ev/battlew_02.webp";
import img11 from "./assets/ev/battlew_03.webp";
import img12 from "./assets/ev/battlew_04.webp";
import img13 from "./assets/ev/battlew_05.webp";
import img14 from "./assets/ev/battlew_06.webp";
import img15 from "./assets/ev/battlew_07.webp";
import img16 from "./assets/ev/battlew_08.webp";
import img17 from "./assets/ev/battlew_09.webp";
import img18 from "./assets/ev/jp3_adachi.webp";
import img19 from "./assets/ev/jp3_amaharashi.webp";
import img20 from "./assets/ev/jp3_aoshima.webp";
import img21 from "./assets/ev/jp3_azumino.webp";
import img22 from "./assets/ev/jp3_eiheiji.webp";
import img23 from "./assets/ev/jp3_geibikei.webp";
import img24 from "./assets/ev/jp3_higashichaya.webp";
import img25 from "./assets/ev/jp3_inasayama.webp";
import img26 from "./assets/ev/jp3_itoshima.webp";
import img27 from "./assets/ev/jp3_jigokudani.webp";
import img28 from "./assets/ev/jp3_kegon.webp";
import img29 from "./assets/ev/jp3_kifune.webp";
import img30 from "./assets/ev/jp3_kintaikyo.webp";
import img31 from "./assets/ev/jp3_kitano.webp";
import img32 from "./assets/ev/jp3_kiyotsu.webp";
import img33 from "./assets/ev/jp3_kokusai.webp";
import img34 from "./assets/ev/jp3_kouri.webp";
import img35 from "./assets/ev/jp3_kumoba.webp";
import img36 from "./assets/ev/jp3_motosuko.webp";
import img37 from "./assets/ev/jp3_nagoya.webp";
import img38 from "./assets/ev/jp3_odaiba.webp";
import img39 from "./assets/ev/jp3_oirase.webp";
import img40 from "./assets/ev/jp3_ouchi.webp";
import img41 from "./assets/ev/jp3_owakudani.webp";
import img42 from "./assets/ev/jp3_shimanto.webp";
import img43 from "./assets/ev/jp3_shirahama.webp";
import img44 from "./assets/ev/jp3_shonan.webp";
import img45 from "./assets/ev/jp3_skytree.webp";
import img46 from "./assets/ev/jp3_togetsukyo.webp";
import img47 from "./assets/ev/jp3_toya.webp";
import img48 from "./assets/ev/jp3_tsutenkaku.webp";
import img49 from "./assets/ev/jp3_wakakusa.webp";
import img50 from "./assets/ev/jp3_yamadera.webp";
import img51 from "./assets/ev/jp3_yanesen.webp";
import img52 from "./assets/ev/jp3_yokohama_akarenga.webp";
import img53 from "./assets/ev/jp3_zao_fox.webp";
import img54 from "./assets/ev/jp_aizuwakamatsu.webp";
import img55 from "./assets/ev/jp_akihabara.webp";
import img56 from "./assets/ev/jp_aomori_nebuta.webp";
import img57 from "./assets/ev/jp_arita.webp";
import img58 from "./assets/ev/jp_asahiyama_zoo.webp";
import img59 from "./assets/ev/jp_asakusa.webp";
import img60 from "./assets/ev/jp_aso.webp";
import img61 from "./assets/ev/jp_atami.webp";
import img62 from "./assets/ev/jp_awaji.webp";
import img63 from "./assets/ev/jp_beppu_hells.webp";
import img64 from "./assets/ev/jp_biei_blue_pond.webp";
import img65 from "./assets/ev/jp_biwako.webp";
import img66 from "./assets/ev/jp_dazaifu.webp";
import img67 from "./assets/ev/jp_enoshima.webp";
import img68 from "./assets/ev/jp_fukuoka_yatai.webp";
import img69 from "./assets/ev/jp_fukuroda.webp";
import img70 from "./assets/ev/jp_furano.webp";
import img71 from "./assets/ev/jp_fushimi_inari.webp";
import img72 from "./assets/ev/jp_gion.webp";
import img73 from "./assets/ev/jp_hakodate.webp";
import img74 from "./assets/ev/jp_hakone_lake.webp";
import img75 from "./assets/ev/jp_harajuku.webp";
import img76 from "./assets/ev/jp_himeji.webp";
import img77 from "./assets/ev/jp_hiraizumi.webp";
import img78 from "./assets/ev/jp_hirosaki.webp";
import img79 from "./assets/ev/jp_hiroshima.webp";
import img80 from "./assets/ev/jp_ikaho.webp";
import img81 from "./assets/ev/jp_ise.webp";
import img82 from "./assets/ev/jp_ishigaki.webp";
import img83 from "./assets/ev/jp_iya_bridge.webp";
import img84 from "./assets/ev/jp_izumo.webp";
import img85 from "./assets/ev/jp_kakunodate.webp";
import img86 from "./assets/ev/jp_kamakura.webp";
import img87 from "./assets/ev/jp_kamikochi.webp";
import img88 from "./assets/ev/jp_kanazawa.webp";
import img89 from "./assets/ev/jp_karuizawa.webp";
import img90 from "./assets/ev/jp_katsurahama.webp";
import img91 from "./assets/ev/jp_kawagoe.webp";
import img92 from "./assets/ev/jp_kawaguchiko.webp";
import img93 from "./assets/ev/jp_kichijoji.webp";
import img94 from "./assets/ev/jp_kiyomizu.webp";
import img95 from "./assets/ev/jp_kobe.webp";
import img96 from "./assets/ev/jp_kotohira.webp";
import img97 from "./assets/ev/jp_koyasan.webp";
import img98 from "./assets/ev/jp_kumamoto.webp";
import img99 from "./assets/ev/jp_kurashiki.webp";
import img100 from "./assets/ev/jp_kurobe.webp";
import img101 from "./assets/ev/jp_matsue.webp";
import img102 from "./assets/ev/jp_matsumoto.webp";
import img103 from "./assets/ev/jp_matsushima.webp";
import img104 from "./assets/ev/jp_miyajima.webp";
import img105 from "./assets/ev/jp_miyakojima.webp";
import img106 from "./assets/ev/jp_nagasaki.webp";
import img107 from "./assets/ev/jp_nagatoro.webp";
import img108 from "./assets/ev/jp_nara_deer.webp";
import img109 from "./assets/ev/jp_naritasan.webp";
import img110 from "./assets/ev/jp_naruto.webp";
import img111 from "./assets/ev/jp_nikko.webp";
import img112 from "./assets/ev/jp_noboribetsu.webp";
import img113 from "./assets/ev/jp_okayama.webp";
import img114 from "./assets/ev/jp_okinawa_aquarium.webp";
import img115 from "./assets/ev/jp_omicho.webp";
import img116 from "./assets/ev/jp_onomichi.webp";
import img117 from "./assets/ev/jp_onsen_arima.webp";
import img118 from "./assets/ev/jp_onsen_beppu_egg.webp";
import img119 from "./assets/ev/jp_onsen_dogo.webp";
import img120 from "./assets/ev/jp_onsen_gero.webp";
import img121 from "./assets/ev/jp_onsen_ginzan.webp";
import img122 from "./assets/ev/jp_onsen_kinosaki.webp";
import img123 from "./assets/ev/jp_onsen_nyuto.webp";
import img124 from "./assets/ev/jp_osaka_castle.webp";
import img125 from "./assets/ev/jp_oshino.webp";
import img126 from "./assets/ev/jp_otaru.webp";
import img127 from "./assets/ev/jp_sado.webp";
import img128 from "./assets/ev/jp_sakurajima.webp";
import img129 from "./assets/ev/jp_sendai.webp";
import img130 from "./assets/ev/jp_shibuya.webp";
import img131 from "./assets/ev/jp_shirakawago.webp";
import img132 from "./assets/ev/jp_shiretoko.webp";
import img133 from "./assets/ev/jp_shodoshima.webp";
import img134 from "./assets/ev/jp_shuri.webp";
import img135 from "./assets/ev/jp_takachiho.webp";
import img136 from "./assets/ev/jp_takaosan.webp";
import img137 from "./assets/ev/jp_takayama.webp";
import img138 from "./assets/ev/jp_taketomi.webp";
import img139 from "./assets/ev/jp_todaiji.webp";
import img140 from "./assets/ev/jp_tojinbo.webp";
import img141 from "./assets/ev/jp_tottori.webp";
import img142 from "./assets/ev/jp_tsunoshima.webp";
import img143 from "./assets/ev/jp_ueno.webp";
import img144 from "./assets/ev/jp_uji.webp";
import img145 from "./assets/ev/jp_yokohama.webp";
import img146 from "./assets/ev/jp_zenkoji.webp";
import img147 from "./assets/ev/live3_01.webp";
import img148 from "./assets/ev/live3_02.webp";
import img149 from "./assets/ev/live3_03.webp";
import img150 from "./assets/ev/live3_04.webp";
import img151 from "./assets/ev/live3_05.webp";
import img152 from "./assets/ev/live3_06.webp";
import img153 from "./assets/ev/live3_07.webp";
import img154 from "./assets/ev/live3_08.webp";
import img155 from "./assets/ev/live3_09.webp";
import img156 from "./assets/ev/live3_10.webp";
import img157 from "./assets/ev/live3_11.webp";
import img158 from "./assets/ev/live3_12.webp";
import img159 from "./assets/ev/live3_13.webp";
import img160 from "./assets/ev/live3_14.webp";
import img161 from "./assets/ev/live3_15.webp";
import img162 from "./assets/ev/live3_16.webp";
import img163 from "./assets/ev/live3_17.webp";
import img164 from "./assets/ev/live3_18.webp";
import img165 from "./assets/ev/onsen3_akiu.webp";
import img166 from "./assets/ev/onsen3_antong.webp";
import img167 from "./assets/ev/onsen3_dongpu.webp";
import img168 from "./assets/ev/onsen3_hongye.webp";
import img169 from "./assets/ev/onsen3_ibusuki.webp";
import img170 from "./assets/ev/onsen3_jozankei.webp";
import img171 from "./assets/ev/onsen3_kinugawa.webp";
import img172 from "./assets/ev/onsen3_kurokawa.webp";
import img173 from "./assets/ev/onsen3_noboribetsu.webp";
import img174 from "./assets/ev/onsen3_ruisui.webp";
import img175 from "./assets/ev/onsen3_shirahama.webp";
import img176 from "./assets/ev/onsen3_shuzenji.webp";
import img177 from "./assets/ev/onsen3_sichongxi.webp";
import img178 from "./assets/ev/onsen3_taian.webp";
import img179 from "./assets/ev/onsen3_ureshino.webp";
import img180 from "./assets/ev/onsen3_wulai.webp";
import img181 from "./assets/ev/onsen3_yangmingshan.webp";
import img182 from "./assets/ev/onsen3_zao.webp";
import img183 from "./assets/ev/scene_after_live.webp";
import img184 from "./assets/ev/scene_album.webp";
import img185 from "./assets/ev/scene_arrangement.webp";
import img186 from "./assets/ev/scene_backstage.webp";
import img187 from "./assets/ev/scene_baking.webp";
import img188 from "./assets/ev/scene_bath.webp";
import img189 from "./assets/ev/scene_birthday.webp";
import img190 from "./assets/ev/scene_bocchi_box.webp";
import img191 from "./assets/ev/scene_bocchi_shift.webp";
import img192 from "./assets/ev/scene_breakfast.webp";
import img193 from "./assets/ev/scene_cat.webp";
import img194 from "./assets/ev/scene_change_strings.webp";
import img195 from "./assets/ev/scene_cleaning.webp";
import img196 from "./assets/ev/scene_closing.webp";
import img197 from "./assets/ev/scene_club_recruit.webp";
import img198 from "./assets/ev/scene_club_room.webp";
import img199 from "./assets/ev/scene_convenience.webp";
import img200 from "./assets/ev/scene_cooking_fail.webp";
import img201 from "./assets/ev/scene_dance.webp";
import img202 from "./assets/ev/scene_demo_record.webp";
import img203 from "./assets/ev/scene_diary.webp";
import img204 from "./assets/ev/scene_drink_menu.webp";
import img205 from "./assets/ev/scene_festival_cafe.webp";
import img206 from "./assets/ev/scene_festival_prep.webp";
import img207 from "./assets/ev/scene_gift.webp";
import img208 from "./assets/ev/scene_graduation.webp";
import img209 from "./assets/ev/scene_group_chat.webp";
import img210 from "./assets/ev/scene_gym.webp";
import img211 from "./assets/ev/scene_hair_tie.webp";
import img212 from "./assets/ev/scene_homework.webp";
import img213 from "./assets/ev/scene_icecream.webp";
import img214 from "./assets/ev/scene_kita_aura.webp";
import img215 from "./assets/ev/scene_letter.webp";
import img216 from "./assets/ev/scene_library.webp";
import img217 from "./assets/ev/scene_lunch_trade.webp";
import img218 from "./assets/ev/scene_merch.webp";
import img219 from "./assets/ev/scene_metronome.webp";
import img220 from "./assets/ev/scene_music_class.webp";
import img221 from "./assets/ev/scene_night_market.webp";
import img222 from "./assets/ev/scene_nijika_photo.webp";
import img223 from "./assets/ev/scene_oversleep.webp";
import img224 from "./assets/ev/scene_package.webp";
import img225 from "./assets/ev/scene_photo_walk.webp";
import img226 from "./assets/ev/scene_playlist.webp";
import img227 from "./assets/ev/scene_poster_wall.webp";
import img228 from "./assets/ev/scene_promise.webp";
import img229 from "./assets/ev/scene_rain_commute.webp";
import img230 from "./assets/ev/scene_rain_window.webp";
import img231 from "./assets/ev/scene_rainbow.webp";
import img232 from "./assets/ev/scene_ramen.webp";
import img233 from "./assets/ev/scene_relay.webp";
import img234 from "./assets/ev/scene_rooftop.webp";
import img235 from "./assets/ev/scene_ryo_borrow.webp";
import img236 from "./assets/ev/scene_ryo_nap.webp";
import img237 from "./assets/ev/scene_school_lunch.webp";
import img238 from "./assets/ev/scene_selfie.webp";
import img239 from "./assets/ev/scene_sleepy.webp";
import img240 from "./assets/ev/scene_soundcheck.webp";
import img241 from "./assets/ev/scene_starry.webp";
import img242 from "./assets/ev/scene_stream_qa.webp";
import img243 from "./assets/ev/scene_street_live.webp";
import img244 from "./assets/ev/scene_study.webp";
import img245 from "./assets/ev/scene_sunset_classroom.webp";
import img246 from "./assets/ev/scene_tea_party.webp";
import img247 from "./assets/ev/scene_tidy.webp";
import img248 from "./assets/ev/scene_wardrobe.webp";
import img249 from "./assets/ev/scene_watering.webp";
import img250 from "./assets/ev/story3_01.webp";
import img251 from "./assets/ev/story3_02.webp";
import img252 from "./assets/ev/story3_03.webp";
import img253 from "./assets/ev/story3_04.webp";
import img254 from "./assets/ev/story3_05.webp";
import img255 from "./assets/ev/story3_06.webp";
import img256 from "./assets/ev/story3_07.webp";
import img257 from "./assets/ev/story3_08.webp";
import img258 from "./assets/ev/story3_09.webp";
import img259 from "./assets/ev/tw2_aowanda.webp";
import img260 from "./assets/ev/tw2_beigang.webp";
import img261 from "./assets/ev/tw2_beipu.webp";
import img262 from "./assets/ev/tw2_checheng.webp";
import img263 from "./assets/ev/tw2_chimei.webp";
import img264 from "./assets/ev/tw2_chishang.webp";
import img265 from "./assets/ev/tw2_cijin_lighthouse.webp";
import img266 from "./assets/ev/tw2_donggang.webp";
import img267 from "./assets/ev/tw2_dongyin_lighthouse.webp";
import img268 from "./assets/ev/tw2_fan_depot.webp";
import img269 from "./assets/ev/tw2_fuguijiao.webp";
import img270 from "./assets/ev/tw2_fushoushan.webp";
import img271 from "./assets/ev/tw2_golden_falls.webp";
import img272 from "./assets/ev/tw2_guangfu_sugar.webp";
import img273 from "./assets/ev/tw2_guanwu.webp";
import img274 from "./assets/ev/tw2_guanziling.webp";
import img275 from "./assets/ev/tw2_guguan.webp";
import img276 from "./assets/ev/tw2_hengchun.webp";
import img277 from "./assets/ev/tw2_houtong_cats.webp";
import img278 from "./assets/ev/tw2_jiji.webp";
import img279 from "./assets/ev/tw2_jinshan.webp";
import img280 from "./assets/ev/tw2_jiuzhize.webp";
import img281 from "./assets/ev/tw2_kinmen_tunnel.webp";
import img282 from "./assets/ev/tw2_lanyu_sunrise.webp";
import img283 from "./assets/ev/tw2_lintienshan.webp";
import img284 from "./assets/ev/tw2_liuqiu.webp";
import img285 from "./assets/ev/tw2_liushidan.webp";
import img286 from "./assets/ev/tw2_longpan.webp";
import img287 from "./assets/ev/tw2_longteng.webp";
import img288 from "./assets/ev/tw2_lotus_pond.webp";
import img289 from "./assets/ev/tw2_luye.webp";
import img290 from "./assets/ev/tw2_maolin_butterflies.webp";
import img291 from "./assets/ev/tw2_meiling_fireflies.webp";
import img292 from "./assets/ev/tw2_meinong.webp";
import img293 from "./assets/ev/tw2_nanliao.webp";
import img294 from "./assets/ev/tw2_neiwan.webp";
import img295 from "./assets/ev/tw2_penghu_basalt.webp";
import img296 from "./assets/ev/tw2_penghu_hearts.webp";
import img297 from "./assets/ev/tw2_pingxi_lantern.webp";
import img298 from "./assets/ev/tw2_qigu_salt.webp";
import img299 from "./assets/ev/tw2_qinbi.webp";
import img300 from "./assets/ev/tw2_qingjing.webp";
import img301 from "./assets/ev/tw2_qingtiangang.webp";
import img302 from "./assets/ev/tw2_rainbow_village.webp";
import img303 from "./assets/ev/tw2_shengxing.webp";
import img304 from "./assets/ev/tw2_shenkeng.webp";
import img305 from "./assets/ev/tw2_shennong_street.webp";
import img306 from "./assets/ev/tw2_shimen_cave.webp";
import img307 from "./assets/ev/tw2_sicao.webp";
import img308 from "./assets/ev/tw2_taimari_station.webp";
import img309 from "./assets/ev/tw2_taiping_mountain.webp";
import img310 from "./assets/ev/tw2_tianwei.webp";
import img311 from "./assets/ev/tw2_wanggong.webp";
import img312 from "./assets/ev/tw2_wufeng_lin.webp";
import img313 from "./assets/ev/tw2_wulai.webp";
import img314 from "./assets/ev/tw2_wuling.webp";
import img315 from "./assets/ev/tw2_wutai.webp";
import img316 from "./assets/ev/tw2_xiangshan.webp";
import img317 from "./assets/ev/tw2_xiaowulai.webp";
import img318 from "./assets/ev/tw2_xitou.webp";
import img319 from "./assets/ev/tw2_xuhai.webp";
import img320 from "./assets/ev/tw2_yehliu.webp";
import img321 from "./assets/ev/tw2_yilan_arts.webp";
import img322 from "./assets/ev/tw2_yinyang_sea.webp";
import img323 from "./assets/ev/tw2_yunshanshui.webp";
import img324 from "./assets/ev/tw2_zhenxibao.webp";
import img325 from "./assets/ev/tw2_zhiben.webp";
import img326 from "./assets/ev/tw2_zhinan_temple.webp";
import img327 from "./assets/ev/tw3_aquarium.webp";
import img328 from "./assets/ev/tw3_baguashan.webp";
import img329 from "./assets/ev/tw3_blueprint.webp";
import img330 from "./assets/ev/tw3_dadaocheng.webp";
import img331 from "./assets/ev/tw3_daqiu.webp";
import img332 from "./assets/ev/tw3_daxi.webp";
import img333 from "./assets/ev/tw3_dongdamen.webp";
import img334 from "./assets/ev/tw3_duoliang.webp";
import img335 from "./assets/ev/tw3_formosa.webp";
import img336 from "./assets/ev/tw3_fugang.webp";
import img337 from "./assets/ev/tw3_hehuanshan.webp";
import img338 from "./assets/ev/tw3_heping.webp";
import img339 from "./assets/ev/tw3_hinoki.webp";
import img340 from "./assets/ev/tw3_hsinchu.webp";
import img341 from "./assets/ev/tw3_huoyanshan.webp";
import img342 from "./assets/ev/tw3_huwei.webp";
import img343 from "./assets/ev/tw3_jimmy.webp";
import img344 from "./assets/ev/tw3_juguang.webp";
import img345 from "./assets/ev/tw3_keelung.webp";
import img346 from "./assets/ev/tw3_laomei.webp";
import img347 from "./assets/ev/tw3_liyu.webp";
import img348 from "./assets/ev/tw3_luce.webp";
import img349 from "./assets/ev/tw3_luodong.webp";
import img350 from "./assets/ev/tw3_maokong.webp";
import img351 from "./assets/ev/tw3_miyahara.webp";
import img352 from "./assets/ev/tw3_nanzhuang.webp";
import img353 from "./assets/ev/tw3_penghu_bridge.webp";
import img354 from "./assets/ev/tw3_puli.webp";
import img355 from "./assets/ev/tw3_shengli.webp";
import img356 from "./assets/ev/tw3_shenji.webp";
import img357 from "./assets/ev/tw3_shilin.webp";
import img358 from "./assets/ev/tw3_shimen_dam.webp";
import img359 from "./assets/ev/tw3_south_palace.webp";
import img360 from "./assets/ev/tw3_weiwuying.webp";
import img361 from "./assets/ev/tw3_yuguang.webp";
import img362 from "./assets/ev/tw3_zhuzihu.webp";
import img363 from "./assets/ev/tw_anping.webp";
import img364 from "./assets/ev/tw_beitou.webp";
import img365 from "./assets/ev/tw_danshui.webp";
import img366 from "./assets/ev/tw_fengjia.webp";
import img367 from "./assets/ev/tw_green_island.webp";
import img368 from "./assets/ev/tw_guishan.webp";
import img369 from "./assets/ev/tw_jiaoxi.webp";
import img370 from "./assets/ev/tw_jiufen.webp";
import img371 from "./assets/ev/tw_kinmen.webp";
import img372 from "./assets/ev/tw_lukang.webp";
import img373 from "./assets/ev/tw_matsu.webp";
import img374 from "./assets/ev/tw_penghu.webp";
import img375 from "./assets/ev/tw_pier2.webp";
import img376 from "./assets/ev/tw_qixingtan.webp";
import img377 from "./assets/ev/tw_raohe.webp";
import img378 from "./assets/ev/tw_sunmoon.webp";
import img379 from "./assets/ev/coast_dajia_zhenlan.webp";
import img380 from "./assets/ev/coast_dajia_tiezhen.webp";
import img381 from "./assets/ev/coast_dajia_wenchang.webp";
import img382 from "./assets/ev/coast_dajia_rinan_station.webp";
import img383 from "./assets/ev/coast_dajia_songbai_port.webp";
import img384 from "./assets/ev/coast_dajia_bridge.webp";
import img385 from "./assets/ev/coast_dajia_yongxin.webp";
import img386 from "./assets/ev/coast_daan_beach.webp";
import img387 from "./assets/ev/coast_daan_mazu_park.webp";
import img388 from "./assets/ev/coast_daan_turtle_park.webp";
import img389 from "./assets/ev/coast_daan_wenliao_port.webp";
import img390 from "./assets/ev/coast_daan_estuary.webp";
import img391 from "./assets/ev/coast_daan_egret_forest.webp";
import img392 from "./assets/ev/coast_daan_watershield.webp";
import img393 from "./assets/ev/coast_waipu_wangyou_valley.webp";
import img394 from "./assets/ev/coast_waipu_stone_park.webp";
import img395 from "./assets/ev/coast_waipu_tung_trail.webp";
import img396 from "./assets/ev/coast_waipu_golden_tunnel.webp";
import img397 from "./assets/ev/coast_waipu_hujiao_market.webp";
import img398 from "./assets/ev/coast_waipu_wangyou_bus.webp";
import img399 from "./assets/ev/coast_waipu_hsr_view.webp";
import img400 from "./assets/ev/coast_qingshui_gaomei.webp";
import img401 from "./assets/ev/coast_qingshui_military_village.webp";
import img402 from "./assets/ev/coast_qingshui_aofengshan.webp";
import img403 from "./assets/ev/coast_qingshui_niumatou.webp";
import img404 from "./assets/ev/coast_qingshui_station.webp";
import img405 from "./assets/ev/coast_qingshui_ghost_cave.webp";
import img406 from "./assets/ev/coast_qingshui_art_center.webp";
import img407 from "./assets/ev/coast_shalu_dream_street.webp";
import img408 from "./assets/ev/coast_shalu_meiren_village.webp";
import img409 from "./assets/ev/coast_shalu_station.webp";
import img410 from "./assets/ev/coast_shalu_shenbo_library.webp";
import img411 from "./assets/ev/coast_shalu_luliao_market.webp";
import img412 from "./assets/ev/coast_shalu_yuhuang_temple.webp";
import img413 from "./assets/ev/coast_shalu_scenic_trail.webp";
import img414 from "./assets/ev/coast_wuqi_fishing_port.webp";
import img415 from "./assets/ev/coast_wuqi_taichung_port.webp";
import img416 from "./assets/ev/coast_wuqi_old_street.webp";
import img417 from "./assets/ev/coast_wuqi_culture_house.webp";
import img418 from "./assets/ev/coast_wuqi_dingyuliao_park.webp";
import img419 from "./assets/ev/coast_wuqi_outlet.webp";
import img420 from "./assets/ev/coast_wuqi_ocean_museum.webp";
import img421 from "./assets/ev/coast_longjing_lishui_port.webp";
import img422 from "./assets/ev/coast_longjing_zhukeng_trail.webp";
import img423 from "./assets/ev/coast_longjing_station.webp";
import img424 from "./assets/ev/coast_longjing_dragon_well.webp";
import img425 from "./assets/ev/coast_longjing_lishui_station.webp";
import img426 from "./assets/ev/coast_longjing_wind_turbines.webp";
import img427 from "./assets/ev/coast_longjing_wu_river_mouth.webp";
import img428 from "./assets/ev/coast_dadu_huangxi_academy.webp";
import img429 from "./assets/ev/coast_dadu_zhuifen_station.webp";
import img430 from "./assets/ev/coast_dadu_station.webp";
import img431 from "./assets/ev/coast_dadu_great_wall_trail.webp";
import img432 from "./assets/ev/coast_dadu_blue_road.webp";
import img433 from "./assets/ev/coast_dadu_ruijing_village.webp";
import img434 from "./assets/ev/coast_dadu_estuary_wetland.webp";
import img435 from "./assets/ev/world_paris.webp";
import img436 from "./assets/ev/world_london.webp";
import img437 from "./assets/ev/world_rome.webp";
import img438 from "./assets/ev/world_venice.webp";
import img439 from "./assets/ev/world_santorini.webp";
import img440 from "./assets/ev/world_barcelona.webp";
import img441 from "./assets/ev/world_amsterdam.webp";
import img442 from "./assets/ev/world_prague.webp";
import img443 from "./assets/ev/world_vienna.webp";
import img444 from "./assets/ev/world_swiss_alps.webp";
import img445 from "./assets/ev/world_iceland.webp";
import img446 from "./assets/ev/world_norway_fjord.webp";
import img447 from "./assets/ev/world_newyork.webp";
import img448 from "./assets/ev/world_sanfrancisco.webp";
import img449 from "./assets/ev/world_grandcanyon.webp";
import img450 from "./assets/ev/world_hawaii.webp";
import img451 from "./assets/ev/world_banff.webp";
import img452 from "./assets/ev/world_machupicchu.webp";
import img453 from "./assets/ev/world_rio.webp";
import img454 from "./assets/ev/world_sydney.webp";
import img455 from "./assets/ev/world_greatbarrier.webp";
import img456 from "./assets/ev/world_bali.webp";
import img457 from "./assets/ev/world_bangkok.webp";
import img458 from "./assets/ev/world_singapore.webp";
import img459 from "./assets/ev/world_kualalumpur.webp";
import img460 from "./assets/ev/world_hongkong.webp";
import img461 from "./assets/ev/world_seoul.webp";
import img462 from "./assets/ev/world_busan.webp";
import img463 from "./assets/ev/world_hanoi.webp";
import img464 from "./assets/ev/world_danang.webp";
import img465 from "./assets/ev/world_angkor.webp";
import img466 from "./assets/ev/world_tajmahal.webp";
import img467 from "./assets/ev/world_dubai.webp";
import img468 from "./assets/ev/world_cappadocia.webp";
import img469 from "./assets/ev/world_cairo.webp";
import img470 from "./assets/ev/world_marrakech.webp";
import img471 from "./assets/ev/world_capetown.webp";
import img472 from "./assets/ev/world_queenstown.webp";
import img473 from "./assets/ev/tour_tokyo.webp";
import img474 from "./assets/ev/tour_osaka.webp";
import img475 from "./assets/ev/tour_nagoya.webp";
import img476 from "./assets/ev/tour_sapporo.webp";
import img477 from "./assets/ev/tour_fukuoka.webp";
import img478 from "./assets/ev/tour_sendai.webp";
import img479 from "./assets/ev/tour_yokohama.webp";
import img480 from "./assets/ev/tour_kobe.webp";
import img481 from "./assets/ev/tour_kyoto.webp";
import img482 from "./assets/ev/tour_hiroshima.webp";
import img483 from "./assets/ev/tour_taipei.webp";
import img484 from "./assets/ev/tour_taichung.webp";
import img485 from "./assets/ev/tour_kaohsiung.webp";
import img486 from "./assets/ev/tour_tainan.webp";
import img487 from "./assets/ev/tour_seoul.webp";
import img488 from "./assets/ev/tour_busan.webp";
import img489 from "./assets/ev/tour_hongkong.webp";
import img490 from "./assets/ev/tour_singapore.webp";
import img491 from "./assets/ev/tour_bangkok.webp";
import img492 from "./assets/ev/tour_kualalumpur.webp";
import img493 from "./assets/ev/tour_jakarta.webp";
import img494 from "./assets/ev/tour_manila.webp";
import img495 from "./assets/ev/tour_sydney.webp";
import img496 from "./assets/ev/tour_melbourne.webp";
import img497 from "./assets/ev/tour_losangeles.webp";
import img498 from "./assets/ev/tour_newyork.webp";
import img499 from "./assets/ev/tour_chicago.webp";
import img500 from "./assets/ev/tour_toronto.webp";
import img501 from "./assets/ev/tour_london.webp";
import img502 from "./assets/ev/tour_paris.webp";
import img503 from "./assets/ev/tour_berlin.webp";
import img504 from "./assets/ev/tour_amsterdam.webp";
import img505 from "./assets/ev/tour_madrid.webp";
import img506 from "./assets/ev/tour_milan.webp";
import img507 from "./assets/ev/tour_stockholm.webp";
import img508 from "./assets/ev/tour_helsinki.webp";
import img509 from "./assets/ev/tour_dubai.webp";
import img510 from "./assets/ev/tour_saopaulo.webp";
import img511 from "./assets/ev/fest_tw_dragonboat.webp";
import img512 from "./assets/ev/fest_tw_midautumn.webp";
import img513 from "./assets/ev/fest_tw_lunarnewyear.webp";
import img514 from "./assets/ev/fest_tw_lantern.webp";
import img515 from "./assets/ev/fest_tw_mazu.webp";
import img516 from "./assets/ev/fest_jp_sakura.webp";
import img517 from "./assets/ev/fest_jp_matsuri.webp";
import img518 from "./assets/ev/fest_jp_snow.webp";
import img519 from "./assets/ev/fest_th_songkran.webp";
import img520 from "./assets/ev/fest_in_diwali.webp";
import img521 from "./assets/ev/fest_br_carnival.webp";
import img522 from "./assets/ev/fest_es_tomatina.webp";
import img523 from "./assets/ev/fest_mx_diademuertos.webp";
import img524 from "./assets/ev/fest_de_oktoberfest.webp";
import img525 from "./assets/ev/fest_vn_tet.webp";
import img526 from "./assets/ev/fest_us_july4.webp";
import img527 from "./assets/ev/fest_nl_tulip.webp";
import img528 from "./assets/ev/fest_kr_lantern.webp";
import img529 from "./assets/ev/act_th_edm.webp";
import img530 from "./assets/ev/act_tw_megaport.webp";
import img531 from "./assets/ev/act_jp_fujirock.webp";
import img532 from "./assets/ev/act_uk_glastonbury.webp";
import img533 from "./assets/ev/act_kr_kpop.webp";
import img534 from "./assets/ev/act_tw_balloon.webp";
import img535 from "./assets/ev/act_tw_penghu_fireworks.webp";
import img536 from "./assets/ev/act_ca_winterlude.webp";
import img537 from "./assets/ev/act_au_vivid.webp";
import img538 from "./assets/ev/act_tw_sand.webp";
import img539 from "./assets/ev/act_id_kite.webp";
import img540 from "./assets/ev/act_us_marathon.webp";
import img541 from "./assets/ev/act_au_surf.webp";
import img542 from "./assets/ev/act_ch_ski.webp";
import img543 from "./assets/ev/act_nz_stargazing.webp";
import img544 from "./assets/ev/act_in_holi.webp";
import img545 from "./assets/ev/act_fr_fashionweek.webp";
import img546 from "./assets/ev/act_jp_awadance.webp";

import img547 from "./assets/ev/scene_music_store.webp";
import img548 from "./assets/ev/scene_effector.webp";
import img549 from "./assets/ev/scene_strap.webp";
import img550 from "./assets/ev/scene_payday.webp";
import img551 from "./assets/ev/scene_after_school.webp";
import img552 from "./assets/ev/scene_new_clothes.webp";
import img553 from "./assets/ev/scene_mic_stand.webp";
import img554 from "./assets/ev/scene_new_amp.webp";
import img555 from "./assets/ev/scene_amp_home.webp";
import img556 from "./assets/ev/scene_first_live.webp";
import img557 from "./assets/ev/scene_encore.webp";
import img558 from "./assets/ev/scene_rain_live.webp";
import img559 from "./assets/ev/scene_dream_stage.webp";
import img560 from "./assets/ev/scene_dream.webp";
import img561 from "./assets/ev/scene_voice_care.webp";
import img562 from "./assets/ev/scene_ballad.webp";
import img563 from "./assets/ev/scene_tuner_app.webp";
import img564 from "./assets/ev/scene_walk_park.webp";
import img565 from "./assets/ev/scene_stationery.webp";
import img566 from "./assets/ev/scene_record_store.webp";
import img567 from "./assets/ev/scene_season_song.webp";
import img568 from "./assets/ev/scene_weather_talk.webp";
import img569 from "./assets/ev/scene_make_up.webp";
import img570 from "./assets/ev/scene_closing2.webp";
import img571 from "./assets/ev/battlew2_confetti.webp";
import img572 from "./assets/ev/battlew2_trophy.webp";
import img573 from "./assets/ev/battlew2_hug.webp";
import img574 from "./assets/ev/battlew2_flowers.webp";
import img575 from "./assets/ev/battlew2_jump.webp";
import img576 from "./assets/ev/battlew2_sunrise.webp";
import img577 from "./assets/ev/scene_vinyl.webp";
import img578 from "./assets/ev/battlel2_review.webp";
import img579 from "./assets/ev/battlel2_watching.webp";
import img580 from "./assets/ev/scene_backstage_photo.webp";
import img581 from "./assets/ev/scene_toast.webp";
import img582 from "./assets/ev/scene_demo_studio.webp";
import img583 from "./assets/ev/scene_club_ensemble.webp";
import img584 from "./assets/ev/battlew2_sunset_walk.webp";
import img585 from "./assets/ev/battlel2_hands.webp";
import img586 from "./assets/ev/battlel2_empty_stage.webp";
import img587 from "./assets/ev/scene_fan_letter.webp";
import img588 from "./assets/ev/scene_tea_meeting.webp";
import img589 from "./assets/ev/scene_class_photo.webp";
import img590 from "./assets/ev/mount_fuji.webp";
import img591 from "./assets/ev/mount_yushan.webp";
import img592 from "./assets/ev/mount_matterhorn.webp";
import img593 from "./assets/ev/mount_everest.webp";
import img594 from "./assets/ev/mount_kilimanjaro.webp";
import img595 from "./assets/ev/mount_machupicchu.webp";
import img596 from "./assets/ev/mount_halfdome.webp";
import img597 from "./assets/ev/mount_huangshan.webp";
import img598 from "./assets/ev/mount_mtcook.webp";
import img599 from "./assets/ev/mount_kirkjufell.webp";
import img600 from "./assets/ev/mount_hallasan.webp";
import img601 from "./assets/ev/mount_montblanc.webp";
import img602 from "./assets/ev/beach_okinawa.webp";
import img603 from "./assets/ev/beach_kenting.webp";
import img604 from "./assets/ev/beach_phuket.webp";
import img605 from "./assets/ev/beach_bali.webp";
import img606 from "./assets/ev/beach_bondi.webp";
import img607 from "./assets/ev/beach_waikiki.webp";
import img608 from "./assets/ev/beach_maldives.webp";
import img609 from "./assets/ev/beach_santorini.webp";
import img610 from "./assets/ev/beach_copacabana.webp";
import img611 from "./assets/ev/beach_haeundae.webp";
import img612 from "./assets/ev/mall_taipei101.webp";
import img613 from "./assets/ev/mall_ginza.webp";
import img614 from "./assets/ev/mall_myeongdong.webp";
import img615 from "./assets/ev/mall_harbourcity.webp";
import img616 from "./assets/ev/mall_orchard.webp";
import img617 from "./assets/ev/mall_lafayette.webp";
import img618 from "./assets/ev/mall_harrods.webp";
import img619 from "./assets/ev/mall_fifthave.webp";
import img620 from "./assets/ev/club_shimokitazawa.webp";
import img621 from "./assets/ev/club_shinsaibashi.webp";
import img622 from "./assets/ev/club_hongdae.webp";
import img623 from "./assets/ev/club_xinyi.webp";
import img624 from "./assets/ev/club_lankwaifong.webp";
import img625 from "./assets/ev/club_khaosan.webp";
import img626 from "./assets/ev/club_soho.webp";
import img627 from "./assets/ev/club_brooklyn.webp";
import img628 from "./assets/ev/joint_stardust.webp";
import img629 from "./assets/ev/joint_neon.webp";
import img630 from "./assets/ev/joint_blues.webp";
import img631 from "./assets/ev/joint_symphony.webp";
import img632 from "./assets/ev/joint_aurora.webp";
import img633 from "./assets/ev/joint_idol.webp";
import img634 from "./assets/ev/joint_fog.webp";
import img635 from "./assets/ev/joint_samba.webp";
import img636 from "./assets/ev/joint_bollywood.webp";
import img637 from "./assets/ev/joint_folk.webp";
import img638 from "./assets/ev/joint_broadway.webp";
import img639 from "./assets/ev/joint_sahara.webp";
import img640 from "./assets/ev/baiyue_yushan_main.webp";
import img641 from "./assets/ev/baiyue_xueshan.webp";
import img642 from "./assets/ev/baiyue_xiuguluan.webp";
import img643 from "./assets/ev/baiyue_nanhu.webp";
import img644 from "./assets/ev/baiyue_yushan_east.webp";
import img645 from "./assets/ev/baiyue_qilai_north.webp";
import img646 from "./assets/ev/baiyue_hehuan_main.webp";
import img647 from "./assets/ev/baiyue_hehuan_east.webp";
import img648 from "./assets/ev/baiyue_hehuan_north.webp";
import img649 from "./assets/ev/baiyue_shimen.webp";
import img650 from "./assets/ev/baiyue_sancha.webp";
import img651 from "./assets/ev/baiyue_xiangyang.webp";
import img652 from "./assets/ev/baiyue_beidawu.webp";
import img653 from "./assets/ev/baiyue_guanshan.webp";
import img654 from "./assets/ev/baiyue_taguan.webp";
import img655 from "./assets/ev/baiyue_kuhanuoxin.webp";
import img656 from "./assets/ev/baiyue_bilu.webp";
import img657 from "./assets/ev/baiyue_yangtou.webp";
import img658 from "./assets/ev/baiyue_pingfeng.webp";
import img659 from "./assets/ev/baiyue_baigu.webp";
import img660 from "./assets/ev/baiyue_pintian.webp";
import img661 from "./assets/ev/baiyue_taoshan.webp";
import img662 from "./assets/ev/baiyue_zhijiayang.webp";
import img663 from "./assets/ev/baiyue_dabajian.webp";
import img664 from "./assets/ev/baiyue_xiaobajian.webp";
import img665 from "./assets/ev/baiyue_qilai_south.webp";
import img666 from "./assets/ev/baiyue_junda.webp";
import img667 from "./assets/ev/craft_resin.webp";
import img668 from "./assets/ev/craft_candle.webp";
import img669 from "./assets/ev/craft_soap.webp";
import img670 from "./assets/ev/craft_wool_felt.webp";
import img671 from "./assets/ev/craft_leather.webp";
import img672 from "./assets/ev/craft_wood_stool.webp";
import img673 from "./assets/ev/craft_bead.webp";
import img674 from "./assets/ev/craft_embroidery.webp";
import img675 from "./assets/ev/craft_knit.webp";
import img676 from "./assets/ev/craft_crochet.webp";
import img677 from "./assets/ev/craft_shrink.webp";
import img678 from "./assets/ev/craft_mosaic.webp";
import img679 from "./assets/ev/craft_terrarium.webp";
import img680 from "./assets/ev/craft_macrame.webp";
import img681 from "./assets/ev/craft_stamp.webp";
import img682 from "./assets/ev/craft_paper_quill.webp";
import img683 from "./assets/ev/craft_origami.webp";
import img684 from "./assets/ev/craft_snow_globe.webp";
import img685 from "./assets/ev/craft_tufting.webp";
import img686 from "./assets/ev/craft_perfume.webp";
import img687 from "./assets/ev/pet_dog_walk.webp";
import img688 from "./assets/ev/pet_dog_bath.webp";
import img689 from "./assets/ev/pet_cat_groom.webp";
import img690 from "./assets/ev/pet_rabbit.webp";
import img691 from "./assets/ev/pet_hamster.webp";
import img692 from "./assets/ev/pet_parrot.webp";
import img693 from "./assets/ev/pet_goldfish.webp";
import img694 from "./assets/ev/pet_turtle.webp";
import img695 from "./assets/ev/pet_hedgehog.webp";
import img696 from "./assets/ev/pet_gecko.webp";
import img697 from "./assets/ev/pet_ferret.webp";
import img698 from "./assets/ev/pet_guinea_pig.webp";
import img699 from "./assets/ev/pet_chinchilla.webp";
import img700 from "./assets/ev/pet_axolotl.webp";
import img701 from "./assets/ev/pet_betta.webp";
import img702 from "./assets/ev/pet_hermit_crab.webp";
import img703 from "./assets/ev/pet_finch.webp";
import img704 from "./assets/ev/pet_sugar_glider.webp";
import img705 from "./assets/ev/pet_mini_pig.webp";
import img706 from "./assets/ev/pet_goat_kid.webp";
import img707 from "./assets/ev/trad_indigo.webp";
import img708 from "./assets/ev/trad_lacquer.webp";
import img709 from "./assets/ev/trad_bamboo_basket.webp";
import img710 from "./assets/ev/trad_rush_hat.webp";
import img711 from "./assets/ev/trad_paper_cut.webp";
import img712 from "./assets/ev/trad_calligraphy.webp";
import img713 from "./assets/ev/trad_seal_carve.webp";
import img714 from "./assets/ev/trad_dough_figure.webp";
import img715 from "./assets/ev/trad_sugar_paint.webp";
import img716 from "./assets/ev/trad_shadow_puppet.webp";
import img717 from "./assets/ev/trad_lantern_frame.webp";
import img718 from "./assets/ev/trad_folding_fan.webp";
import img719 from "./assets/ev/trad_loom.webp";
import img720 from "./assets/ev/trad_gilding.webp";
import img721 from "./assets/ev/trad_cloisonne.webp";
import img722 from "./assets/ev/trad_wood_carve.webp";
import img723 from "./assets/ev/trad_porcelain_paint.webp";
import img724 from "./assets/ev/trad_rattan_chair.webp";
import img725 from "./assets/ev/trad_ink_making.webp";
import img726 from "./assets/ev/trad_paper_making.webp";
import img727 from "./assets/ev/sci_microscope.webp";
import img728 from "./assets/ev/sci_volcano.webp";
import img729 from "./assets/ev/sci_crystal.webp";
import img730 from "./assets/ev/sci_ph_indicator.webp";
import img731 from "./assets/ev/sci_circuit.webp";
import img732 from "./assets/ev/sci_magnet.webp";
import img733 from "./assets/ev/sci_buoyancy.webp";
import img734 from "./assets/ev/sci_pendulum.webp";
import img735 from "./assets/ev/sci_pulley.webp";
import img736 from "./assets/ev/sci_paper_bridge.webp";
import img737 from "./assets/ev/sci_water_rocket.webp";
import img738 from "./assets/ev/sci_solar_car.webp";
import img739 from "./assets/ev/sci_wind_turbine.webp";
import img740 from "./assets/ev/sci_rain_gauge.webp";
import img741 from "./assets/ev/sci_plant_light.webp";
import img742 from "./assets/ev/sci_butterfly.webp";
import img743 from "./assets/ev/sci_fossil.webp";
import img744 from "./assets/ev/sci_rock_hardness.webp";
import img745 from "./assets/ev/sci_sound_wave.webp";
import img746 from "./assets/ev/sci_strawberry_dna.webp";
import img747 from "./assets/ev/tw3_w2_bitan.webp";
import img748 from "./assets/ev/tw3_w2_zhengbin.webp";
import img749 from "./assets/ev/tw3_w2_caowudao.webp";
import img750 from "./assets/ev/tw3_w2_dagou_consulate.webp";
import img751 from "./assets/ev/jp3_w2_asahikawa_zoo.webp";
import img752 from "./assets/ev/jp3_w2_yakushima.webp";
import img753 from "./assets/ev/jp3_w2_inuyama_castle.webp";
import img754 from "./assets/ev/onsen3_w2_suao_cold.webp";
import img755 from "./assets/ev/onsen3_w2_nozawa.webp";
import img756 from "./assets/ev/onsen3_w2_tsukioka.webp";
import img757 from "./assets/ev/onsen3_w2_naruko.webp";
import img758 from "./assets/ev/craft_glass_blowing.webp";
import img759 from "./assets/ev/craft_wire_ring.webp";
import img760 from "./assets/ev/craft_patchwork_bag.webp";
import img761 from "./assets/ev/pet_capybara.webp";
import img762 from "./assets/ev/pet_meerkat.webp";
import img763 from "./assets/ev/pet_mini_horse.webp";
import img764 from "./assets/ev/trad_tinware.webp";
import img765 from "./assets/ev/trad_lacquer_thread.webp";
import img766 from "./assets/ev/trad_wooden_top.webp";
import img767 from "./assets/ev/sci_dry_ice.webp";
import img768 from "./assets/ev/sci_maglev.webp";
import img769 from "./assets/ev/sci_prism.webp";
import img770 from "./assets/ev/world_w2_iceland_black_beach.webp";
import img771 from "./assets/ev/world_w2_rainbow_mountain.webp";
import img772 from "./assets/ev/world_w2_petra.webp";
import img773 from "./assets/ev/fest_w2_thai_loi_krathong.webp";
import img774 from "./assets/ev/fest_w2_korea_mud.webp";
import img775 from "./assets/ev/garden_rose_graft.webp";
import img776 from "./assets/ev/garden_hydrangea_color.webp";
import img777 from "./assets/ev/garden_succulent_leaf.webp";
import img778 from "./assets/ev/garden_bonsai_pine.webp";
import img779 from "./assets/ev/garden_orchid_repot.webp";
import img780 from "./assets/ev/garden_seedling_tray.webp";
import img781 from "./assets/ev/garden_compost.webp";
import img782 from "./assets/ev/garden_vine_trellis.webp";
import img783 from "./assets/ev/garden_flower_bed_stone.webp";
import img784 from "./assets/ev/garden_insect_hotel.webp";
import img785 from "./assets/ev/garden_pressed_flower.webp";
import img786 from "./assets/ev/board_go_game.webp";
import img787 from "./assets/ev/board_rummikub.webp";
import img788 from "./assets/ev/board_jigsaw.webp";
import img789 from "./assets/ev/board_sudoku.webp";
import img790 from "./assets/ev/board_rubiks_cube.webp";
import img791 from "./assets/ev/board_settler_board.webp";
import img792 from "./assets/ev/board_coop_mystery.webp";
import img793 from "./assets/ev/board_jenga.webp";
import img794 from "./assets/ev/board_memory_match.webp";
import img795 from "./assets/ev/board_word_tiles.webp";
import img796 from "./assets/ev/astro_planetarium.webp";
import img797 from "./assets/ev/astro_meteor_picnic.webp";
import img798 from "./assets/ev/astro_moon_phase_log.webp";
import img799 from "./assets/ev/astro_sundial.webp";
import img800 from "./assets/ev/astro_star_chart.webp";
import img801 from "./assets/ev/astro_mars_rover.webp";
import img802 from "./assets/ev/astro_space_station_dock.webp";
import img803 from "./assets/ev/astro_meteorite.webp";
import img804 from "./assets/ev/astro_solar_eclipse.webp";
import img805 from "./assets/ev/astro_orrery.webp";
import img806 from "./assets/ev/farm_rice_transplant.webp";
import img807 from "./assets/ev/farm_milking_cow.webp";
import img808 from "./assets/ev/farm_collect_eggs.webp";
import img809 from "./assets/ev/farm_honey_harvest.webp";
import img810 from "./assets/ev/farm_mango_bagging.webp";
import img811 from "./assets/ev/farm_sun_dry_grain.webp";
import img812 from "./assets/ev/farm_tea_picking.webp";
import img813 from "./assets/ev/farm_irrigation_ditch.webp";
import img814 from "./assets/ev/farm_rice_milling.webp";
import img815 from "./assets/ev/farm_scarecrow.webp";

export const EV_IMAGES: Record<string, string> = {
  battlel_01: img0,
  battlel_02: img1,
  battlel_03: img2,
  battlel_04: img3,
  battlel_05: img4,
  battlel_06: img5,
  battlel_07: img6,
  battlel_08: img7,
  battlel_09: img8,
  battlew_01: img9,
  battlew_02: img10,
  battlew_03: img11,
  battlew_04: img12,
  battlew_05: img13,
  battlew_06: img14,
  battlew_07: img15,
  battlew_08: img16,
  battlew_09: img17,
  jp3_adachi: img18,
  jp3_amaharashi: img19,
  jp3_aoshima: img20,
  jp3_azumino: img21,
  jp3_eiheiji: img22,
  jp3_geibikei: img23,
  jp3_higashichaya: img24,
  jp3_inasayama: img25,
  jp3_itoshima: img26,
  jp3_jigokudani: img27,
  jp3_kegon: img28,
  jp3_kifune: img29,
  jp3_kintaikyo: img30,
  jp3_kitano: img31,
  jp3_kiyotsu: img32,
  jp3_kokusai: img33,
  jp3_kouri: img34,
  jp3_kumoba: img35,
  jp3_motosuko: img36,
  jp3_nagoya: img37,
  jp3_odaiba: img38,
  jp3_oirase: img39,
  jp3_ouchi: img40,
  jp3_owakudani: img41,
  jp3_shimanto: img42,
  jp3_shirahama: img43,
  jp3_shonan: img44,
  jp3_skytree: img45,
  jp3_togetsukyo: img46,
  jp3_toya: img47,
  jp3_tsutenkaku: img48,
  jp3_wakakusa: img49,
  jp3_yamadera: img50,
  jp3_yanesen: img51,
  jp3_yokohama_akarenga: img52,
  jp3_zao_fox: img53,
  jp_aizuwakamatsu: img54,
  jp_akihabara: img55,
  jp_aomori_nebuta: img56,
  jp_arita: img57,
  jp_asahiyama_zoo: img58,
  jp_asakusa: img59,
  jp_aso: img60,
  jp_atami: img61,
  jp_awaji: img62,
  jp_beppu_hells: img63,
  jp_biei_blue_pond: img64,
  jp_biwako: img65,
  jp_dazaifu: img66,
  jp_enoshima: img67,
  jp_fukuoka_yatai: img68,
  jp_fukuroda: img69,
  jp_furano: img70,
  jp_fushimi_inari: img71,
  jp_gion: img72,
  jp_hakodate: img73,
  jp_hakone_lake: img74,
  jp_harajuku: img75,
  jp_himeji: img76,
  jp_hiraizumi: img77,
  jp_hirosaki: img78,
  jp_hiroshima: img79,
  jp_ikaho: img80,
  jp_ise: img81,
  jp_ishigaki: img82,
  jp_iya_bridge: img83,
  jp_izumo: img84,
  jp_kakunodate: img85,
  jp_kamakura: img86,
  jp_kamikochi: img87,
  jp_kanazawa: img88,
  jp_karuizawa: img89,
  jp_katsurahama: img90,
  jp_kawagoe: img91,
  jp_kawaguchiko: img92,
  jp_kichijoji: img93,
  jp_kiyomizu: img94,
  jp_kobe: img95,
  jp_kotohira: img96,
  jp_koyasan: img97,
  jp_kumamoto: img98,
  jp_kurashiki: img99,
  jp_kurobe: img100,
  jp_matsue: img101,
  jp_matsumoto: img102,
  jp_matsushima: img103,
  jp_miyajima: img104,
  jp_miyakojima: img105,
  jp_nagasaki: img106,
  jp_nagatoro: img107,
  jp_nara_deer: img108,
  jp_naritasan: img109,
  jp_naruto: img110,
  jp_nikko: img111,
  jp_noboribetsu: img112,
  jp_okayama: img113,
  jp_okinawa_aquarium: img114,
  jp_omicho: img115,
  jp_onomichi: img116,
  jp_onsen_arima: img117,
  jp_onsen_beppu_egg: img118,
  jp_onsen_dogo: img119,
  jp_onsen_gero: img120,
  jp_onsen_ginzan: img121,
  jp_onsen_kinosaki: img122,
  jp_onsen_nyuto: img123,
  jp_osaka_castle: img124,
  jp_oshino: img125,
  jp_otaru: img126,
  jp_sado: img127,
  jp_sakurajima: img128,
  jp_sendai: img129,
  jp_shibuya: img130,
  jp_shirakawago: img131,
  jp_shiretoko: img132,
  jp_shodoshima: img133,
  jp_shuri: img134,
  jp_takachiho: img135,
  jp_takaosan: img136,
  jp_takayama: img137,
  jp_taketomi: img138,
  jp_todaiji: img139,
  jp_tojinbo: img140,
  jp_tottori: img141,
  jp_tsunoshima: img142,
  jp_ueno: img143,
  jp_uji: img144,
  jp_yokohama: img145,
  jp_zenkoji: img146,
  live3_01: img147,
  live3_02: img148,
  live3_03: img149,
  live3_04: img150,
  live3_05: img151,
  live3_06: img152,
  live3_07: img153,
  live3_08: img154,
  live3_09: img155,
  live3_10: img156,
  live3_11: img157,
  live3_12: img158,
  live3_13: img159,
  live3_14: img160,
  live3_15: img161,
  live3_16: img162,
  live3_17: img163,
  live3_18: img164,
  onsen3_akiu: img165,
  onsen3_antong: img166,
  onsen3_dongpu: img167,
  onsen3_hongye: img168,
  onsen3_ibusuki: img169,
  onsen3_jozankei: img170,
  onsen3_kinugawa: img171,
  onsen3_kurokawa: img172,
  onsen3_noboribetsu: img173,
  onsen3_ruisui: img174,
  onsen3_shirahama: img175,
  onsen3_shuzenji: img176,
  onsen3_sichongxi: img177,
  onsen3_taian: img178,
  onsen3_ureshino: img179,
  onsen3_wulai: img180,
  onsen3_yangmingshan: img181,
  onsen3_zao: img182,
  scene_after_live: img183,
  scene_album: img184,
  scene_arrangement: img185,
  scene_backstage: img186,
  scene_baking: img187,
  scene_bath: img188,
  scene_birthday: img189,
  scene_bocchi_box: img190,
  scene_bocchi_shift: img191,
  scene_breakfast: img192,
  scene_cat: img193,
  scene_change_strings: img194,
  scene_cleaning: img195,
  scene_closing: img196,
  scene_club_recruit: img197,
  scene_club_room: img198,
  scene_convenience: img199,
  scene_cooking_fail: img200,
  scene_dance: img201,
  scene_demo_record: img202,
  scene_diary: img203,
  scene_drink_menu: img204,
  scene_festival_cafe: img205,
  scene_festival_prep: img206,
  scene_gift: img207,
  scene_graduation: img208,
  scene_group_chat: img209,
  scene_gym: img210,
  scene_hair_tie: img211,
  scene_homework: img212,
  scene_icecream: img213,
  scene_kita_aura: img214,
  scene_letter: img215,
  scene_library: img216,
  scene_lunch_trade: img217,
  scene_merch: img218,
  scene_metronome: img219,
  scene_music_class: img220,
  scene_night_market: img221,
  scene_nijika_photo: img222,
  scene_oversleep: img223,
  scene_package: img224,
  scene_photo_walk: img225,
  scene_playlist: img226,
  scene_poster_wall: img227,
  scene_promise: img228,
  scene_rain_commute: img229,
  scene_rain_window: img230,
  scene_rainbow: img231,
  scene_ramen: img232,
  scene_relay: img233,
  scene_rooftop: img234,
  scene_ryo_borrow: img235,
  scene_ryo_nap: img236,
  scene_school_lunch: img237,
  scene_selfie: img238,
  scene_sleepy: img239,
  scene_soundcheck: img240,
  scene_starry: img241,
  scene_stream_qa: img242,
  scene_street_live: img243,
  scene_study: img244,
  scene_sunset_classroom: img245,
  scene_tea_party: img246,
  scene_tidy: img247,
  scene_wardrobe: img248,
  scene_watering: img249,
  story3_01: img250,
  story3_02: img251,
  story3_03: img252,
  story3_04: img253,
  story3_05: img254,
  story3_06: img255,
  story3_07: img256,
  story3_08: img257,
  story3_09: img258,
  tw2_aowanda: img259,
  tw2_beigang: img260,
  tw2_beipu: img261,
  tw2_checheng: img262,
  tw2_chimei: img263,
  tw2_chishang: img264,
  tw2_cijin_lighthouse: img265,
  tw2_donggang: img266,
  tw2_dongyin_lighthouse: img267,
  tw2_fan_depot: img268,
  tw2_fuguijiao: img269,
  tw2_fushoushan: img270,
  tw2_golden_falls: img271,
  tw2_guangfu_sugar: img272,
  tw2_guanwu: img273,
  tw2_guanziling: img274,
  tw2_guguan: img275,
  tw2_hengchun: img276,
  tw2_houtong_cats: img277,
  tw2_jiji: img278,
  tw2_jinshan: img279,
  tw2_jiuzhize: img280,
  tw2_kinmen_tunnel: img281,
  tw2_lanyu_sunrise: img282,
  tw2_lintienshan: img283,
  tw2_liuqiu: img284,
  tw2_liushidan: img285,
  tw2_longpan: img286,
  tw2_longteng: img287,
  tw2_lotus_pond: img288,
  tw2_luye: img289,
  tw2_maolin_butterflies: img290,
  tw2_meiling_fireflies: img291,
  tw2_meinong: img292,
  tw2_nanliao: img293,
  tw2_neiwan: img294,
  tw2_penghu_basalt: img295,
  tw2_penghu_hearts: img296,
  tw2_pingxi_lantern: img297,
  tw2_qigu_salt: img298,
  tw2_qinbi: img299,
  tw2_qingjing: img300,
  tw2_qingtiangang: img301,
  tw2_rainbow_village: img302,
  tw2_shengxing: img303,
  tw2_shenkeng: img304,
  tw2_shennong_street: img305,
  tw2_shimen_cave: img306,
  tw2_sicao: img307,
  tw2_taimari_station: img308,
  tw2_taiping_mountain: img309,
  tw2_tianwei: img310,
  tw2_wanggong: img311,
  tw2_wufeng_lin: img312,
  tw2_wulai: img313,
  tw2_wuling: img314,
  tw2_wutai: img315,
  tw2_xiangshan: img316,
  tw2_xiaowulai: img317,
  tw2_xitou: img318,
  tw2_xuhai: img319,
  tw2_yehliu: img320,
  tw2_yilan_arts: img321,
  tw2_yinyang_sea: img322,
  tw2_yunshanshui: img323,
  tw2_zhenxibao: img324,
  tw2_zhiben: img325,
  tw2_zhinan_temple: img326,
  tw3_aquarium: img327,
  tw3_baguashan: img328,
  tw3_blueprint: img329,
  tw3_dadaocheng: img330,
  tw3_daqiu: img331,
  tw3_daxi: img332,
  tw3_dongdamen: img333,
  tw3_duoliang: img334,
  tw3_formosa: img335,
  tw3_fugang: img336,
  tw3_hehuanshan: img337,
  tw3_heping: img338,
  tw3_hinoki: img339,
  tw3_hsinchu: img340,
  tw3_huoyanshan: img341,
  tw3_huwei: img342,
  tw3_jimmy: img343,
  tw3_juguang: img344,
  tw3_keelung: img345,
  tw3_laomei: img346,
  tw3_liyu: img347,
  tw3_luce: img348,
  tw3_luodong: img349,
  tw3_maokong: img350,
  tw3_miyahara: img351,
  tw3_nanzhuang: img352,
  tw3_penghu_bridge: img353,
  tw3_puli: img354,
  tw3_shengli: img355,
  tw3_shenji: img356,
  tw3_shilin: img357,
  tw3_shimen_dam: img358,
  tw3_south_palace: img359,
  tw3_weiwuying: img360,
  tw3_yuguang: img361,
  tw3_zhuzihu: img362,
  tw_anping: img363,
  tw_beitou: img364,
  tw_danshui: img365,
  tw_fengjia: img366,
  tw_green_island: img367,
  tw_guishan: img368,
  tw_jiaoxi: img369,
  tw_jiufen: img370,
  tw_kinmen: img371,
  tw_lukang: img372,
  tw_matsu: img373,
  tw_penghu: img374,
  tw_pier2: img375,
  tw_qixingtan: img376,
  tw_raohe: img377,
  tw_sunmoon: img378,
  coast_dajia_zhenlan: img379,
  coast_dajia_tiezhen: img380,
  coast_dajia_wenchang: img381,
  coast_dajia_rinan_station: img382,
  coast_dajia_songbai_port: img383,
  coast_dajia_bridge: img384,
  coast_dajia_yongxin: img385,
  coast_daan_beach: img386,
  coast_daan_mazu_park: img387,
  coast_daan_turtle_park: img388,
  coast_daan_wenliao_port: img389,
  coast_daan_estuary: img390,
  coast_daan_egret_forest: img391,
  coast_daan_watershield: img392,
  coast_waipu_wangyou_valley: img393,
  coast_waipu_stone_park: img394,
  coast_waipu_tung_trail: img395,
  coast_waipu_golden_tunnel: img396,
  coast_waipu_hujiao_market: img397,
  coast_waipu_wangyou_bus: img398,
  coast_waipu_hsr_view: img399,
  coast_qingshui_gaomei: img400,
  coast_qingshui_military_village: img401,
  coast_qingshui_aofengshan: img402,
  coast_qingshui_niumatou: img403,
  coast_qingshui_station: img404,
  coast_qingshui_ghost_cave: img405,
  coast_qingshui_art_center: img406,
  coast_shalu_dream_street: img407,
  coast_shalu_meiren_village: img408,
  coast_shalu_station: img409,
  coast_shalu_shenbo_library: img410,
  coast_shalu_luliao_market: img411,
  coast_shalu_yuhuang_temple: img412,
  coast_shalu_scenic_trail: img413,
  coast_wuqi_fishing_port: img414,
  coast_wuqi_taichung_port: img415,
  coast_wuqi_old_street: img416,
  coast_wuqi_culture_house: img417,
  coast_wuqi_dingyuliao_park: img418,
  coast_wuqi_outlet: img419,
  coast_wuqi_ocean_museum: img420,
  coast_longjing_lishui_port: img421,
  coast_longjing_zhukeng_trail: img422,
  coast_longjing_station: img423,
  coast_longjing_dragon_well: img424,
  coast_longjing_lishui_station: img425,
  coast_longjing_wind_turbines: img426,
  coast_longjing_wu_river_mouth: img427,
  coast_dadu_huangxi_academy: img428,
  coast_dadu_zhuifen_station: img429,
  coast_dadu_station: img430,
  coast_dadu_great_wall_trail: img431,
  coast_dadu_blue_road: img432,
  coast_dadu_ruijing_village: img433,
  coast_dadu_estuary_wetland: img434,
  world_paris: img435,
  world_london: img436,
  world_rome: img437,
  world_venice: img438,
  world_santorini: img439,
  world_barcelona: img440,
  world_amsterdam: img441,
  world_prague: img442,
  world_vienna: img443,
  world_swiss_alps: img444,
  world_iceland: img445,
  world_norway_fjord: img446,
  world_newyork: img447,
  world_sanfrancisco: img448,
  world_grandcanyon: img449,
  world_hawaii: img450,
  world_banff: img451,
  world_machupicchu: img452,
  world_rio: img453,
  world_sydney: img454,
  world_greatbarrier: img455,
  world_bali: img456,
  world_bangkok: img457,
  world_singapore: img458,
  world_kualalumpur: img459,
  world_hongkong: img460,
  world_seoul: img461,
  world_busan: img462,
  world_hanoi: img463,
  world_danang: img464,
  world_angkor: img465,
  world_tajmahal: img466,
  world_dubai: img467,
  world_cappadocia: img468,
  world_cairo: img469,
  world_marrakech: img470,
  world_capetown: img471,
  world_queenstown: img472,
  tour_tokyo: img473,
  tour_osaka: img474,
  tour_nagoya: img475,
  tour_sapporo: img476,
  tour_fukuoka: img477,
  tour_sendai: img478,
  tour_yokohama: img479,
  tour_kobe: img480,
  tour_kyoto: img481,
  tour_hiroshima: img482,
  tour_taipei: img483,
  tour_taichung: img484,
  tour_kaohsiung: img485,
  tour_tainan: img486,
  tour_seoul: img487,
  tour_busan: img488,
  tour_hongkong: img489,
  tour_singapore: img490,
  tour_bangkok: img491,
  tour_kualalumpur: img492,
  tour_jakarta: img493,
  tour_manila: img494,
  tour_sydney: img495,
  tour_melbourne: img496,
  tour_losangeles: img497,
  tour_newyork: img498,
  tour_chicago: img499,
  tour_toronto: img500,
  tour_london: img501,
  tour_paris: img502,
  tour_berlin: img503,
  tour_amsterdam: img504,
  tour_madrid: img505,
  tour_milan: img506,
  tour_stockholm: img507,
  tour_helsinki: img508,
  tour_dubai: img509,
  tour_saopaulo: img510,
  fest_tw_dragonboat: img511,
  fest_tw_midautumn: img512,
  fest_tw_lunarnewyear: img513,
  fest_tw_lantern: img514,
  fest_tw_mazu: img515,
  fest_jp_sakura: img516,
  fest_jp_matsuri: img517,
  fest_jp_snow: img518,
  fest_th_songkran: img519,
  fest_in_diwali: img520,
  fest_br_carnival: img521,
  fest_es_tomatina: img522,
  fest_mx_diademuertos: img523,
  fest_de_oktoberfest: img524,
  fest_vn_tet: img525,
  fest_us_july4: img526,
  fest_nl_tulip: img527,
  fest_kr_lantern: img528,
  act_th_edm: img529,
  act_tw_megaport: img530,
  act_jp_fujirock: img531,
  act_uk_glastonbury: img532,
  act_kr_kpop: img533,
  act_tw_balloon: img534,
  act_tw_penghu_fireworks: img535,
  act_ca_winterlude: img536,
  act_au_vivid: img537,
  act_tw_sand: img538,
  act_id_kite: img539,
  act_us_marathon: img540,
  act_au_surf: img541,
  act_ch_ski: img542,
  act_nz_stargazing: img543,
  act_in_holi: img544,
  act_fr_fashionweek: img545,
  act_jp_awadance: img546,
  scene_music_store: img547,
  scene_effector: img548,
  scene_strap: img549,
  scene_payday: img550,
  scene_after_school: img551,
  scene_new_clothes: img552,
  scene_mic_stand: img553,
  scene_new_amp: img554,
  scene_amp_home: img555,
  scene_first_live: img556,
  scene_encore: img557,
  scene_rain_live: img558,
  scene_dream_stage: img559,
  scene_dream: img560,
  scene_voice_care: img561,
  scene_ballad: img562,
  scene_tuner_app: img563,
  scene_walk_park: img564,
  scene_stationery: img565,
  scene_record_store: img566,
  scene_season_song: img567,
  scene_weather_talk: img568,
  scene_make_up: img569,
  scene_closing2: img570,
  battlew2_confetti: img571,
  battlew2_trophy: img572,
  battlew2_hug: img573,
  battlew2_flowers: img574,
  battlew2_jump: img575,
  battlew2_sunrise: img576,
  scene_vinyl: img577,
  battlel2_review: img578,
  battlel2_watching: img579,
  scene_backstage_photo: img580,
  scene_toast: img581,
  scene_demo_studio: img582,
  scene_club_ensemble: img583,
  battlew2_sunset_walk: img584,
  battlel2_hands: img585,
  battlel2_empty_stage: img586,
  scene_fan_letter: img587,
  scene_tea_meeting: img588,
  scene_class_photo: img589,
  mount_fuji: img590,
  mount_yushan: img591,
  mount_matterhorn: img592,
  mount_everest: img593,
  mount_kilimanjaro: img594,
  mount_machupicchu: img595,
  mount_halfdome: img596,
  mount_huangshan: img597,
  mount_mtcook: img598,
  mount_kirkjufell: img599,
  mount_hallasan: img600,
  mount_montblanc: img601,
  beach_okinawa: img602,
  beach_kenting: img603,
  beach_phuket: img604,
  beach_bali: img605,
  beach_bondi: img606,
  beach_waikiki: img607,
  beach_maldives: img608,
  beach_santorini: img609,
  beach_copacabana: img610,
  beach_haeundae: img611,
  mall_taipei101: img612,
  mall_ginza: img613,
  mall_myeongdong: img614,
  mall_harbourcity: img615,
  mall_orchard: img616,
  mall_lafayette: img617,
  mall_harrods: img618,
  mall_fifthave: img619,
  club_shimokitazawa: img620,
  club_shinsaibashi: img621,
  club_hongdae: img622,
  club_xinyi: img623,
  club_lankwaifong: img624,
  club_khaosan: img625,
  club_soho: img626,
  club_brooklyn: img627,
  joint_stardust: img628,
  joint_neon: img629,
  joint_blues: img630,
  joint_symphony: img631,
  joint_aurora: img632,
  joint_idol: img633,
  joint_fog: img634,
  joint_samba: img635,
  joint_bollywood: img636,
  joint_folk: img637,
  joint_broadway: img638,
  joint_sahara: img639,
  baiyue_yushan_main: img640,
  baiyue_xueshan: img641,
  baiyue_xiuguluan: img642,
  baiyue_nanhu: img643,
  baiyue_yushan_east: img644,
  baiyue_qilai_north: img645,
  baiyue_hehuan_main: img646,
  baiyue_hehuan_east: img647,
  baiyue_hehuan_north: img648,
  baiyue_shimen: img649,
  baiyue_sancha: img650,
  baiyue_xiangyang: img651,
  baiyue_beidawu: img652,
  baiyue_guanshan: img653,
  baiyue_taguan: img654,
  baiyue_kuhanuoxin: img655,
  baiyue_bilu: img656,
  baiyue_yangtou: img657,
  baiyue_pingfeng: img658,
  baiyue_baigu: img659,
  baiyue_pintian: img660,
  baiyue_taoshan: img661,
  baiyue_zhijiayang: img662,
  baiyue_dabajian: img663,
  baiyue_xiaobajian: img664,
  baiyue_qilai_south: img665,
  baiyue_junda: img666,
  craft_resin: img667,
  craft_candle: img668,
  craft_soap: img669,
  craft_wool_felt: img670,
  craft_leather: img671,
  craft_wood_stool: img672,
  craft_bead: img673,
  craft_embroidery: img674,
  craft_knit: img675,
  craft_crochet: img676,
  craft_shrink: img677,
  craft_mosaic: img678,
  craft_terrarium: img679,
  craft_macrame: img680,
  craft_stamp: img681,
  craft_paper_quill: img682,
  craft_origami: img683,
  craft_snow_globe: img684,
  craft_tufting: img685,
  craft_perfume: img686,
  pet_dog_walk: img687,
  pet_dog_bath: img688,
  pet_cat_groom: img689,
  pet_rabbit: img690,
  pet_hamster: img691,
  pet_parrot: img692,
  pet_goldfish: img693,
  pet_turtle: img694,
  pet_hedgehog: img695,
  pet_gecko: img696,
  pet_ferret: img697,
  pet_guinea_pig: img698,
  pet_chinchilla: img699,
  pet_axolotl: img700,
  pet_betta: img701,
  pet_hermit_crab: img702,
  pet_finch: img703,
  pet_sugar_glider: img704,
  pet_mini_pig: img705,
  pet_goat_kid: img706,
  trad_indigo: img707,
  trad_lacquer: img708,
  trad_bamboo_basket: img709,
  trad_rush_hat: img710,
  trad_paper_cut: img711,
  trad_calligraphy: img712,
  trad_seal_carve: img713,
  trad_dough_figure: img714,
  trad_sugar_paint: img715,
  trad_shadow_puppet: img716,
  trad_lantern_frame: img717,
  trad_folding_fan: img718,
  trad_loom: img719,
  trad_gilding: img720,
  trad_cloisonne: img721,
  trad_wood_carve: img722,
  trad_porcelain_paint: img723,
  trad_rattan_chair: img724,
  trad_ink_making: img725,
  trad_paper_making: img726,
  sci_microscope: img727,
  sci_volcano: img728,
  sci_crystal: img729,
  sci_ph_indicator: img730,
  sci_circuit: img731,
  sci_magnet: img732,
  sci_buoyancy: img733,
  sci_pendulum: img734,
  sci_pulley: img735,
  sci_paper_bridge: img736,
  sci_water_rocket: img737,
  sci_solar_car: img738,
  sci_wind_turbine: img739,
  sci_rain_gauge: img740,
  sci_plant_light: img741,
  sci_butterfly: img742,
  sci_fossil: img743,
  sci_rock_hardness: img744,
  sci_sound_wave: img745,
  sci_strawberry_dna: img746,
  tw3_w2_bitan: img747,
  tw3_w2_zhengbin: img748,
  tw3_w2_caowudao: img749,
  tw3_w2_dagou_consulate: img750,
  jp3_w2_asahikawa_zoo: img751,
  jp3_w2_yakushima: img752,
  jp3_w2_inuyama_castle: img753,
  onsen3_w2_suao_cold: img754,
  onsen3_w2_nozawa: img755,
  onsen3_w2_tsukioka: img756,
  onsen3_w2_naruko: img757,
  craft_glass_blowing: img758,
  craft_wire_ring: img759,
  craft_patchwork_bag: img760,
  pet_capybara: img761,
  pet_meerkat: img762,
  pet_mini_horse: img763,
  trad_tinware: img764,
  trad_lacquer_thread: img765,
  trad_wooden_top: img766,
  sci_dry_ice: img767,
  sci_maglev: img768,
  sci_prism: img769,
  world_w2_iceland_black_beach: img770,
  world_w2_rainbow_mountain: img771,
  world_w2_petra: img772,
  fest_w2_thai_loi_krathong: img773,
  fest_w2_korea_mud: img774,
  garden_rose_graft: img775,
  garden_hydrangea_color: img776,
  garden_succulent_leaf: img777,
  garden_bonsai_pine: img778,
  garden_orchid_repot: img779,
  garden_seedling_tray: img780,
  garden_compost: img781,
  garden_vine_trellis: img782,
  garden_flower_bed_stone: img783,
  garden_insect_hotel: img784,
  garden_pressed_flower: img785,
  board_go_game: img786,
  board_rummikub: img787,
  board_jigsaw: img788,
  board_sudoku: img789,
  board_rubiks_cube: img790,
  board_settler_board: img791,
  board_coop_mystery: img792,
  board_jenga: img793,
  board_memory_match: img794,
  board_word_tiles: img795,
  astro_planetarium: img796,
  astro_meteor_picnic: img797,
  astro_moon_phase_log: img798,
  astro_sundial: img799,
  astro_star_chart: img800,
  astro_mars_rover: img801,
  astro_space_station_dock: img802,
  astro_meteorite: img803,
  astro_solar_eclipse: img804,
  astro_orrery: img805,
  farm_rice_transplant: img806,
  farm_milking_cow: img807,
  farm_collect_eggs: img808,
  farm_honey_harvest: img809,
  farm_mango_bagging: img810,
  farm_sun_dry_grain: img811,
  farm_tea_picking: img812,
  farm_irrigation_ditch: img813,
  farm_rice_milling: img814,
  farm_scarecrow: img815,
};
