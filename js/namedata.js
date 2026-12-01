// Naming data per culture. To add a species: map it in SPECIES_CULTURE to an existing culture, or add a culture below.
// To add a naming style: add a template to a culture (weight is the second number). See namegen.js for the format.
const V = "aeiou".split(""), L = s => s.split(/\s+/), P = s => s.split("|");

export const CULTURES = {
  human: {
    parts: {
      given: { any: [L("Aldric Bram Cedric Doran Edmund Garrett Hale Joren Kellan Lucan Marek Osric Perrin Roland Soren Tobias Wystan Alaric Corwin Dorian Evander Fenwick Gideon Harlan Ivor Jasper Leander Merrick Nolan Quentin Rurik Silas Tristan Ulric Varric Willem"), L("Adela Brenna Calla Dara Elspeth Fiona Greta Helena Isolde Jessa Kara Lena Maren Nessa Orla Petra Rowan Sabine Talia Una Vesna Wynne Yara Zora Alwen Briar Corin Delia Eira Fayre Gwen Hollis Ilsa Junia Liora Mirel Nora"), { syl: { start: L("b br c d f g h j k l m n p r s t v w"), on: L("b d f g l m n r s t v"), nu: L("a e i o a e ia ei ou"), co: L("n r l s th nd rn"), len: [2, 3], coP: 0.3 } }] },
      sur: { any: [{ join: [L("Black Bright Cold Dun Fair Green Grey Hart High Iron Long Oak Red Stone Swift White Wood Thorn Ash Bell Crow"), L("ford wood field wright smith brook ton well ham ridge worth stead man mere croft")] }, L("Ashworth Barrow Carver Dunmore Fletcher Gray Harrow Marlowe Penhallow Rook Sterling Thatcher Underhill Vance Whitlock Yarrow Ames Blackwell Crane Draper")] },
      place: { join: [L("North South East West High Low Old New Stone Mill River"), L("haven gate watch vale reach bridge hollow ford moor shire")] }
    },
    templates: [["{given} {sur}", 6], ["{given}", 1], ["{given} of {place}", 1], ["{given} {sur}-{sur}", 1], ["{given} the {epithet}", 1]],
    // epithet is used by several templates; defined once below
  },
  nord: {
    parts: {
      given: { any: [L("Bjorn Dag Eirik Finn Gunnar Halvard Ivar Jorund Knut Leif Magnus Njal Orm Ragnar Sigurd Thorin Ulfric Vigdis Yngvar Ake Brandr Egil Hrolf Kolbjorn"), L("Astrid Brynja Dagny Eira Freydis Gudrun Helga Ingrid Jora Karin Liv Maren Ragna Sigrun Thora Ylva Aslaug Borghild Gerd Hild Revna Sunniva"), { syl: { start: L("b br d f g h j k l r s sk st t th v"), on: L("d g k l n r s t v"), nu: L("a e i o u ei au"), co: L("r n d l rn ld nd g"), len: [2, 3], coP: 0.5, suf: L("sson rik mund ar ulf"), sufP: 0.12 } }] },
      patro: { join: [L("Ulf Thor Bjorn Hald Eirik Sig Gunn Knut Rolf Ivar Orm Hakon"), L("sson sdottir sen")] },
      by: P("Iron-Hand|Wolf-Friend|Frost-Beard|Storm-Born|Bear-Slayer|the Quiet|Hammerfall|Longshield|Oath-Keeper|Grey-Mane|Deep-Delver|the Wanderer"),
      hold: { join: [L("Stone Frost Wolf Raven Storm Iron Oak Snow Elk Bear"), L("heim gard stad vik fjord hold dal berg")] }
    },
    templates: [["{given} {patro}", 5], ["{given} {by}", 2], ["{given} of {hold}", 1.5], ["{given}", 0.6]]
  },
  redguard: {
    parts: {
      given: { any: [L("Cyrus Hassan Idris Kamal Malik Nazir Rashid Tariq Yusuf Zahir Amir Bahir Dariush Farid Jamal Sayyid Taj Omar"), L("Aziza Dalia Farah Jasmin Layla Nadira Rania Samira Yasmin Zahra Amara Basma Fatima Halima Leila Soraya"), { syl: { start: L("b d f h j k m n r s t y z"), on: L("d l m r s z"), nu: L("a i u a e"), co: L("n l r m d"), len: [2, 3], coP: 0.4, suf: L("im ar ud ir"), sufP: 0.12 } }] },
      bin: { join: [L("al- ibn- bin- ben-"), L("Hasan Rashid Tahir Omar Idris Kadir Nasir Sulaym Farran")], sep: "" },
      epithet: P("the Swift Blade|the Sand-Walker|Star-Reader|the Crimson|Sword-Dancer|Dune-Born|Wind-Rider|the Patient")
    },
    templates: [["{given} {bin}", 4], ["{given} {epithet}", 2], ["{given}", 1]]
  },
  elf: {
    parts: {
      given: { syl: { start: L("a e i l m n s t v ae el th f"), on: L("l n r s th v m"), nu: L("a e i a e i ae ia io"), co: L("l n r th s"), len: [2, 3], max: 9, onP: 0.6, coP: 0.2, end: L("l n r s th"), pre: ["Ael", "Ili", "Syl", "Ela", "Vae"], preP: 0.1 } },
      family: { any: [{ join: [L("Silver Moon Star Dawn Dusk Wind Leaf Bright Ever Night Sun Mist Willow Amber"), L("whisper song blade bough leaf shade dancer weaver bloom fall glen")] }, { syl: { start: L("a e i l m n s v"), on: L("l n r th s v"), nu: L("a e i ae ia io"), co: L("l n r s th"), len: [3, 4], end: L("el ael iel ian ir") } }] }
    },
    templates: [["{given} {family}", 5], ["{given}", 1.5], ["{given} {family}", 1]],
    variants: {
      drow: {
        parts: {
          given: { syl: { start: L("v z x ny dr il ch q"), on: L("l n r z v th x"), nu: L("a e i o u ae"), co: L("l n r z th x"), len: [2, 3], coP: 0.45, end: L("ae yl ar ith"), pre: ["Zy", "Vha", "Xul"], preP: 0.1 } },
          family: { any: [{ join: [L("Xor Mel Baen Vhar Del Kil Maer Nym Ux Tor"), L("ath ryn oth iss ant iir")] }, { syl: { start: L("x z v d n"), on: L("r n th l"), nu: L("a e o u"), co: L("l n r th"), len: [2, 3], coP: 0.4 } }] },
          house: { join: [L("Faer Mel Baen Del Kil Maer Vhar Xor Ny Tor"), L("rynn oth iss ath ina yr")] }
        },
        templates: [["{given} {family}", 3], ["{given} of House {house}", 3], ["{given}", 1]]
      },
      high: { templates: [["{given} {family}", 6], ["{given} of {family}", 1], ["{given}", 1]] },
      wood: {
        parts: { family: { join: [L("Swift Green Fern Moss Bramble Hollow Sparrow Hunter Quiet Fox Bark Thistle"), L("foot arrow runner glade step bough trail shade feather")] } },
        templates: [["{given} {family}", 5], ["{given}", 2]]
      }
    }
  },
  dunmer: {
    parts: {
      given: { syl: { start: L("a b d dr f g k m n r s t v z"), on: L("d l n r s v z"), nu: L("a e i o u a"), co: L("n r l d s th"), len: [2, 3], coP: 0.4, end: L("ys is or il en") } },
      house: L("Redoran Telvanni Hlaalu Indoril Dres Sadras Ravel Athrys Morvayn Venim")
    },
    templates: [["{given} {house}", 4], ["{given} {given}", 1.5], ["{given}", 1]]
  },
  shadar: {
    parts: {
      given: { any: [L("Ash Wren Rue Vesper Hollow Gloam Marrow Sorrow Thistle Dirge Raven Veil Murk Ember Dusk Bane Elegy"), { syl: { start: L("m n r s v w z th"), on: L("l n r s v"), nu: L("a e i o u ae"), co: L("l n r th s"), len: [1, 2], coP: 0.5 } }] },
      mark: P("of the Gloom|the Faded|Hollow-Eyed|Raven-Touched|Last Candle|the Unmourned|Pale Hand|Thread-Cutter")
    },
    templates: [["{given}", 3], ["{given} {mark}", 3], ["{given} {given}", 1]]
  },
  dwarf: {
    parts: {
      given: { any: [L("Balin Dain Dorin Durgan Falrik Gimra Harbek Kildrak Morgran Orsik Rurik Thorgar Vondal Amber Bardryn Dagnal Eldeth Gurdis Helja Kathra Mardred Riswynn Torbera Vistra"), { syl: { start: L("b d f g h k m r t v th"), on: L("d g k r m n"), nu: L("a o u i e"), co: L("r n d l k m rd ld rn"), len: [2, 3], coP: 0.5, suf: L("in ar ek ok ur"), sufP: 0.12 } }] },
      clan: { join: [L("Iron Stone Anvil Hammer Deep Forge Gold Granite Bronze Steel Rock Ember Coal Flint"), L("beard fist hand brow helm axe delver shield forge breaker born")] },
      mono: { join: [L("Dun Kaz Bel Thar Khor Mor Gund"), L("ak in ar um or az")] }
    },
    templates: [["{given} {clan}", 6], ["{given} son of {mono}", 1.5], ["{given} daughter of {mono}", 1.5], ["{given}", 0.8]],
    variants: { gray: { parts: { clan: L("Kuldur Vordrak Azgrim Morbul Thrukk Ulgar Grimdel Skarn"), given: { syl: { start: L("g k m r th z v"), on: L("g k r z"), nu: L("a o u"), co: L("rn rg k z th"), len: [2, 3], coP: 0.6 } } }, templates: [["{given} {clan}", 5], ["{given}", 1]] } }
  },
  halfling: {
    parts: {
      given: { any: [L("Alton Cade Corrin Eldon Finnan Garret Lindal Merric Osborn Perrin Reed Roscoe Wellby Andry Bree Callie Cora Euphemia Jillian Kithri Lavinia Merla Nedda Paela Portia Seraphina Shaena Trym Vani Verna"), { syl: { start: L("b c d f g h l m n p r t w"), on: L("b d l m n p r t"), nu: L("a e i o u ee"), co: L("n r l"), len: [2, 3], coP: 0.2, suf: L("by wick bin kin"), sufP: 0.15 } }] },
      family: { any: [{ join: [L("Under Good Tea Brush Green High Hill Thorn Bram Apple Tall Honey Clover"), L("hill bottle barrel ble foot bury wick leaf bough burrow")] }, L("Brushgather Goodbarrel Greenbottle Highhill Tealeaf Thorngage Underbough Hilltopple Appleby Briarbush")] },
      nick: P("Quickfoot|Lightfinger|Honeytongue|Bigheart|Two-Pies|the Lucky|Softstep|Merrywhistle")
    },
    templates: [["{given} {family}", 6], ["{given} {family} “{nick}”", 1], ["{given}", 1]]
  },
  gnome: {
    parts: {
      given: { any: [L("Alston Boddynock Dimble Fonkin Gimble Glim Jebeddo Namfoodle Orryn Roondar Seebo Warryn Zook Bimpnottin Breena Carlin Ellyjobell Lilli Nissa Orla Roywyn Shamil Tana Zanna"), { syl: { start: L("b d f g j m n p t z"), on: L("b d g l m n p z"), nu: L("i e a o u y"), co: L("n l m b k p"), len: [2, 4], coP: 0.4, suf: L("ble kin nock wick"), sufP: 0.2 } }] },
      clan: { any: [{ join: [L("Nac Beren Daergel Folkor Garrick Nackle Murnig Ningel Raulnor Scheppen Turen"), L("")] }, { join: [L("Tinker Gear Spark Cog Quick Whistle Bolt Gadget Copper Fizz"), L("fuse wick spring wrench thistle whirl pocket")] }] },
      nick: L("Fizzwhistle Cogwheel Sparkfinger Quickspanner Tinkertop Bolthead Gadgetgrin")
    },
    templates: [["{given} {clan}", 5], ["{given} {nick}", 1.5], ["{given} {given} {clan}", 1.5]]
  },
  orc: {
    parts: {
      given: { any: [L("Dench Feng Gell Henk Holg Imsh Keth Krusk Mhurren Ront Shump Thokk Baggi Emen Engong Myev Neega Ovak Ownka Shautha Sutha Vola Volen Yevelda"), { syl: { start: L("g k m r sh th ug ur z gr kr"), on: L("g k r t z"), nu: L("a o u"), co: L("k g r z th sh"), len: [1, 3], coP: 0.7 } }] },
      clan: L("Bonebreaker Skullsplitter Blackfang Redhand Ironjaw Wolfbane Stonefist Bloodtusk Warbringer Ashmaw"),
      gro: { join: [L("gro- gra-"), L("Mash Bolak Dush Karg Shagrat Ulgan Burz Lugdush")] }
    },
    templates: [["{given} {clan}", 4], ["{given} {gro}", 3], ["{given}", 1.5]]
  },
  goblinoid: {
    parts: {
      given: { any: [L("Snik Grix Nib Wort Zit Bog Mog Skree Pok Drizz Fen Lumpy Gnash Krik Yeek"), { syl: { start: L("b d g k m n sk sn t z"), on: L("g k n z t"), nu: L("i a u e o"), co: L("k g x t z b"), len: [1, 2], coP: 0.8 } }] },
      title: P("the Sneaky|Knife-Biter|Sharp-Eared|Quick-Grab|Nose-Picker|One-Eye|the Loud|Rat-Chaser|Big-Boots|Stab-Stab"),
      legion: { join: [L("Iron Black Red Grim Cold"), L("Legion Banner Fist Shield Spear")], sep: " " }
    },
    templates: [["{given} {title}", 4], ["{given}", 2.5], ["{given} of the {legion}", 1.5]]
  },
  dragonborn: {
    parts: {
      given: { any: [L("Arjhan Balasar Bharash Donaar Ghesh Heskan Kriv Medrash Nadarr Pandjed Patrin Rhogar Shamash Torinn Akra Biri Daar Farideh Harann Havilar Jheri Kava Korinn Mishann Nala Perra Raiann Sora Surina Thava Uadjit"), { syl: { start: L("b d g h k m r sh t v kh"), on: L("d g k r sh th v"), nu: L("a o i u e aa"), co: L("r n sh th k x rk"), len: [2, 3], coP: 0.55 } }] },
      clan: L("Clethtinthiallor Daardendrian Delmirev Drachedandion Fenkenkabradon Kepeshkmolik Kerrhylon Kimbatuul Linxakasendalor Myastan Nemmonis Norixius Ophinshtalajiir Prexijandilin Shestendeliath Turnuroth Verthisathurgiesh Yarjerit"),
      short: { join: [L("Vor Kra Zar Drak Thar Mor Syn Bel"), L("ath ix ul or ys an")] }
    },
    templates: [["{given} {clan}", 3], ["{given} {short}", 3], ["{given}", 1]]
  },
  kobold: {
    parts: {
      given: { any: [L("Ek Id Meepo Skrit Yip Zik Rix Nak Vik Pip Gleek Snik Tuk Wix Yap Krik"), { syl: { start: L("k t z sk sn p y"), on: L("k t x p"), nu: L("i e a u"), co: L("k x p t"), len: [1, 2], coP: 0.7 } }] },
      clan: P("of Clan Emberscale|of Clan Dripfang|the Trapmaker|Scale-Splinter|Rubblebiter|Tiny-Claw|the Clever|Mine-Digger"),
      dragon: { join: [L("Ash Cinder Frost Rust Gloom Spark"), L("scale tail snout spit claw")] }
    },
    templates: [["{given} {dragon}", 3], ["{given} {clan}", 2], ["{given}", 2]]
  },
  tiefling: {
    parts: {
      given: { any: [L("Akmenos Amnon Barakas Damakos Ekemon Iados Kairon Leucis Melech Mordai Morthos Pelaios Skamos Therai Akta Anakis Bryseis Criella Damaia Ea Kallista Lerissa Makaria Nemeia Orianna Phelaia Rieta"), L("Art Carrion Chant Despair Excellence Fear Glory Hope Ideal Music Nowhere Open Poetry Quest Random Reverence Sorrow Temerity Torment Weary"), { syl: { start: L("a b d k m n r s t v z"), on: L("d k l m r s th z"), nu: L("a e i o u ai ei"), co: L("n r s th x k m"), len: [2, 4], coP: 0.4, end: L("os is ax us el") } }] },
      surname: L("Ashgrave Embersong Nightbloom Vesperwyn Hollowmere Sablethorn Cindervane Dusksworn")
    },
    templates: [["{given}", 5], ["{given} {surname}", 2.5]],
    variants: {
      infernal: { templates: [["{given}", 5], ["{given} {surname}", 2]] },
      abyssal: { parts: { given: { syl: { start: L("g k m r th z vr gh"), on: L("g k r z th"), nu: L("a o u e"), co: L("k g z th rk"), len: [2, 3], coP: 0.7 } } }, templates: [["{given}", 5], ["{given} {surname}", 1]] },
      chthonic: { parts: { given: { syl: { start: L("a e i m n p th"), on: L("l m n r th"), nu: L("a e o i y"), co: L("s n m th"), len: [3, 4], coP: 0.3, end: L("os ys a eia") } } }, templates: [["{given}", 5], ["{given} {surname}", 1]] }
    }
  },
  celestial: {
    parts: {
      given: { any: [L("Seraphiel Aurelia Caelum Lumina Solenne Ariel Azrael Elara Cassiel Ione Ophira Raziel Selah Thalia Uriel Zephyra Auriel Beliel Dorothea Eliora Galadriel Hosanna"), { syl: { start: L("a e i o s l m r z c"), on: L("l m r s z ph"), nu: L("a e i o ia ea"), co: L("l n r s"), len: [2, 4], coP: 0.2, end: L("iel ael ia ion el") } }] },
      epithet: P("the Radiant|of the First Light|Dawnbringer|the Unbroken|Star-Kissed|Lantern-Bearer|the Gentle")
    },
    templates: [["{given}", 5], ["{given} {epithet}", 2]]
  },
  genasi: {
    parts: {
      given: { syl: { start: L("a e i k m n r s t z"), on: L("l n r s z m"), nu: L("a e i o u ai"), co: L("n r s l m"), len: [2, 3], coP: 0.3, end: L("a an ir is ar") } },
      air: L("Zephyr Gale Breeze Cirrus Skyrider Stormcaller Windwhisper Cloudsong"), earth: L("Stonehand Ridgewalker Boulder Granite Deepvein Quarry Mountainheart Clayborn"),
      fire: L("Emberheart Cinder Flameborn Ashfall Blaze Kindle Sunscorch Furnace"), water: L("Tidecaller Brook Wavecrest Mistwalker Deepcurrent Rainsong Coral Riverborn")
    },
    templates: [["{given}", 3], ["{given} {air}", 1]],
    variants: {
      air: { templates: [["{given}", 3], ["{given} {air}", 2]] }, earth: { templates: [["{given}", 3], ["{given} {earth}", 2]] },
      fire: { templates: [["{given}", 3], ["{given} {fire}", 2]] }, water: { templates: [["{given}", 3], ["{given} {water}", 2]] }
    }
  },
  goliath: {
    parts: {
      given: { any: [L("Aukan Eglath Gae-Al Gauthak Ilikan Keothi Kuori Lo-Kag Manneo Maveith Nalla Orilo Paavu Pethani Thalai Thotham Uthal Vaunea Vimak"), { syl: { start: L("g k l m n p t v"), on: L("k l m n t v"), nu: L("a e i o u ae"), co: L("k n l th"), len: [2, 3], coP: 0.3 } }] },
      nick: L("Bearkiller Dawncaller Fearless Flintfinder Horncarver Keeneye Lonehunter Longleaper Rootsmasher Skywatcher Steadyhand Threadtwister Twice-Orphaned Avalanche"),
      clan: { join: [L("Ana Bar Ek Gal Hal Kal Mor Ran Tol Vel"), L("kali thun mak vo lan dur")] }
    },
    templates: [["{given} {nick} {clan}", 4], ["{given} {clan}", 2], ["{given} {nick}", 2], ["{given}", 1]]
  },
  firbolg: {
    parts: {
      given: { syl: { start: L("a b c d f g m n s t"), on: L("b c d g l m n r s"), nu: L("a e i o u ea ai"), co: L("n r l d"), len: [2, 3], coP: 0.35, end: L("an ach ig ain eth") } },
      kin: { join: [L("Mac Ni O' Mac"), L("Aodh Cathal Daire Fionn Lorcan Niall Ruadh Tadhg")], sep: "" }
    },
    templates: [["{given}", 3], ["{given} {kin}", 3]]
  },
  fey: {
    parts: {
      given: { any: [L("Briar Clover Fennel Hazel Ivy Juniper Larkspur Marigold Nettle Poppy Rue Sorrel Thistle Willow Yarrow Aster Bramble Cricket Dewdrop Elderberry"), { syl: { start: L("a e f l m n p s t v"), on: L("l m n p r s v"), nu: L("a e i o ia ie"), co: L("l n r"), len: [2, 3], coP: 0.15, end: L("a ia is eth") } }] },
      epithet: P("of the Glade|Moon-Dancer|Reed-Piper|Dew-Drinker|of the Thorn Court|Whisper-Step|the Merry|Barefoot")
    },
    templates: [["{given}", 4], ["{given} {epithet}", 3]]
  },
  tabaxi: {
    parts: {
      given: P("Cloud-on-the-Mountain|Five Timber|Jade|Shattered Glass|Seven Thunder|Skittering Leaf|Bright Feather|Moonlit Pounce|Quiet Rain|Sun-in-Water|Whisper-Paw|Ten Silent Steps|Dancing Ember|Coin Tosser"),
      cat: { syl: { start: L("m n r s t z"), on: L("l m n r"), nu: L("a e i o"), co: L("n r s"), len: [2, 2], coP: 0.3 } },
      clan: P("the Falling Leaf|Hidden Streams|the Red Dusk|Whispering Grass")
    },
    templates: [["{given}", 5], ["{given} of {clan}", 1], ["{cat}", 1.5]]
  },
  khajiit: {
    parts: {
      given: { syl: { start: L("j k m r s t d"), on: L("d l m r s z"), nu: L("a i u o"), co: L("r n h s k"), len: [2, 2], coP: 0.5, pre: ["J'", "Ra'", "M'", "Ka'", "Dar'"], preP: 0.55 } },
      title: P("the Silent|Moon-Dancer|Sugar-Tongue|Night-Whisker|Swift-Claw|the Gambler|Dune-Strider")
    },
    templates: [["{given}", 5], ["{given} {title}", 2.5]]
  },
  argonian: {
    parts: {
      given: { any: [L("Sees-Many-Eyes Hides-in-Reeds Waits-by-Water Swims-Against-Current Keeps-Her-Word Steals-From-Shadows Sings-to-Eggs Remembers-the-Flood Hist-Whispers Counts-Stars"), { syl: { start: L("s sh z x th k"), on: L("s sh z th x"), nu: L("e i a ee ei"), co: L("x k s th"), len: [2, 3], coP: 0.4 } }] },
      home: P("of the Black Marsh|of Deepwater Reach|of the Reed Hollows|of the Sunken Hall")
    },
    templates: [["{given}", 4], ["{given} {home}", 1.5]]
  },
  lizardfolk: {
    parts: {
      given: { syl: { start: L("k kr s sh th t v z x"), on: L("k r s th v x z"), nu: L("a e i o u"), co: L("k r s th x z"), len: [1, 3], coP: 0.65 } },
      deed: L("Tail-Biter Rock-Sitter Swamp-Stalker Egg-Guard First-Fang Long-Swimmer Cold-Eye Marsh-Singer")
    },
    templates: [["{given}", 3], ["{given} {deed}", 3]]
  },
  yuanti: {
    parts: {
      given: { syl: { start: L("s ss z sh ys x"), on: L("s z sh ss"), nu: L("a e i ai ei"), co: L("s ss th x z"), len: [2, 3], coP: 0.5, end: L("ssa sith thys zis ssh") } },
      house: P("of the Coiled Throne|of the Ninth Fang|of the Emerald Coil|of the Whispering Scale")
    },
    templates: [["{given}", 4], ["{given} {house}", 2]]
  },
  locathah: {
    parts: {
      given: { syl: { start: L("b g l m n r v"), on: L("l m n r v"), nu: L("a o u ae oo"), co: L("l n m"), len: [2, 3], coP: 0.3, end: L("a o ul um") } },
      reef: P("of the Deep Current|of Coral Hollow|of the Tidewall|the Net-Wary|of the Silver Shoal")
    },
    templates: [["{given}", 4], ["{given} {reef}", 2]]
  },
  kenku: {
    parts: {
      noise: L("Clatter Creak Drip Rustle Squeak Thump Whistle Tinkle Crackle Snap Hum Scrape Rattle Chime Tap Click Cough Slam Twang Gurgle"),
      thing: L("Door Kettle Gate Rain Hinge Bell Wheel Cart Stair Chain Bucket Fiddle Window Coin Bone"),
      mimic: L("Hush Brother Spoon Candle Cart-Horse Midnight Crow-Caw Mug")
    },
    templates: [["{noise}", 2], ["{thing} {noise}", 3], ["{noise}-{noise}", 1.5], ["{mimic}", 1]]
  },
  githyanki: {
    parts: {
      given: { syl: { start: L("v k z t g s h"), on: L("k l r t v z"), nu: L("a e i o u"), co: L("r n th k l"), len: [2, 3], coP: 0.4, end: L("ar ek ix an") } },
      house: P("Tu'narath|Kil'bara|Vlaakith's Own|Zerth|Vo'thul|Karaxis"),
      sword: P("Silver-Hand|Astral Edge|Red Dagger|the Free|Githrider")
    },
    templates: [["{given}", 3], ["{given} of {house}", 2], ["{given} {sword}", 1.5]],
    variants: {}
  },
  githzerai: {
    parts: {
      given: { syl: { start: L("z s m n k t d"), on: L("m n r s z"), nu: L("a e i o u"), co: L("n m l r"), len: [2, 3], coP: 0.3, end: L("an en im ar") } },
      path: P("of the Silent Path|Still-Water|Iron Mind|Unmoving|of the Third Rank|the Patient Fist")
    },
    templates: [["{given}", 4], ["{given} {path}", 3]]
  },
  leonin: {
    parts: {
      given: { any: [L("Azzakh Gharth Haleth Jorak Kavir Meral Nyasa Pharek Rakhal Skourge Tahkoz Urzaki Xarros Zorra"), { syl: { start: L("k m n r s t z kh"), on: L("k r s t z kh"), nu: L("a o u e"), co: L("r s th k"), len: [2, 3], coP: 0.5, end: L("ax os ur ak") } }] },
      pride: P("of the Sunmane Pride|of the Red Savanna Pride|of the High Rock Pride|of the Evening Hunt Pride")
    },
    templates: [["{given}", 4], ["{given} {pride}", 3]]
  },
  minotaur: {
    parts: {
      given: { any: [L("Asterion Brontes Cretos Daedan Korax Lykos Minos Taurus Theron Xanthos Ariadne Callisto Hippolyta Ismene Pasiphae Thalassa"), { syl: { start: L("a b d k l m p t th x"), on: L("d k l m n r s t"), nu: L("a e i o u ai"), co: L("n r s x l"), len: [2, 3], coP: 0.4, end: L("os us on ax is") } }] },
      deed: L("Labyrinth-Born Horn-Breaker Maze-Warden Bull-Heart Hoofstrike Iron-Brow")
    },
    templates: [["{given}", 4], ["{given} {deed}", 2.5]]
  },
  shifter: {
    parts: {
      given: { any: [L("Asha Bram Dusk Fenn Gale Hawke Jinx Kestrel Lark Moth Nix Quill Rook Sable Talon Wren Ash Burr Flint Haze"), { syl: { start: L("b d f g k l r s t w"), on: L("l r s t"), nu: L("a e i o u"), co: L("n r k t"), len: [1, 2], coP: 0.5 } }] },
      wild: L("Wildheart Swiftpaw Longtooth Greymane Nightstalker Beastbound Runningmoon Fangborn Torchbearer Trackwise"),
      family: L("Ravenscar Longstride Hollowtree Blackbriar Foxhollow Wolfsong")
    },
    templates: [["{given} {wild}", 3], ["{given} {family}", 2.5], ["{given}", 2]]
  },
  simian: {
    parts: {
      given: { syl: { start: L("b g k m n p r t"), on: L("b g k m p r t"), nu: L("a o u i e"), co: L("n m r k"), len: [2, 3], coP: 0.3 } },
      title: L("Branch-Swinger Vine-Tamer Canopy-Watcher Long-Reach Tree-Singer Fruit-Finder the Elder")
    },
    templates: [["{given}", 3], ["{given} {title}", 3]]
  },
  ratfolk: {
    parts: {
      given: { syl: { start: L("sk sq sn r k t p ch"), on: L("k t p r"), nu: L("i e a u"), co: L("k t x p ck"), len: [1, 2], coP: 0.7 } },
      trait: L("Quickpaw Gnawer Tunnel-Runner Cheese-Finder Sharp-Whisker Nimble-Tail Cellar-Dweller Keen-Nose")
    },
    templates: [["{given} {trait}", 4], ["{given}", 2.5]]
  },
  bullywug: {
    parts: {
      given: { syl: { start: L("b g r gr bl m"), on: L("b g r m"), nu: L("o u a oo"), co: L("k g p b rp"), len: [1, 2], coP: 0.8 } },
      bog: P("of the Muddy Hollow|Mud-Hopper|Log-Squatter|Reed-Sitter|Slime-Licker|the Damp")
    },
    templates: [["{given} {bog}", 3], ["{given}", 3]]
  },
  kalashtar: {
    parts: {
      given: { syl: { start: L("k l m n r s t v"), on: L("k l m r s t v"), nu: L("a e i o u"), co: L("r n l m"), len: [2, 3], coP: 0.3, end: L("ar ash ael or") } },
      quori: { join: [L("Kha Sav Tur Lar Mir Vor Dal"), L("shani veth ashar yaal doren")] }
    },
    templates: [["{given}-{quori}", 4], ["{given}", 2]]
  },
  reach: {
    parts: {
      given: { any: [L("Brenna Cadoc Dunmor Eithne Garan Idris Maeve Morcan Owain Rhonwen Taran Urien Aeron Bran Ceridwen Dilys Gethin Heledd"), { syl: { start: L("b c d g m r t"), on: L("d g l m r t"), nu: L("a e o i u ae"), co: L("n r th c"), len: [2, 3], coP: 0.4 } }] },
      kin: { join: [L("ap- ferch- mac-"), L("Gwydion Rhys Bleddyn Cynan Idwal")], sep: "" },
      stone: P("of the Standing Stones|Crow-Speaker|Hag-Walker|the Bone-Warded|Thorn-Hand")
    },
    templates: [["{given} {kin}", 3], ["{given} {stone}", 2.5], ["{given}", 1.5]]
  }
};
// Shared epithets for the human culture
CULTURES.human.parts.epithet = L("Bold Wise Grey Swift Fair Black Stern Quiet Lucky Younger Elder Brave");

