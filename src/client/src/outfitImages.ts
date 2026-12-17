// Outfit artwork for all 165 outfits (2026-12-12: 25 -> 99;
// 2026-12-13: +33 world-tour sets; 2026-12-14: +33 adventure sets,
// head-top scan clean on all 33). Transparent chibi full-body art,
// every set normalized to the school uniform's size (character bbox
// 780px on an 800px-tall canvas, same bottom line) so room and
// wardrobe previews show one consistent size; previews lazy-load.
// 2026-12-15: enclosed white background remnants (the opaque white
// pockets left inside hair/arm/prop loops by the original cutout,
// e.g. culture's side-ponytail loop) removed from 99 sets after a
// per-component visual review of all 165, so those gaps are truly
// transparent; legitimate white clothing/props kept intact.
// 2026-12-13: elf/soccer/figure_skating/magical_girl/baseball plus
// kyudo/rio_carnival/marching/countdown_gown had flat-cropped tops
// (hair/wreath/cap/bow/feathers/plume/hat tip) and ballet a stray
// artifact above the bun; all ten were redrawn complete and
// re-normalized after a full 132-set top-edge scan.
// 2026-12-17 white-fringe cleanup (玩家 circled steampunk's hair/arm
// gap, gear holes and hair edges in the fixed-daytime room): the
// earlier alpha 32-96 scan missed opaque white pockets and pale
// fringe at other alphas. All 165 sets got edge-fringe recolor to
// the nearest opaque core colour (alpha also cut around dark/
// saturated cores; white lace/sleeves/eye-whites/watch faces kept),
// steampunk's enclosed pockets (right hair/arm crescent, gear
// holes) removed, and the nine soft-matte redraws above (their
// luminance-keyed alpha left faces/white garments semi-transparent,
// grey on dark backgrounds) reconstructed: alpha hardened, interior
// opaque, enclosed garment holes filled, background gaps kept
// transparent, low-alpha colour noise median-despckled. Those nine
// are lossless webp; the rest q95-96/alpha-100, each verified on
// the delivered file: zero pixels with alpha 32-96 and minRGB>=220
// (was 73,521 across 165; kyudo 8,439, soccer 8,934,
// figure_skating 7,206, baseball 6,763, marching 4,481,
// magical_girl 7,720, steampunk 150 -> all 0).
// 2026-12-17 late batch matte decontamination (玩家 still saw
// enclosed white edges on sport/spring/korean/coat/hiking/idol/
// scientist, idol_star clean as the quality baseline): the residue
// was 1-3px semi-transparent pale fringe (white-bg alpha-matte
// contamination) doubling up inside hair/shoulder gaps, not opaque
// pockets — near-white component scan confirmed remaining white is
// eye-whites/garments/lace. All 164 outfit sets got edge-band
// (<=3px from transparent) coverage-estimated alpha + RGB
// unmultiply toward the nearest opaque core colour, skipping
// near-white cores entirely (white clothing/lace/eye-whites/watch
// faces untouched), alpha floored at 45% of original so contours
// are not eroded; pale edge pixels 55,639 -> 12,057 on delivered
// files (remainder is legitimate pale props: umbrella, glow sticks,
// snow fur, soccer ball, sparkles), q97/alpha-100, same names/sizes.
// kita.webp (clay school uniform, already clean) restored
// byte-identical. Full report + dark/light/checker sheets +
// originals backup: ~/workspace/outfit-white-edge-report-2026-12-17/.
import kitaImg from "./assets/kita.webp";
import outfitYukataImg from "./assets/outfit-yukata.webp";
import outfitChristmasImg from "./assets/outfit-christmas.webp";
import outfitStageImg from "./assets/outfit-stage.webp";
import outfitWinterImg from "./assets/outfit-winter.webp";
import outfitSpringImg from "./assets/outfit-spring.webp";
import outfitBeachImg from "./assets/outfit-beach.webp";
import outfitAutumnImg from "./assets/outfit-autumn.webp";
import outfitCoatImg from "./assets/outfit-coat.webp";
import outfitRaincoatImg from "./assets/outfit-raincoat.webp";
import outfitSportImg from "./assets/outfit-sport.webp";
import outfitPajamaImg from "./assets/outfit-pajama.webp";
import outfitMaidImg from "./assets/outfit-maid.webp";
import outfitStarryImg from "./assets/outfit-starry.webp";
import outfitCultureImg from "./assets/outfit-culture.webp";
import outfitPunkImg from "./assets/outfit-punk.webp";
import outfitIdolImg from "./assets/outfit-idol.webp";
import outfitKimonoImg from "./assets/outfit-kimono.webp";
import outfitQipaoImg from "./assets/outfit-qipao.webp";
import outfitKoreanImg from "./assets/outfit-korean.webp";
import outfitFrenchImg from "./assets/outfit-french.webp";
import outfitHikingImg from "./assets/outfit-hiking.webp";
import outfitSkiImg from "./assets/outfit-ski.webp";
import outfitHalloweenImg from "./assets/outfit-halloween.webp";
import outfitBirthdayImg from "./assets/outfit-birthday.webp";
import outfitDenimImg from "./assets/outfit-denim.webp";
import outfitHoodieImg from "./assets/outfit-hoodie.webp";
import outfitGinghamImg from "./assets/outfit-gingham.webp";
import outfitSailorImg from "./assets/outfit-sailor.webp";
import outfitTrenchImg from "./assets/outfit-trench.webp";
import outfitOverallsImg from "./assets/outfit-overalls.webp";
import outfitFloralLongImg from "./assets/outfit-floral_long.webp";
import outfitTurtleneckImg from "./assets/outfit-turtleneck.webp";
import outfitShortsSummerImg from "./assets/outfit-shorts_summer.webp";
import outfitHanbokImg from "./assets/outfit-hanbok.webp";
import outfitThaiImg from "./assets/outfit-thai.webp";
import outfitIndiaImg from "./assets/outfit-india.webp";
import outfitMexicoImg from "./assets/outfit-mexico.webp";
import outfitBritishImg from "./assets/outfit-british.webp";
import outfitItalyImg from "./assets/outfit-italy.webp";
import outfitSpainImg from "./assets/outfit-spain.webp";
import outfitDutchImg from "./assets/outfit-dutch.webp";
import outfitEgyptImg from "./assets/outfit-egypt.webp";
import outfitGreekImg from "./assets/outfit-greek.webp";
import outfitNordicImg from "./assets/outfit-nordic.webp";
import outfitHawaiiImg from "./assets/outfit-hawaii.webp";
import outfitVietnamImg from "./assets/outfit-vietnam.webp";
import outfitHanfuImg from "./assets/outfit-hanfu.webp";
import outfitMikoImg from "./assets/outfit-miko.webp";
import outfitNurseImg from "./assets/outfit-nurse.webp";
import outfitChefImg from "./assets/outfit-chef.webp";
import outfitAstronautImg from "./assets/outfit-astronaut.webp";
import outfitFirefighterImg from "./assets/outfit-firefighter.webp";
import outfitPoliceImg from "./assets/outfit-police.webp";
import outfitMailImg from "./assets/outfit-mail.webp";
import outfitPainterImg from "./assets/outfit-painter.webp";
import outfitScientistImg from "./assets/outfit-scientist.webp";
import outfitLibrarianImg from "./assets/outfit-librarian.webp";
import outfitGardenerImg from "./assets/outfit-gardener.webp";
import outfitBakerImg from "./assets/outfit-baker.webp";
import outfitPilotImg from "./assets/outfit-pilot.webp";
import outfitConductorTrainImg from "./assets/outfit-conductor_train.webp";
import outfitIdolStarImg from "./assets/outfit-idol_star.webp";
import outfitClassicalImg from "./assets/outfit-classical.webp";
import outfitJazzImg from "./assets/outfit-jazz.webp";
import outfitHiphopImg from "./assets/outfit-hiphop.webp";
import outfitCountryImg from "./assets/outfit-country.webp";
import outfitEnkaImg from "./assets/outfit-enka.webp";
import outfitConductorMusicImg from "./assets/outfit-conductor_music.webp";
import outfitDjImg from "./assets/outfit-dj.webp";
import outfitMetalImg from "./assets/outfit-metal.webp";
import outfitAcousticImg from "./assets/outfit-acoustic.webp";
import outfitMarchingImg from "./assets/outfit-marching.webp";
import outfitOperaImg from "./assets/outfit-opera.webp";
import outfitCheerleaderImg from "./assets/outfit-cheerleader.webp";
import outfitBalletImg from "./assets/outfit-ballet.webp";
import outfitJudoImg from "./assets/outfit-judo.webp";
import outfitKendoImg from "./assets/outfit-kendo.webp";
import outfitKyudoImg from "./assets/outfit-kyudo.webp";
import outfitTennisImg from "./assets/outfit-tennis.webp";
import outfitBaseballImg from "./assets/outfit-baseball.webp";
import outfitSoccerImg from "./assets/outfit-soccer.webp";
import outfitFigureSkatingImg from "./assets/outfit-figure_skating.webp";
import outfitMagicalGirlImg from "./assets/outfit-magical_girl.webp";
import outfitElfImg from "./assets/outfit-elf.webp";
import outfitCatmaidImg from "./assets/outfit-catmaid.webp";
import outfitBearImg from "./assets/outfit-bear.webp";
import outfitDinoImg from "./assets/outfit-dino.webp";
import outfitPenguinImg from "./assets/outfit-penguin.webp";
import outfitSteampunkImg from "./assets/outfit-steampunk.webp";
import outfitCyberpunkImg from "./assets/outfit-cyberpunk.webp";
import outfitFurisodeNewyearImg from "./assets/outfit-furisode_newyear.webp";
import outfitValentineChocoImg from "./assets/outfit-valentine_choco.webp";
import outfitEasterBunnyImg from "./assets/outfit-easter_bunny.webp";
import outfitDragonboatImg from "./assets/outfit-dragonboat.webp";
import outfitTanabataImg from "./assets/outfit-tanabata.webp";
import outfitMidautumnImg from "./assets/outfit-midautumn.webp";
import outfitThanksgivingImg from "./assets/outfit-thanksgiving.webp";
import outfitCountdownGownImg from "./assets/outfit-countdown_gown.webp";

