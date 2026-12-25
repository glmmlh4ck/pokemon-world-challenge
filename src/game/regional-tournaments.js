import azul from '../data/trainers/azul.json';
import lance from '../data/trainers/lance.json';

const IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const set = (species, moves, item = 'Leftovers') => ({
  species, name: '', gender: '', item, level: 50, nature: 'Serious',
  ivs: { ...IVS }, evs: { ...EVS }, moves,
});

const lorelei = {
  id: 'lorelei-kanto', nombre: 'Lorelei', region: 'Kanto', clase: 'Alto Mando · Hielo',
  descripcion: 'La especialista de tipo Hielo del Alto Mando de Kanto.',
  sprite: 'lorelei-gen1',
  gen9: { normal: [
    set('Dewgong', ['Ice Beam', 'Surf', 'Encore', 'Rest'], 'Leftovers'),
    set('Cloyster', ['Icicle Spear', 'Shell Smash', 'Rock Blast', 'Ice Shard'], 'White Herb'),
    set('Slowbro', ['Scald', 'Psychic', 'Slack Off', 'Thunder Wave'], 'Rocky Helmet'),
    set('Jynx', ['Ice Beam', 'Psychic', 'Lovely Kiss', 'Focus Blast'], 'Focus Sash'),
    set('Lapras', ['Freeze-Dry', 'Surf', 'Thunderbolt', 'Ice Shard'], 'Assault Vest'),
    set('Articuno', ['Ice Beam', 'Hurricane', 'Roost', 'U-turn'], 'Heavy-Duty Boots'),
  ] },
};
const bruno = {
  id: 'bruno-kanto', nombre: 'Bruno', region: 'Kanto', clase: 'Alto Mando · Lucha',
  descripcion: 'El especialista de tipo Lucha del Alto Mando de Kanto.',
  sprite: 'bruno-gen1',
  gen9: { normal: [
    set('Onix', ['Stealth Rock', 'Earthquake', 'Rock Slide', 'Body Press'], 'Eviolite'),
    set('Hitmonlee', ['Close Combat', 'Knock Off', 'Stone Edge', 'Fake Out'], 'Life Orb'),
    set('Hitmonchan', ['Drain Punch', 'Ice Punch', 'Thunder Punch', 'Mach Punch'], 'Assault Vest'),
    set('Onix', ['Earthquake', 'Stone Edge', 'Dragon Tail', 'Stealth Rock'], 'Rocky Helmet'),
    set('Poliwrath', ['Close Combat', 'Liquidation', 'Ice Punch', 'Bulk Up'], 'Leftovers'),
    set('Machamp', ['Close Combat', 'Knock Off', 'Bullet Punch', 'Stone Edge'], 'Flame Orb'),
  ] },
};
const agatha = {
  id: 'agatha-kanto', nombre: 'Agatha', region: 'Kanto', clase: 'Alto Mando · Fantasma',
  descripcion: 'La veterana especialista en Pokémon de tipo Fantasma y Veneno.',
  sprite: 'agatha-gen1',
  gen9: { normal: [
    set('Gengar', ['Shadow Ball', 'Sludge Bomb', 'Focus Blast', 'Thunderbolt'], 'Life Orb'),
    set('Golbat', ['Brave Bird', 'Roost', 'Toxic', 'U-turn'], 'Eviolite'),
    set('Haunter', ['Shadow Ball', 'Sludge Bomb', 'Thunderbolt', 'Destiny Bond'], 'Focus Sash'),
    set('Arbok', ['Gunk Shot', 'Earthquake', 'Sucker Punch', 'Coil'], 'Black Sludge'),
    set('Weezing', ['Sludge Bomb', 'Flamethrower', 'Will-O-Wisp', 'Pain Split'], 'Black Sludge'),
    set('Gengar', ['Shadow Ball', 'Sludge Wave', 'Focus Blast', 'Nasty Plot'], 'Focus Sash'),
  ] },
};