export const FALLBACK = "human";
export const SPECIES_CULTURE = {
  Human: "human", Imperial: "human", Breton: "human", Dhampir: "human",
  Nord: "nord", Reachmen: "reach", Redguard: "redguard",
  Elf: "elf", Eladrin: "elf", Altmer: "elf", Bosmer: "elf", Maormer: "elf", Tiradhel: "elf", Azurite: "elf",
  Dunmer: "dunmer", "Shadar-Kai": "shadar",
  Dwarf: "dwarf", Duergar: "dwarf", Deepborn: "dwarf",
  Halfling: "halfling", Gnome: "gnome",
  Orc: "orc", Orsimer: "orc", "Half-Troll": "orc",
  Goblin: "goblinoid", Hobgoblin: "goblinoid", Bugbear: "goblinoid",
  Dragonborn: "dragonborn", Kobold: "kobold", Ratfolk: "ratfolk",
  Tiefling: "tiefling", Aasimar: "celestial", Ardling: "celestial",
  Genasi: "genasi", Goliath: "goliath", Firbolg: "firbolg", Dryad: "fey", Satyr: "fey",
  Tabaxi: "tabaxi", Khajiit: "khajiit", Argonian: "argonian", Lizardfolk: "lizardfolk", "Yuan-Ti": "yuanti", Locathah: "locathah",
  Kenku: "kenku", Githyanki: "githyanki", Githzerai: "githzerai", Leonin: "leonin", Minotaur: "minotaur",
  Shifter: "shifter", Simian: "simian", Imga: "simian", Bullywug: "bullywug", Kalashtar: "kalashtar"
};