import outfitSwissAlpineImg from "./assets/outfit-swiss_alpine.webp";
import outfitIcelandKnitImg from "./assets/outfit-iceland_knit.webp";
import outfitNorwayBunadImg from "./assets/outfit-norway_bunad.webp";
import outfitPragueFolkImg from "./assets/outfit-prague_folk.webp";
import outfitSantoriniDressImg from "./assets/outfit-santorini_dress.webp";
import outfitBarcelonaMosaicImg from "./assets/outfit-barcelona_mosaic.webp";
import outfitCanadaMapleImg from "./assets/outfit-canada_maple.webp";
import outfitPeruAndeanImg from "./assets/outfit-peru_andean.webp";
import outfitRioCarnivalImg from "./assets/outfit-rio_carnival.webp";
import outfitBaliKebayaImg from "./assets/outfit-bali_kebaya.webp";
import outfitPeranakanImg from "./assets/outfit-peranakan.webp";
import outfitCambodiaSampotImg from "./assets/outfit-cambodia_sampot.webp";
import outfitTurkeyKaftanImg from "./assets/outfit-turkey_kaftan.webp";
import outfitMoroccoKaftanImg from "./assets/outfit-morocco_kaftan.webp";
import outfitManilaTernoImg from "./assets/outfit-manila_terno.webp";
import outfitTaipeiArenaImg from "./assets/outfit-taipei_arena.webp";
import outfitTaichungStageImg from "./assets/outfit-taichung_stage.webp";
import outfitKaohsiungStageImg from "./assets/outfit-kaohsiung_stage.webp";
import outfitTokyoDomeImg from "./assets/outfit-tokyo_dome.webp";
import outfitOsakaStageImg from "./assets/outfit-osaka_stage.webp";
import outfitSeoulKpopImg from "./assets/outfit-seoul_kpop.webp";
import outfitHongkongColiseumImg from "./assets/outfit-hongkong_coliseum.webp";
import outfitSydneyOperaImg from "./assets/outfit-sydney_opera.webp";
import outfitBroadwayImg from "./assets/outfit-broadway.webp";
import outfitParisFashionImg from "./assets/outfit-paris_fashion.webp";
import outfitHollywoodRedcarpetImg from "./assets/outfit-hollywood_redcarpet.webp";
import outfitStockholmAuroraImg from "./assets/outfit-stockholm_aurora.webp";
import outfitViennaWaltzImg from "./assets/outfit-vienna_waltz.webp";
import outfitSapporoSnowImg from "./assets/outfit-sapporo_snow.webp";
import outfitSongkranImg from "./assets/outfit-songkran.webp";
import outfitKiwiOnesieImg from "./assets/outfit-kiwi_onesie.webp";
import outfitCablecarConductorImg from "./assets/outfit-cablecar_conductor.webp";
import outfitTorontoHockeyImg from "./assets/outfit-toronto_hockey.webp";
import outfitFujiSunriseImg from "./assets/outfit-fuji_sunrise.webp";
import outfitYushanSummitImg from "./assets/outfit-yushan_summit.webp";
import outfitMatterhornAlpineImg from "./assets/outfit-matterhorn_alpine.webp";
import outfitEverestPrayerflagImg from "./assets/outfit-everest_prayerflag.webp";
import outfitKilimanjaroSafariImg from "./assets/outfit-kilimanjaro_safari.webp";
import outfitHuangshanPineImg from "./assets/outfit-huangshan_pine.webp";
import outfitMontblancGlacierImg from "./assets/outfit-montblanc_glacier.webp";
import outfitOkinawaSnorkelImg from "./assets/outfit-okinawa_snorkel.webp";
import outfitKentingSwimringImg from "./assets/outfit-kenting_swimring.webp";
import outfitPhuketClownfishImg from "./assets/outfit-phuket_clownfish.webp";
import outfitBaliSurfImg from "./assets/outfit-bali_surf.webp";
import outfitWaikikiCanoeImg from "./assets/outfit-waikiki_canoe.webp";
import outfitMaldivesLagoonImg from "./assets/outfit-maldives_lagoon.webp";
import outfitRioBeachsoccerImg from "./assets/outfit-rio_beachsoccer.webp";
import outfitTaipei101ShoppingImg from "./assets/outfit-taipei101_shopping.webp";
import outfitGinzaWindowImg from "./assets/outfit-ginza_window.webp";
import outfitMyeongdongBeautyImg from "./assets/outfit-myeongdong_beauty.webp";
import outfitHarbourcityCruiseImg from "./assets/outfit-harbourcity_cruise.webp";
import outfitLafayetteDomeImg from "./assets/outfit-lafayette_dome.webp";
import outfitFifthaveFlagshipImg from "./assets/outfit-fifthave_flagship.webp";
import outfitShimokitazawaLivehouseImg from "./assets/outfit-shimokitazawa_livehouse.webp";
import outfitShinsaibashiNeonImg from "./assets/outfit-shinsaibashi_neon.webp";
import outfitHongdaeGraffitiImg from "./assets/outfit-hongdae_graffiti.webp";
import outfitXinyi101nightImg from "./assets/outfit-xinyi_101night.webp";
import outfitKhaosanStringlightsImg from "./assets/outfit-khaosan_stringlights.webp";
import outfitBrooklynUndergroundImg from "./assets/outfit-brooklyn_underground.webp";
import outfitStardustLegendImg from "./assets/outfit-stardust_legend.webp";
import outfitNeonCitypopImg from "./assets/outfit-neon_citypop.webp";
import outfitBluesBigbandImg from "./assets/outfit-blues_bigband.webp";
import outfitSymphonyRockImg from "./assets/outfit-symphony_rock.webp";
import outfitAuroraChoirImg from "./assets/outfit-aurora_choir.webp";
import outfitIdolStarlightImg from "./assets/outfit-idol_starlight.webp";
import outfitTaitungChoirImg from "./assets/outfit-taitung_choir.webp";