const gym = (id, nombre, clase, descripcion, sprite, team) => ({
  id: id + '-kanto', nombre, region: 'Kanto', clase, descripcion, sprite,
  gen9: { normal: team.map(([species, moves, item]) => set(species, moves, item || 'Leftovers')) },
});
const brock = gym('brock','Brock','Líder de Gimnasio · Roca','Líder de Ciudad Plateada.','brock-gen1', [
  ['Geodude',['Stealth Rock','Earthquake','Rock Slide','Explosion'],'Eviolite'], ['Onix',['Stealth Rock','Earthquake','Rock Slide','Body Press'],'Rocky Helmet'],
  ['Omastar',['Shell Smash','Hydro Pump','Ice Beam','Earth Power'],'White Herb'], ['Kabutops',['Swords Dance','Stone Edge','Liquidation','Aqua Jet'],'Life Orb'],
  ['Aerodactyl',['Dual Wingbeat','Stone Edge','Earthquake','Roost'],'Heavy-Duty Boots'], ['Rhyperior',['Earthquake','Stone Edge','Megahorn','Rock Polish']],
]);
const misty = gym('misty','Misty','Líder de Gimnasio · Agua','Líder de Ciudad Celeste.','misty-gen1', [
  ['Golduck',['Hydro Pump','Psychic','Ice Beam','Encore'],'Life Orb'], ['Quagsire',['Liquidation','Earthquake','Recover','Toxic']],
  ['Starmie',['Surf','Psychic','Ice Beam','Recover']], ['Gyarados',['Dragon Dance','Waterfall','Earthquake','Ice Fang']],
  ['Lapras',['Freeze-Dry','Surf','Thunderbolt','Ice Shard']], ['Milotic',['Scald','Ice Beam','Recover','Haze']],
]);
const surge = gym('surge','Lt. Surge','Líder de Gimnasio · Eléctrico','Líder de Ciudad Carmín.','ltsurge-gen1', [
  ['Raichu',['Thunderbolt','Volt Switch','Surf','Nasty Plot']], ['Electrode',['Thunderbolt','Volt Switch','Taunt','Explosion']],
  ['Magneton',['Thunderbolt','Flash Cannon','Volt Switch','Thunder Wave']], ['Electabuzz',['Thunder Punch','Ice Punch','Earthquake','Cross Chop']],
  ['Jolteon',['Thunderbolt','Volt Switch','Shadow Ball','Thunder Wave']], ['Electivire',['Wild Charge','Ice Punch','Earthquake','Cross Chop']],
]);
const erika = gym('erika','Erika','Líder de Gimnasio · Planta','Líder de Ciudad Azulona.','erika-gen1', [
  ['Victreebel',['Leaf Blade','Power Whip','Sludge Bomb','Sleep Powder']], ['Tangela',['Giga Drain','Knock Off','Sleep Powder','Leech Seed']],
  ['Vileplume',['Giga Drain','Sludge Bomb','Moonblast','Strength Sap']], ['Bellossom',['Quiver Dance','Giga Drain','Moonblast','Sleep Powder']],
  ['Tangrowth',['Power Whip','Earthquake','Knock Off','Sleep Powder']], ['Venusaur',['Giga Drain','Sludge Bomb','Earth Power','Sleep Powder']],
]);
const koga = gym('koga','Koga','Líder de Gimnasio · Veneno','Líder de Ciudad Fucsia.','koga-gen1', [
  ['Weezing',['Sludge Bomb','Will-O-Wisp','Pain Split','Toxic Spikes']], ['Muk',['Poison Jab','Knock Off','Shadow Sneak','Curse']],
  ['Crobat',['Brave Bird','U-turn','Roost','Cross Poison']], ['Toxicroak',['Gunk Shot','Drain Punch','Sucker Punch','Swords Dance']],
  ['Drapion',['Knock Off','Poison Jab','Earthquake','Toxic Spikes']], ['Scolipede',['Megahorn','Poison Jab','Earthquake','Swords Dance']],
]);
const sabrina = gym('sabrina','Sabrina','Líder de Gimnasio · Psíquico','Líder de Ciudad Azafrán.','sabrina-gen1', [
  ['Alakazam',['Psychic','Focus Blast','Shadow Ball','Recover']], ['Mr. Mime',['Psychic','Dazzling Gleam','Encore','Thunder Wave']],
  ['Espeon',['Psychic','Dazzling Gleam','Shadow Ball','Calm Mind']], ['Gardevoir',['Psychic','Moonblast','Mystical Fire','Calm Mind']],
  ['Metagross',['Meteor Mash','Zen Headbutt','Earthquake','Bullet Punch']], ['Hatterene',['Psychic','Dazzling Gleam','Mystical Fire','Calm Mind']],
]);
const blaine = gym('blaine','Blaine','Líder de Gimnasio · Fuego','Líder de Isla Canela.','blaine-gen1', [
  ['Arcanine',['Flare Blitz','Extreme Speed','Wild Charge','Close Combat']], ['Rapidash',['Flare Blitz','High Horsepower','Wild Charge','Morning Sun']],
  ['Magmortar',['Fire Blast','Thunderbolt','Focus Blast','Psychic']], ['Ninetales',['Fire Blast','Energy Ball','Will-O-Wisp','Nasty Plot']],
  ['Torkoal',['Lava Plume','Earth Power','Rapid Spin','Stealth Rock']], ['Charizard',['Flamethrower','Air Slash','Dragon Pulse','Roost']],
]);
const giovanni = gym('giovanni','Giovanni','Líder de Gimnasio · Tierra','Líder de Ciudad Verde y jefe del Team Rocket.','giovanni-gen1', [
  ['Dugtrio',['Earthquake','Stone Edge','Sucker Punch','Memento']], ['Nidoking',['Earth Power','Sludge Wave','Ice Beam','Thunderbolt']],
  ['Nidoqueen',['Earth Power','Sludge Bomb','Ice Beam','Flamethrower']], ['Golem',['Earthquake','Stone Edge','Explosion','Stealth Rock']],
  ['Rhydon',['Earthquake','Stone Edge','Megahorn','Swords Dance']], ['Rhyperior',['Earthquake','Stone Edge','Megahorn','Ice Punch']],
]);
export const KANTO_LEAGUE_STAGES = [
  { id: 'brock', label: 'Gimnasio I', title: 'Brock', subtitle: 'Especialista en Roca', trainer: brock },
  { id: 'misty', label: 'Gimnasio II', title: 'Misty', subtitle: 'Especialista en Agua', trainer: misty },
  { id: 'surge', label: 'Gimnasio III', title: 'Lt. Surge', subtitle: 'Especialista en Eléctrico', trainer: surge },
  { id: 'erika', label: 'Gimnasio IV', title: 'Erika', subtitle: 'Especialista en Planta', trainer: erika },
  { id: 'koga', label: 'Gimnasio V', title: 'Koga', subtitle: 'Especialista en Veneno', trainer: koga },
  { id: 'sabrina', label: 'Gimnasio VI', title: 'Sabrina', subtitle: 'Especialista en Psíquico', trainer: sabrina },
  { id: 'blaine', label: 'Gimnasio VII', title: 'Blaine', subtitle: 'Especialista en Fuego', trainer: blaine },
  { id: 'giovanni', label: 'Gimnasio VIII', title: 'Giovanni', subtitle: 'Especialista en Tierra', trainer: giovanni },
  { id: 'lorelei', label: 'Alto Mando I', title: 'Lorelei', subtitle: 'Especialista en Hielo', trainer: lorelei },
  { id: 'bruno', label: 'Alto Mando II', title: 'Bruno', subtitle: 'Especialista en Lucha', trainer: bruno },
  { id: 'agatha', label: 'Alto Mando III', title: 'Agatha', subtitle: 'Especialista en Fantasma', trainer: agatha },
  { id: 'lance', label: 'Alto Mando IV', title: 'Lance', subtitle: 'Maestro Dragón', trainer: lance },
  { id: 'azul', label: 'Campeón', title: 'Azul', subtitle: 'El último desafío', trainer: azul },
];

