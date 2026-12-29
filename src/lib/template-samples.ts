// Each template thumbnail maps to the built sample it starts from (by cover image). Picking one opens
// the editor seeded with that sample; an unknown image → the blank-canvas wizard.
const SAMPLE_BY_IMG: Record<string, string> = {
  tmpl_wedding_white: "wedding-white", tmpl_wedding_gray: "wedding-gray",
  romantic_wedding: "jisoo-minjun", hero_flatlay: "jisoo-minjun", wedding_gallery_1: "jisoo-minjun", wedding_gallery_2: "jisoo-minjun",
  minimal_birthday: "appa-60", tmpl_doljanchi: "cozy-home",
  cute_housewarming: "cozy-home", timeline_gathering: "jibdeuli",
  battle_sports: "jogi-battle", tmpl_badminton: "jogi-battle", tmpl_baseball: "jogi-battle", tmpl_tennis: "jogi-battle",
  tmpl_gaming: "lol-quick", developer_terminal: "dev-meetup",
  game_lol_rank: "lol-rank", game_lol_aram: "lol-quick", game_lol_draft: "lol-scrim",
  game_valorant: "lol-quick", game_overwatch: "lol-quick", game_fifa: "lol-quick", game_battleroyale: "lol-quick", game_rts: "lol-scrim",
  minecraft_party: "mc-party",
  tmpl_running: "beongae", tmpl_hiking: "beongae", tmpl_camping: "yangyang-mt", tmpl_picnic: "beongae", tmpl_travel: "yangyang-mt",
  tmpl_study: "beongae", tmpl_yoga: "beongae", tmpl_pet: "cozy-home", tmpl_bookclub: "beongae", tmpl_rooftop_party: "after-hours",
  tmpl_climbing: "jogi-battle", tmpl_housewarming_v2: "cozy-home", tmpl_stationery_flatlay: "after-hours",
  editorial_party: "after-hours", tmpl_yearend: "after-hours", tmpl_yearend_v2: "after-hours", tmpl_bridalshower: "after-hours", tmpl_seminar: "after-hours",
};

export function templateHref(img: string): string {
  const sample = SAMPLE_BY_IMG[img];
  return sample ? `/editor?template=${sample}` : "/new";
}