export const OUTFIT_IMAGES: Record<string, string> = {
  school: kitaImg,
  yukata: outfitYukataImg,
  christmas: outfitChristmasImg,
  stage: outfitStageImg,
  winter: outfitWinterImg,
  spring: outfitSpringImg,
  beach: outfitBeachImg,
  autumn: outfitAutumnImg,
  coat: outfitCoatImg,
  raincoat: outfitRaincoatImg,
  sport: outfitSportImg,
  pajama: outfitPajamaImg,
  maid: outfitMaidImg,
  starry: outfitStarryImg,
  culture: outfitCultureImg,
  punk: outfitPunkImg,
  idol: outfitIdolImg,
  kimono: outfitKimonoImg,
  qipao: outfitQipaoImg,
  korean: outfitKoreanImg,
  french: outfitFrenchImg,
  hiking: outfitHikingImg,
  ski: outfitSkiImg,
  halloween: outfitHalloweenImg,
  birthday: outfitBirthdayImg,
  denim: outfitDenimImg,
  hoodie: outfitHoodieImg,
  gingham: outfitGinghamImg,
  sailor: outfitSailorImg,
  trench: outfitTrenchImg,
  overalls: outfitOverallsImg,
  floral_long: outfitFloralLongImg,
  turtleneck: outfitTurtleneckImg,
  shorts_summer: outfitShortsSummerImg,
  hanbok: outfitHanbokImg,
  thai: outfitThaiImg,
  india: outfitIndiaImg,
  mexico: outfitMexicoImg,
  british: outfitBritishImg,
  italy: outfitItalyImg,
  spain: outfitSpainImg,
  dutch: outfitDutchImg,
  egypt: outfitEgyptImg,
  greek: outfitGreekImg,
  nordic: outfitNordicImg,
  hawaii: outfitHawaiiImg,
  vietnam: outfitVietnamImg,
  hanfu: outfitHanfuImg,
  miko: outfitMikoImg,
  nurse: outfitNurseImg,
  chef: outfitChefImg,
  astronaut: outfitAstronautImg,
  firefighter: outfitFirefighterImg,
  police: outfitPoliceImg,
  mail: outfitMailImg,
  painter: outfitPainterImg,
  scientist: outfitScientistImg,
  librarian: outfitLibrarianImg,
  gardener: outfitGardenerImg,
  baker: outfitBakerImg,
  pilot: outfitPilotImg,
  conductor_train: outfitConductorTrainImg,
  idol_star: outfitIdolStarImg,
  classical: outfitClassicalImg,
  jazz: outfitJazzImg,
  hiphop: outfitHiphopImg,
  country: outfitCountryImg,
  enka: outfitEnkaImg,
  conductor_music: outfitConductorMusicImg,
  dj: outfitDjImg,
  metal: outfitMetalImg,
  acoustic: outfitAcousticImg,
  marching: outfitMarchingImg,
  opera: outfitOperaImg,
  cheerleader: outfitCheerleaderImg,
  ballet: outfitBalletImg,
  judo: outfitJudoImg,
  kendo: outfitKendoImg,
  kyudo: outfitKyudoImg,
  tennis: outfitTennisImg,
  baseball: outfitBaseballImg,
  soccer: outfitSoccerImg,
  figure_skating: outfitFigureSkatingImg,
  magical_girl: outfitMagicalGirlImg,
  elf: outfitElfImg,
  catmaid: outfitCatmaidImg,
  bear: outfitBearImg,
  dino: outfitDinoImg,
  penguin: outfitPenguinImg,
  steampunk: outfitSteampunkImg,
  cyberpunk: outfitCyberpunkImg,
  furisode_newyear: outfitFurisodeNewyearImg,
  valentine_choco: outfitValentineChocoImg,
  easter_bunny: outfitEasterBunnyImg,
  dragonboat: outfitDragonboatImg,
  tanabata: outfitTanabataImg,
  midautumn: outfitMidautumnImg,
  thanksgiving: outfitThanksgivingImg,
  countdown_gown: outfitCountdownGownImg,
  swiss_alpine: outfitSwissAlpineImg,
  iceland_knit: outfitIcelandKnitImg,
  norway_bunad: outfitNorwayBunadImg,
  prague_folk: outfitPragueFolkImg,
  santorini_dress: outfitSantoriniDressImg,
  barcelona_mosaic: outfitBarcelonaMosaicImg,
  canada_maple: outfitCanadaMapleImg,
  peru_andean: outfitPeruAndeanImg,
  rio_carnival: outfitRioCarnivalImg,
  bali_kebaya: outfitBaliKebayaImg,
  peranakan: outfitPeranakanImg,
  cambodia_sampot: outfitCambodiaSampotImg,
  turkey_kaftan: outfitTurkeyKaftanImg,
  morocco_kaftan: outfitMoroccoKaftanImg,
  manila_terno: outfitManilaTernoImg,
  taipei_arena: outfitTaipeiArenaImg,
  taichung_stage: outfitTaichungStageImg,
  kaohsiung_stage: outfitKaohsiungStageImg,
  tokyo_dome: outfitTokyoDomeImg,
  osaka_stage: outfitOsakaStageImg,
  seoul_kpop: outfitSeoulKpopImg,
  hongkong_coliseum: outfitHongkongColiseumImg,
  sydney_opera: outfitSydneyOperaImg,
  broadway: outfitBroadwayImg,
  paris_fashion: outfitParisFashionImg,
  hollywood_redcarpet: outfitHollywoodRedcarpetImg,
  stockholm_aurora: outfitStockholmAuroraImg,
  vienna_waltz: outfitViennaWaltzImg,
  sapporo_snow: outfitSapporoSnowImg,
  songkran: outfitSongkranImg,
  kiwi_onesie: outfitKiwiOnesieImg,
  cablecar_conductor: outfitCablecarConductorImg,
  toronto_hockey: outfitTorontoHockeyImg,
  fuji_sunrise: outfitFujiSunriseImg,
  yushan_summit: outfitYushanSummitImg,
  matterhorn_alpine: outfitMatterhornAlpineImg,
  everest_prayerflag: outfitEverestPrayerflagImg,
  kilimanjaro_safari: outfitKilimanjaroSafariImg,
  huangshan_pine: outfitHuangshanPineImg,
  montblanc_glacier: outfitMontblancGlacierImg,
  okinawa_snorkel: outfitOkinawaSnorkelImg,
  kenting_swimring: outfitKentingSwimringImg,
  phuket_clownfish: outfitPhuketClownfishImg,
  bali_surf: outfitBaliSurfImg,
  waikiki_canoe: outfitWaikikiCanoeImg,
  maldives_lagoon: outfitMaldivesLagoonImg,
  rio_beachsoccer: outfitRioBeachsoccerImg,
  taipei101_shopping: outfitTaipei101ShoppingImg,
  ginza_window: outfitGinzaWindowImg,
  myeongdong_beauty: outfitMyeongdongBeautyImg,
  harbourcity_cruise: outfitHarbourcityCruiseImg,
  lafayette_dome: outfitLafayetteDomeImg,
  fifthave_flagship: outfitFifthaveFlagshipImg,
  shimokitazawa_livehouse: outfitShimokitazawaLivehouseImg,
  shinsaibashi_neon: outfitShinsaibashiNeonImg,
  hongdae_graffiti: outfitHongdaeGraffitiImg,
  xinyi_101night: outfitXinyi101nightImg,
  khaosan_stringlights: outfitKhaosanStringlightsImg,
  brooklyn_underground: outfitBrooklynUndergroundImg,
  stardust_legend: outfitStardustLegendImg,
  neon_citypop: outfitNeonCitypopImg,
  blues_bigband: outfitBluesBigbandImg,
  symphony_rock: outfitSymphonyRockImg,
  aurora_choir: outfitAuroraChoirImg,
  idol_starlight: outfitIdolStarlightImg,
  taitung_choir: outfitTaitungChoirImg,
};