export const KANTO_TOURNAMENT_REWARD = 150;


// Campañas regionales adicionales, en formato de combate 6 contra 6.
const REGIONAL_TEAM_POOLS = {
  Flying: ['Corviknight','Kilowattrel','Talonflame','Noivern','Salamence','Dragonite'],
  Bug: ['Lokix','Scizor','Volcarona','Heracross','Araquanid','Ribombee'],
  Normal: ['Maushold','Dudunsparce','Porygon2','Snorlax','Staraptor','Ursaluna'],
  Ghost: ['Gholdengo','Dragapult','Mimikyu','Annihilape','Skeledirge','Ceruledge'],
  Fighting: ['Annihilape','Great Tusk','Lucario','Gallade','Quaquaval','Iron Hands'],
  Steel: ['Kingambit','Gholdengo','Corviknight','Scizor','Tinkaton','Magnezone'],
  Water: ['Dondozo','Palafin','Greninja','Quaquaval','Gyarados','Azumarill'],
  Electric: ['Pawmot','Kilowattrel','Rotom-Wash','Magnezone','Bellibolt','Iron Hands'],
  Grass: ['Meowscarada','Amoonguss','Arboliva','Breloom','Rillaboom','Toedscruel'],
  Ice: ['Baxcalibur','Cetitan','Weavile','Froslass','Ninetales-Alola','Iron Bundle'],
  Poison: ['Clodsire','Glimmora','Toxapex','Dragalge','Gengar','Overqwil'],
  Psychic: ['Armarouge','Farigiraf','Espathra','Gardevoir','Slowking','Metagross'],
  Fire: ['Skeledirge','Arcanine','Volcarona','Ceruledge','Torkoal','Incineroar'],
  Ground: ['Clodsire','Great Tusk','Garchomp','Gastrodon','Hippowdon','Mamoswine'],
  Rock: ['Glimmora','Garganacl','Tyranitar','Lycanroc','Coalossal','Kleavor'],
  Dragon: ['Baxcalibur','Dragapult','Garchomp','Goodra','Salamence','Dragonite'],
  Dark: ['Kingambit','Meowscarada','Grimmsnarl','Hydreigon','Tyranitar','Krookodile'],
  Fairy: ['Tinkaton','Hatterene','Azumarill','Mimikyu','Gardevoir','Sylveon'],
  Mixed: ['Garchomp','Metagross','Volcarona','Rotom-Wash','Kingambit','Dragapult'],
};
const REGIONAL_MOVES = {
  Flying: ['Brave Bird','U-turn','Roost','Earthquake'], Bug: ['U-turn','X-Scissor','Stone Edge','Swords Dance'],
  Normal: ['Body Slam','Earthquake','Crunch','Protect'], Ghost: ['Shadow Ball','Shadow Claw','Will-O-Wisp','Protect'],
  Fighting: ['Close Combat','Drain Punch','Knock Off','Stone Edge'], Steel: ['Iron Head','Flash Cannon','Earthquake','Swords Dance'],
  Water: ['Surf','Liquidation','Ice Beam','Protect'], Electric: ['Thunderbolt','Volt Switch','Ice Punch','Protect'],
  Grass: ['Giga Drain','Leaf Blade','Earthquake','Sleep Powder'], Ice: ['Ice Beam','Icicle Crash','Earthquake','Protect'],
  Poison: ['Sludge Bomb','Poison Jab','Earthquake','Toxic'], Psychic: ['Psychic','Psyshock','Focus Blast','Calm Mind'],
  Fire: ['Flamethrower','Flare Blitz','Earthquake','Will-O-Wisp'], Ground: ['Earthquake','Stone Edge','Ice Punch','Stealth Rock'],
  Rock: ['Stone Edge','Rock Slide','Earthquake','Stealth Rock'], Dragon: ['Dragon Claw','Draco Meteor','Earthquake','Fire Blast'],
  Dark: ['Knock Off','Crunch','Sucker Punch','Swords Dance'], Fairy: ['Moonblast','Play Rough','Mystical Fire','Calm Mind'],
  Mixed: ['Earthquake','Thunderbolt','Ice Beam','Close Combat'],
};
const REGIONAL_ITEMS = ['Leftovers','Life Orb','Rocky Helmet','Focus Sash','Assault Vest','Heavy-Duty Boots'];
// Alineaciones de referencia inspiradas en los equipos de los juegos principales.
// Se mantienen seis puestos para adaptar el formato de campaña a los combates 6v6.
const REGIONAL_CANONICAL_TEAMS = {
  johto: {
    falkner: ['Pidgeot','Noctowl','Skarmory','Xatu','Crobat','Togekiss'],
    bugsy: ['Scyther','Scizor','Heracross','Pinsir','Yanmega','Vespiquen'],
    whitney: ['Clefable','Miltank','Tauros','Porygon2','Blissey','Snorlax'],
    morty: ['Gengar','Mismagius','Banette','Drifblim','Dusknoir','Spiritomb'],
    chuck: ['Poliwrath','Primeape','Hitmontop','Heracross','Machamp','Hariyama'],
    jasmine: ['Steelix','Magneton','Skarmory','Forretress','Scizor','Magnezone'],
    pryce: ['Dewgong','Jynx','Piloswine','Mamoswine','Glaceon','Walrein'],
    clair: ['Kingdra','Dragonair','Gyarados','Dragonite','Salamence','Haxorus'],
    will: ['Xatu','Slowbro','Jynx','Exeggutor','Espeon','Metagross'],
    koga: ['Crobat','Muk','Ariados','Venomoth','Toxicroak','Drapion'],
    bruno: ['Hitmontop','Hitmonlee','Hitmonchan','Machamp','Hariyama','Lucario'],
    karen: ['Umbreon','Murkrow','Houndoom','Gengar','Tyranitar','Weavile'],
    lance: ['Dragonite','Gyarados','Charizard','Aerodactyl','Kingdra','Salamence'],
  },
  hoenn: {
    roxanne: ['Geodude','Nosepass','Aron','Lunatone','Solrock','Cradily'],
    brawly: ['Machop','Meditite','Makuhita','Hariyama','Breloom','Medicham'],
    wattson: ['Magnemite','Voltorb','Electrike','Manectric','Magneton','Magnezone'],
    flannery: ['Slugma','Numel','Camerupt','Torkoal','Magcargo','Blaziken'],
    norman: ['Slaking','Vigoroth','Linoone','Spinda','Exploud','Zangoose'],
    winona: ['Swellow','Pelipper','Skarmory','Altaria','Tropius','Salamence'],
    'tate-liza': ['Solrock','Lunatone','Claydol','Xatu','Metagross','Gallade'],
    juan: ['Luvdisc','Whiscash','Sealeo','Kingdra','Walrein','Milotic'],
    sidney: ['Mightyena','Shiftry','Cacturne','Sharpedo','Absol','Honchkrow'],
    phoebe: ['Dusclops','Sableye','Banette','Dusknoir','Drifblim','Froslass'],
    glacia: ['Sealeo','Glalie','Walrein','Froslass','Abomasnow','Mamoswine'],
    drake: ['Shelgon','Altaria','Flygon','Kingdra','Salamence','Dragonite'],
    wallace: ['Wailord','Tentacruel','Ludicolo','Whiscash','Milotic','Gyarados'],
  },
  sinnoh: {
    roark: ['Geodude','Onix','Cranidos','Rampardos','Probopass','Bastiodon'],
    gardenia: ['Turtwig','Cherrim','Roserade','Tropius','Carnivine','Tangrowth'],
    maylene: ['Meditite','Machoke','Lucario','Medicham','Gallade','Infernape'],
    wake: ['Gyarados','Quagsire','Floatzel','Ludicolo','Gastrodon','Empoleon'],
    fantina: ['Duskull','Haunter','Mismagius','Drifblim','Gengar','Froslass'],
    byron: ['Magneton','Steelix','Bastiodon','Bronzong','Magnezone','Empoleon'],
    candice: ['Snover','Sneasel','Piloswine','Abomasnow','Froslass','Mamoswine'],
    volkner: ['Raichu','Octillery','Ambipom','Luxray','Electivire','Jolteon'],
    aaron: ['Dustox','Beautifly','Vespiquen','Heracross','Drapion','Yanmega'],
    bertha: ['Whiscash','Sudowoodo','Golem','Hippowdon','Rhyperior','Gliscor'],
    flint: ['Rapidash','Steelix','Drifblim','Lopunny','Infernape','Magmortar'],
    lucian: ['Mr. Mime','Girafarig','Medicham','Alakazam','Bronzong','Gallade'],
    cynthia: ['Spiritomb','Roserade','Gastrodon','Lucario','Milotic','Garchomp'],
  },
  teselia: {
    cilan: ['Lilligant','Simisage','Whimsicott','Leavanny','Sawsbuck','Serperior'],
    lenora: ['Herdier','Watchog','Stoutland','Bouffalant','Cinccino','Meloetta'],
    burgh: ['Whirlipede','Dwebble','Leavanny','Escavalier','Crustle','Volcarona'],
    elesa: ['Emolga','Zebstrika','Flaaffy','Eelektross','Galvantula','Jolteon'],
    clay: ['Krokorok','Palpitoad','Excadrill','Krookodile','Golurk','Seismitoad'],
    skyla: ['Swoobat','Unfezant','Swanna','Sigilyph','Braviary','Mandibuzz'],
    brycen: ['Vanillish','Cryogonal','Beartic','Vanilluxe','Froslass','Baxcalibur'],
    drayden: ['Druddigon','Zweilous','Haxorus','Drampa','Hydreigon','Goodra'],
    shauntal: ['Cofagrigus','Jellicent','Golurk','Chandelure','Froslass','Dragapult'],
    grimsley: ['Liepard','Scrafty','Krookodile','Bisharp','Mandibuzz','Zoroark'],
    caitlin: ['Musharna','Reuniclus','Sigilyph','Gothitelle','Metagross','Alakazam'],
    marshal: ['Throh','Sawk','Conkeldurr','Mienshao','Cobalion','Terrakion'],
    alder: ['Accelgor','Escavalier','Bouffalant','Druddigon','Vanilluxe','Volcarona'],
  },
  kalos: {
    viola: ['Surskit','Vivillon','Masquerain','Heracross','Scizor','Pinsir'],
    grant: ['Amaura','Tyrunt','Tyrantrum','Aurorus','Tyranitar','Aerodactyl'],
    korrina: ['Mienfoo','Machoke','Hawlucha','Lucario','Mienshao','Gallade'],
    ramos: ['Weepinbell','Gogoat','Jumpluff','Trevenant','Ferrothorn','Chesnaught'],
    clemont: ['Emolga','Magneton','Heliolisk','Eelektross','Magnezone','Rotom'],
    valerie: ['Mawile','Mr. Mime','Sylveon','Aromatisse','Slurpuff','Florges'],
    olympia: ['Sigilyph','Slowking','Meowstic','Malamar','Delphox','Espeon'],
    wulfric: ['Abomasnow','Cryogonal','Avalugg','Beartic','Weavile','Aurorus'],
    malva: ['Pyroar','Talonflame','Chandelure','Torkoal','Volcarona','Delphox'],
    siebold: ['Clawitzer','Starmie','Gyarados','Barbaracle','Dragalge','Greninja'],
    wikstrom: ['Klefki','Probopass','Scizor','Aegislash','Bisharp','Magnezone'],
    drasna: ['Dragalge','Druddigon','Altaria','Noivern','Goodra','Tyrantrum'],
    diantha: ['Hawlucha','Tyrantrum','Aurorus','Gourgeist','Goodra','Gardevoir'],
  },
  alola: {
    ilima: ['Gumshoos','Smeargle','Komala','Bewear','Braviary','Porygon-Z'],
    lana: ['Araquanid','Wishiwashi','Bruxish','Lanturn','Primarina','Golisopod'],
    kiawe: ['Marowak-Alola','Salazzle','Turtonator','Talonflame','Incineroar','Ninetales-Alola'],
    mallow: ['Lurantis','Shiinotic','Tsareena','Dhelmise','Tropius','Decidueye'],
    sophocles: ['Togedemaru','Vikavolt','Charjabug','Alolan-Raichu','Magnezone','Electivire'],
    mina: ['Ribombee','Granbull','Comfey','Mimikyu','Primarina','Sylveon'],
    hala: ['Hariyama','Crabominable','Bewear','Passimian','Kommo-o','Incineroar'],
    olivia: ['Lycanroc','Carbink','Golem-Alola','Probopass','Tyranitar','Gigalith'],
    acerola: ['Banette','Dhelmise','Froslass','Palossand','Drifblim','Mimikyu'],
    kahili: ['Toucannon','Oricorio','Mandibuzz','Crobat','Skarmory','Braviary'],
    molayne: ['Dugtrio-Alola','Magnezone','Metagross','Bisharp','Skarmory','Klefki'],
    nanu: ['Persian-Alola','Krookodile','Sableye','Absol','Honchkrow','Umbreon'],
    kukui: ['Lycanroc','Ninetales-Alola','Braviary','Magnezone','Snorlax','Incineroar'],
  },
  galar: {
    milo: ['Eldegoss','Flapple','Appletun','Ferrothorn','Rillaboom','Whimsicott'],
    nessa: ['Goldeen','Drednaw','Barraskewda','Golisopod','Seaking','Milotic'],
    kabu: ['Ninetales','Arcanine','Centiskorch','Torkoal','Coalossal','Cinderace'],
    bea: ['Hitmontop','Pangoro','Sirfetch'd','Grapploct','Falinks','Machamp'],
    allister: ['Yamask-Galar','Mimikyu','Cursola','Polteageist','Gengar','Runerigus'],
    opal: ['Weezing-Galar','Mawile','Togekiss','Alcremie','Hatterene','Grimmsnarl'],
    piers: ['Scrafty','Malamar','Skuntank','Obstagoon','Drapion','Grimmsnarl'],
    raihan: ['Gigalith','Flygon','Sandaconda','Duraludon','Goodra','Dragapult'],
    marnie: ['Liepard','Toxicroak','Scrafty','Morpeko','Grimmsnarl','Mawile'],
    bede: ['Musharna','Gardevoir','Hatterene','Gothitelle','Rapidash-Galar','Alakazam'],
    hop: ['Dubwool','Corviknight','Pincurchin','Snorlax','Cramorant','Zamazenta'],
    'rai-han': ['Torkoal','Goodra','Flygon','Duraludon','Turtonator','Dragapult'],
    leon: ['Aegislash','Dragapult','Haxorus','Mr. Rime','Rhyperior','Charizard'],
  },
  paldea: {
    katy: ['Lokix','Spidops','Heracross','Forretress','Ursaring','Teddiursa'],
    brassius: ['Arboliva','Sudowoodo','Breloom','Lilligant','Toedscruel','Brambleghast'],
    iono: ['Wattrel','Bellibolt','Luxio','Electrode','Mismagius','Kilowattrel'],
    kofu: ['Veluza','Wugtrio','Clawitzer','Pelipper','Dondozo','Palafin'],
    larry: ['Komala','Dudunsparce','Braviary','Staraptor','Flamigo','Pidgeot'],
    ryme: ['Mimikyu','Banette','Houndstone','Spiritomb','Toxtricity','Annihilape'],
    tulip: ['Farigiraf','Gardevoir','Espathra','Florges','Gallade','Gothitelle'],
    grusha: ['Frosmoth','Beartic','Cetitan','Weavile','Altaria','Baxcalibur'],
    rika: ['Whiscash','Camerupt','Donphan','Dugtrio','Clodsire','Great Tusk'],
    poppy: ['Copperajah','Magnezone','Bronzong','Corviknight','Tinkaton','Gholdengo'],
    'larry-elite': ['Tropius','Oricorio','Altaria','Staraptor','Flamigo','Kilowattrel'],
    hassel: ['Noivern','Dragalge','Haxorus','Flapple','Baxcalibur','Dragapult'],
    geeta: ['Espathra','Gogoat','Veluza','Avalugg','Kingambit','Glimmora'],
  },
};

const makeRegionalTrainer = (regionId, row, index) => {
  const [id, nombre, subtitle, sprite, type] = row;
  const canonical = REGIONAL_CANONICAL_TEAMS[regionId]?.[id];
  const pool = REGIONAL_TEAM_POOLS[type] || REGIONAL_TEAM_POOLS.Mixed;
  const moves = REGIONAL_MOVES[type] || REGIONAL_MOVES.Mixed;
  const speciesLineup = canonical || pool;
  const team = speciesLineup.map((species, i) => set(species, [...moves], REGIONAL_ITEMS[(i + index) % REGIONAL_ITEMS.length]));
  return { id: id + '-' + regionId, nombre, region: regionId, clase: subtitle,
    descripcion: nombre + ', rival del desafío regional de ' + regionId + '.', sprite, gen9: { normal: team } };
};
const makeRegionalStages = (regionId, rows) => rows.map((row, index) => {
  const trainer = makeRegionalTrainer(regionId, row, index);
  const kind = index < 8 ? 'gym' : index < 12 ? 'elite' : 'champion';
  const roman = ['I','II','III','IV','V','VI','VII','VIII'];
  const firstGroup = regionId === 'alola' ? 'Gran Prueba ' : regionId === 'galar' ? 'Estadio ' : 'Gimnasio ';
  const eliteGroup = regionId === 'galar' ? 'Copa ' : 'Alto Mando ';
  return { id: row[0], label: kind === 'gym' ? firstGroup + roman[index] : kind === 'elite' ? eliteGroup + roman[index - 8] : 'Campeón',
    title: row[1], subtitle: row[2], trainer, kind };
});

const REGIONAL_ROSTERS = {
  johto: [
    ['falkner','Falkner','Especialista en Volador','falkner-gen2','Flying'],['bugsy','Bugsy','Especialista en Bicho','bugsy','Bug'],
    ['whitney','Whitney','Especialista en Normal','whitney-gen2','Normal'],['morty','Morty','Especialista en Fantasma','morty-gen2','Ghost'],
    ['chuck','Chuck','Especialista en Lucha','chuck','Fighting'],['jasmine','Jasmine','Especialista en Acero','acetrainer','Steel'],
    ['pryce','Pryce','Especialista en Hielo','pryce-gen2','Ice'],['clair','Clair','Especialista en Dragón','clair-gen2','Dragon'],
    ['will','Will','Alto Mando · Psíquico','will-gen2','Psychic'],['koga','Koga','Alto Mando · Veneno','koga-gen2','Poison'],
    ['bruno','Bruno','Alto Mando · Lucha','bruno-gen2','Fighting'],['karen','Karen','Alto Mando · Siniestro','karen-gen2','Dark'],
    ['lance','Lance','Campeón · Dragón','lance','Mixed'],
  ],
  hoenn: [
    ['roxanne','Roxanne','Especialista en Roca','roxanne','Rock'],['brawly','Brawly','Especialista en Lucha','brawly-gen3','Fighting'],
    ['wattson','Wattson','Especialista en Eléctrico','wattson','Electric'],['flannery','Flannery','Especialista en Fuego','flannery','Fire'],
    ['norman','Norman','Especialista en Normal','acetrainer','Normal'],['winona','Winona','Especialista en Volador','acetrainer','Flying'],
    ['tate-liza','Tate y Liza','Especialistas en Psíquico','tateandliza-gen3','Psychic'],['juan','Juan','Especialista en Agua','juan','Water'],
    ['sidney','Sidney','Alto Mando · Siniestro','acetrainer','Dark'],['phoebe','Phoebe','Alto Mando · Fantasma','phoebe-gen3','Ghost'],
    ['glacia','Glacia','Alto Mando · Hielo','glacia','Ice'],['drake','Drake','Alto Mando · Dragón','acetrainer','Dragon'],
    ['wallace','Wallace','Campeón · Agua','wallace','Water'],
  ],
  sinnoh: [
    ['roark','Roark','Especialista en Roca','roark','Rock'],['gardenia','Gardenia','Especialista en Planta','acetrainer','Grass'],
    ['maylene','Maylene','Especialista en Lucha','acetrainer','Fighting'],['wake','Crasher Wake','Especialista en Agua','acetrainer','Water'],
    ['fantina','Fantina','Especialista en Fantasma','fantina','Ghost'],['byron','Byron','Especialista en Acero','byron','Steel'],
    ['candice','Candice','Especialista en Hielo','candice','Ice'],['volkner','Volkner','Especialista en Eléctrico','volkner','Electric'],
    ['aaron','Aaron','Alto Mando · Bicho','aaron','Bug'],['bertha','Bertha','Alto Mando · Tierra','bertha','Ground'],
    ['flint','Flint','Alto Mando · Fuego','flint','Fire'],['lucian','Lucian','Alto Mando · Psíquico','acetrainer','Psychic'],
    ['cynthia','Cynthia','Campeona · Sinnoh','cynthia-gen4','Mixed'],
  ],
  teselia: [
    ['cilan','Cilan','Especialista en Planta','cilan','Grass'],['lenora','Lenora','Especialista en Normal','acetrainer','Normal'],
    ['burgh','Burgh','Especialista en Bicho','burgh','Bug'],['elesa','Elesa','Especialista en Eléctrico','elesa','Electric'],
    ['clay','Clay','Especialista en Tierra','clay','Ground'],['skyla','Skyla','Especialista en Volador','skyla-masters','Flying'],
    ['brycen','Brycen','Especialista en Hielo','brycen','Ice'],['drayden','Drayden','Especialista en Dragón','acetrainer','Dragon'],
    ['shauntal','Shauntal','Alto Mando · Fantasma','shauntal','Ghost'],['grimsley','Grimsley','Alto Mando · Siniestro','grimsley','Dark'],
    ['caitlin','Caitlin','Alto Mando · Psíquico','acetrainer','Psychic'],['marshal','Marshal','Alto Mando · Lucha','acetrainer','Fighting'],
    ['alder','Alder','Campeón · Teselia','alder','Mixed'],
  ],
  kalos: [
    ['viola','Viola','Especialista en Bicho','viola','Bug'],['grant','Grant','Especialista en Roca','grant','Rock'],
    ['korrina','Korrina','Especialista en Lucha','acetrainer','Fighting'],['ramos','Ramos','Especialista en Planta','ramos','Grass'],
    ['clemont','Clemont','Especialista en Eléctrico','clemont','Electric'],['valerie','Valerie','Especialista en Hada','acetrainer','Fairy'],
    ['olympia','Olympia','Especialista en Psíquico','olympia','Psychic'],['wulfric','Wulfric','Especialista en Hielo','wulfric','Ice'],
    ['malva','Malva','Alto Mando · Fuego','malva','Fire'],['siebold','Siebold','Alto Mando · Agua','siebold','Water'],
    ['wikstrom','Wikstrom','Alto Mando · Acero','wikstrom','Steel'],['drasna','Drasna','Alto Mando · Dragón','acetrainer','Dragon'],
    ['diantha','Diantha','Campeona · Kalos','diantha','Mixed'],
  ],
  alola: [
    ['ilima','Ilima','Gran Prueba · Normal','ilima','Normal'],['lana','Lana','Gran Prueba · Agua','lana','Water'],
    ['kiawe','Kiawe','Gran Prueba · Fuego','kiawe','Fire'],['mallow','Mallow','Gran Prueba · Planta','mallow','Grass'],
    ['sophocles','Sophocles','Gran Prueba · Eléctrico','sophocles','Electric'],['mina','Mina','Gran Prueba · Hada','mina','Fairy'],
    ['hala','Hala','Gran Prueba · Lucha','hala','Fighting'],['olivia','Olivia','Gran Prueba · Roca','olivia','Rock'],
    ['acerola','Acerola','Alto Mando · Fantasma','acerola','Ghost'],['kahili','Kahili','Alto Mando · Volador','kahili','Flying'],
    ['molayne','Molayne','Alto Mando · Acero','acetrainer','Steel'],['nanu','Nanu','Desafío de la isla · Siniestro','acetrainer','Dark'],
    ['kukui','Profesor Kukui','Campeón · Alola','kukui','Mixed'],
  ],
  galar: [
    ['milo','Milo','Estadio · Planta','milo','Grass'],['nessa','Nessa','Estadio · Agua','nessa','Water'],
    ['kabu','Kabu','Estadio · Fuego','acetrainer','Fire'],['bea','Bea','Estadio · Lucha','bea','Fighting'],
    ['allister','Allister','Estadio · Fantasma','allister','Ghost'],['opal','Opal','Estadio · Hada','opal','Fairy'],
    ['piers','Piers','Estadio · Siniestro','piers','Dark'],['raihan','Raihan','Estadio · Dragón','raihan','Dragon'],
    ['marnie','Marnie','Copa de Campeones · Siniestro','acetrainer','Dark'],['bede','Bede','Copa de Campeones · Psíquico','bede-leader','Psychic'],
    ['hop','Hop','Copa de Campeones · Rival','hop','Mixed'],['rai-han','Raihan','Finalista de la Copa · Dragón','raihan','Dragon'],
    ['leon','Leon','Campeón · Galar','leon','Mixed'],
  ],
  paldea: [
    ['katy','Katy','Especialista en Bicho','katy','Bug'],['brassius','Brassius','Especialista en Planta','brassius','Grass'],
    ['iono','Iono','Especialista en Eléctrico','acetrainer','Electric'],['kofu','Kofu','Especialista en Agua','kofu','Water'],
    ['larry','Larry','Especialista en Normal','larry','Normal'],['ryme','Ryme','Especialista en Fantasma','acetrainer','Ghost'],
    ['tulip','Tulip','Especialista en Psíquico','tulip','Psychic'],['grusha','Grusha','Especialista en Hielo','acetrainer','Ice'],
    ['rika','Rika','Alto Mando · Tierra','acetrainer','Ground'],['poppy','Poppy','Alto Mando · Acero','acetrainer','Steel'],
    ['larry-elite','Larry','Alto Mando · Volador','larry','Flying'],['hassel','Hassel','Alto Mando · Dragón','acetrainer','Dragon'],
    ['geeta','Ságita','Campeona · Paldea','geeta','Mixed'],
  ],
};
export const REGIONAL_LEAGUES = Object.fromEntries(
  Object.entries(REGIONAL_ROSTERS).map(([regionId, rows]) => [regionId, makeRegionalStages(regionId, rows)]),
);
export const getRegionalLeague = (regionId = 'kanto') => regionId === 'kanto' ? KANTO_LEAGUE_STAGES : REGIONAL_LEAGUES[regionId] || null;
export const REGIONAL_TOURNAMENT_REWARD = KANTO_TOURNAMENT_REWARD;
