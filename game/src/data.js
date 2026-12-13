// EMBERDECK data: every card, enemy and relic in the game, as plain tables.
// The one-sentence mechanic: burn a card forever to double your next card.
// Kindling cards also fire their Kindling line when they are burned.

export const MECHANIC = 'BURN A CARD FOREVER — DOUBLE YOUR NEXT CARD';

// fx keys the engine understands: dmg, hits, aoe, block, draw, energy, heal,
// gold, vuln, weak, ember (burning stacks), str, dex, thorns, regen, purge
// (remove a debuff), exhaust (this card leaves the fight), double (arm x2).
// kindling: an fx object that fires only when the card is burned from hand.
export const CARDS = [
  // ---- starter deck (10 cards) ----
  { id:'strike', name:'Ember Strike', cost:1, type:'Attack', rarity:'Starter', icon:'🗡', text:'Deal 7 damage.', fx:{dmg:7}, up:{text:'Deal 10 damage.', fx:{dmg:10}} },
  { id:'guard', name:'Ash Guard', cost:1, type:'Skill', rarity:'Starter', icon:'🛡', text:'Gain 6 Block.', fx:{block:6}, up:{text:'Gain 9 Block.', fx:{block:9}} },
  { id:'kindle', name:'Kindle', cost:0, type:'Skill', rarity:'Starter', icon:'🔥', text:'Draw 1 card. Kindling: gain 1 Energy.', fx:{draw:1}, kindling:{energy:1}, up:{text:'Draw 2 cards. Kindling: gain 1 Energy.', fx:{draw:2}} },
  { id:'jab', name:'Cinder Jab', cost:0, type:'Attack', rarity:'Starter', icon:'✊', text:'Deal 3 damage. Kindling: deal 5 to ALL.', fx:{dmg:3}, kindling:{aoe:5}, up:{text:'Deal 5 damage. Kindling: deal 7 to ALL.', fx:{dmg:5}, kindling:{aoe:7}} },
  // ---- common ----
  { id:'slash', name:'Twin Slash', cost:1, type:'Attack', rarity:'Common', icon:'⚔', text:'Deal 4 damage twice.', fx:{dmg:4,hits:2}, up:{text:'Deal 6 damage twice.', fx:{dmg:6,hits:2}} },
  { id:'wall', name:'Stone Wall', cost:2, type:'Skill', rarity:'Common', icon:'🧱', text:'Gain 13 Block.', fx:{block:13}, up:{text:'Gain 18 Block.', fx:{block:18}} },
  { id:'shove', name:'Shove', cost:1, type:'Attack', rarity:'Common', icon:'💨', text:'Deal 5. Apply 1 Weak.', fx:{dmg:5,weak:1}, up:{text:'Deal 8. Apply 2 Weak.', fx:{dmg:8,weak:2}} },
  { id:'expose', name:'Expose', cost:1, type:'Skill', rarity:'Common', icon:'🎯', text:'Apply 2 Vulnerable.', fx:{vuln:2}, up:{text:'Apply 3 Vulnerable.', fx:{vuln:3}} },
  { id:'spark', name:'Spark', cost:0, type:'Attack', rarity:'Common', icon:'✨', text:'Deal 2. Apply 2 Ember.', fx:{dmg:2,ember:2}, up:{text:'Deal 4. Apply 3 Ember.', fx:{dmg:4,ember:3}} },
  { id:'bandage', name:'Field Dressing', cost:1, type:'Skill', rarity:'Common', icon:'🩹', text:'Heal 4. Exhaust.', fx:{heal:4,exhaust:1}, up:{text:'Heal 7. Exhaust.', fx:{heal:7,exhaust:1}} },
  { id:'focus', name:'Deep Breath', cost:1, type:'Skill', rarity:'Common', icon:'🌬', text:'Draw 2 cards.', fx:{draw:2}, up:{text:'Draw 3 cards.', fx:{draw:3}} },
  { id:'sweep', name:'Wide Sweep', cost:2, type:'Attack', rarity:'Common', icon:'🌪', text:'Deal 8 to ALL enemies.', fx:{aoe:8}, up:{text:'Deal 12 to ALL enemies.', fx:{aoe:12}} },
  { id:'brace', name:'Brace', cost:0, type:'Skill', rarity:'Common', icon:'🦶', text:'Gain 3 Block. Kindling: gain 8 Block.', fx:{block:3}, kindling:{block:8}, up:{text:'Gain 5 Block. Kindling: gain 11 Block.', fx:{block:5}, kindling:{block:11}} },
  { id:'toss', name:'Oil Flask', cost:1, type:'Attack', rarity:'Common', icon:'🍶', text:'Apply 4 Ember to ALL.', fx:{emberAll:4}, up:{text:'Apply 6 Ember to ALL.', fx:{emberAll:6}} },
  { id:'pickpocket', name:'Pickpocket', cost:0, type:'Skill', rarity:'Common', icon:'🪙', text:'Gain 12 Gold. Exhaust.', fx:{gold:12,exhaust:1}, up:{text:'Gain 22 Gold. Exhaust.', fx:{gold:22,exhaust:1}} },
  { id:'roll', name:'Combat Roll', cost:1, type:'Skill', rarity:'Common', icon:'🌀', text:'Gain 6 Block. Draw 1.', fx:{block:6,draw:1}, up:{text:'Gain 9 Block. Draw 1.', fx:{block:9,draw:1}} },
  // ---- uncommon ----
  { id:'heavy', name:'Anvil Drop', cost:2, type:'Attack', rarity:'Uncommon', icon:'⚒', text:'Deal 17 damage.', fx:{dmg:17}, up:{text:'Deal 24 damage.', fx:{dmg:24}} },
  { id:'flurry', name:'Flurry', cost:1, type:'Attack', rarity:'Uncommon', icon:'🌀', text:'Deal 3 damage 3 times.', fx:{dmg:3,hits:3}, up:{text:'Deal 4 damage 3 times.', fx:{dmg:4,hits:3}} },
  { id:'pyre', name:'Pyre', cost:1, type:'Power', rarity:'Uncommon', icon:'🔆', text:'At turn start, ALL enemies take 3.', fx:{power:'pyre',n:3}, up:{text:'At turn start, ALL enemies take 5.', fx:{power:'pyre',n:5}} },
  { id:'muscle', name:'Forge Muscle', cost:1, type:'Power', rarity:'Uncommon', icon:'💪', text:'Gain 2 Strength.', fx:{str:2}, up:{text:'Gain 3 Strength.', fx:{str:3}} },
  { id:'footwork', name:'Footwork', cost:1, type:'Power', rarity:'Uncommon', icon:'👣', text:'Gain 2 Dexterity.', fx:{dex:2}, up:{text:'Gain 3 Dexterity.', fx:{dex:3}} },
  { id:'thorns', name:'Briar Coat', cost:1, type:'Power', rarity:'Uncommon', icon:'🌵', text:'Gain 4 Thorns.', fx:{thorns:4}, up:{text:'Gain 6 Thorns.', fx:{thorns:6}} },
  { id:'secondwind', name:'Second Wind', cost:1, type:'Skill', rarity:'Uncommon', icon:'🍃', text:'Heal 3. Draw 2. Kindling: heal 6.', fx:{heal:3,draw:2}, kindling:{heal:6}, up:{text:'Heal 5. Draw 2. Kindling: heal 9.', fx:{heal:5,draw:2}, kindling:{heal:9}} },
  { id:'sunder', name:'Sunder', cost:2, type:'Attack', rarity:'Uncommon', icon:'🪓', text:'Deal 12. Apply 2 Vulnerable.', fx:{dmg:12,vuln:2}, up:{text:'Deal 16. Apply 3 Vulnerable.', fx:{dmg:16,vuln:3}} },
  { id:'aegis', name:'Aegis', cost:2, type:'Skill', rarity:'Uncommon', icon:'🔰', text:'Gain 11 Block. Gain 1 Dexterity.', fx:{block:11,dex:1}, up:{text:'Gain 15 Block. Gain 1 Dexterity.', fx:{block:15,dex:1}} },
  { id:'ignite', name:'Ignite', cost:1, type:'Attack', rarity:'Uncommon', icon:'🧨', text:'Deal 7. Double its Ember stacks.', fx:{dmg:7,ignite:1}, up:{text:'Deal 10. Double its Ember stacks.', fx:{dmg:10,ignite:1}} },
  { id:'adrenal', name:'Adrenaline', cost:0, type:'Skill', rarity:'Uncommon', icon:'💉', text:'Gain 2 Energy. Exhaust.', fx:{energy:2,exhaust:1}, up:{text:'Gain 2 Energy. Draw 1. Exhaust.', fx:{energy:2,draw:1,exhaust:1}} },
  { id:'whirl', name:'Whirlwind', cost:2, type:'Attack', rarity:'Uncommon', icon:'🌊', text:'Deal 6 to ALL twice.', fx:{aoe:6,hits:2}, up:{text:'Deal 9 to ALL twice.', fx:{aoe:9,hits:2}} },
  { id:'sacrifice', name:'Sacrifice', cost:0, type:'Skill', rarity:'Uncommon', icon:'🕯', text:'Double your next card. Exhaust.', fx:{double:1,exhaust:1}, up:{text:'Double your next card. Draw 1. Exhaust.', fx:{double:1,draw:1,exhaust:1}} },
  { id:'tithe', name:'Blood Tithe', cost:1, type:'Skill', rarity:'Uncommon', icon:'🩸', text:'Lose 3 HP. Draw 3. Gain 1 Energy.', fx:{loseHp:3,draw:3,energy:1}, up:{text:'Lose 2 HP. Draw 3. Gain 1 Energy.', fx:{loseHp:2,draw:3,energy:1}} },
  // ---- rare ----
  { id:'meteor', name:'Meteor', cost:3, type:'Attack', rarity:'Rare', icon:'☄', text:'Deal 28 to ALL. Exhaust.', fx:{aoe:28,exhaust:1}, up:{text:'Deal 38 to ALL. Exhaust.', fx:{aoe:38,exhaust:1}} },
  { id:'phoenix', name:'Phoenix Heart', cost:2, type:'Power', rarity:'Rare', icon:'🦅', text:'Regen 3. Kindling: heal 12.', fx:{regen:3}, kindling:{heal:12}, up:{text:'Regen 4. Kindling: heal 16.', fx:{regen:4}, kindling:{heal:16}} },
  { id:'execution', name:'Execution', cost:2, type:'Attack', rarity:'Rare', icon:'⚖', text:'Deal 14. If target below half HP, deal 14 more.', fx:{dmg:14,execute:14}, up:{text:'Deal 18. If target below half HP, deal 18 more.', fx:{dmg:18,execute:18}} },
  { id:'fortress', name:'Fortress', cost:3, type:'Skill', rarity:'Rare', icon:'🏰', text:'Gain 26 Block. Gain 2 Thorns.', fx:{block:26,thorns:2}, up:{text:'Gain 34 Block. Gain 3 Thorns.', fx:{block:34,thorns:3}} },
  { id:'wildfire', name:'Wildfire', cost:2, type:'Power', rarity:'Rare', icon:'🌋', text:'Burning a card also deals 6 to ALL.', fx:{power:'wildfire',n:6}, up:{text:'Burning a card also deals 10 to ALL.', fx:{power:'wildfire',n:10}} },
  { id:'storm', name:'Blade Storm', cost:2, type:'Attack', rarity:'Rare', icon:'🌩', text:'Deal 5 damage 4 times.', fx:{dmg:5,hits:4}, up:{text:'Deal 7 damage 4 times.', fx:{dmg:7,hits:4}} },
  { id:'greed', name:'Dragon Greed', cost:1, type:'Skill', rarity:'Rare', icon:'🐲', text:'Gain 30 Gold. Draw 1. Exhaust.', fx:{gold:30,draw:1,exhaust:1}, up:{text:'Gain 45 Gold. Draw 2. Exhaust.', fx:{gold:45,draw:2,exhaust:1}} },
  { id:'immolate', name:'Immolate', cost:2, type:'Attack', rarity:'Rare', icon:'☀', text:'Deal 21. Kindling: deal 12 to ALL.', fx:{dmg:21}, kindling:{aoe:12}, up:{text:'Deal 28. Kindling: deal 16 to ALL.', fx:{dmg:28}, kindling:{aoe:16}} },
  { id:'timewarp', name:'Ember Echo', cost:1, type:'Skill', rarity:'Rare', icon:'⏳', text:'Draw 3. Gain 1 Energy. Exhaust.', fx:{draw:3,energy:1,exhaust:1}, up:{text:'Draw 4. Gain 1 Energy. Exhaust.', fx:{draw:4,energy:1,exhaust:1}} },
  { id:'bargain', name:'Ashen Bargain', cost:0, type:'Skill', rarity:'Uncommon', icon:'🤝', text:'Lose 4 HP. Draw 3. Gain 1 Energy. Exhaust.', fx:{loseHp:4,draw:3,energy:1,exhaust:1}, up:{text:'Lose 3 HP. Draw 3. Gain 1 Energy. Exhaust.', fx:{loseHp:3,draw:3,energy:1,exhaust:1}} },
  { id:'cindershield', name:'Cinder Shield', cost:1, type:'Skill', rarity:'Common', icon:'♨', text:'Gain 7 Block. Apply 2 Ember to ALL.', fx:{block:7,emberAll:2}, up:{text:'Gain 10 Block. Apply 3 Ember to ALL.', fx:{block:10,emberAll:3}} },
  { id:'lastember', name:'Last Ember', cost:1, type:'Attack', rarity:'Rare', icon:'🕯', text:'Deal 9. Kindling: deal 18 to ALL.', fx:{dmg:9}, kindling:{aoe:18}, up:{text:'Deal 13. Kindling: deal 24 to ALL.', fx:{dmg:13}, kindling:{aoe:24}} },
  // ---- curses / status (never drafted, inflicted) ----
  { id:'ash', name:'Ash', cost:1, type:'Curse', rarity:'Curse', icon:'🌫', text:'Unplayable. Burn it for free.', fx:{}, unplayable:1 },
  { id:'wound', name:'Wound', cost:1, type:'Curse', rarity:'Curse', icon:'🩸', text:'Unplayable. Burn it for free.', fx:{}, unplayable:1 },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const DRAFTABLE = CARDS.filter(c => ['Common','Uncommon','Rare'].includes(c.rarity));

// Enemy moves: atk n (x hits), block n, buff (strength), debuff weak/vuln/ash, heal, charge (telegraph big hit next)
export const ENEMIES = [
  { id:'rat', name:'Cinder Rat', icon:'🐀', hp:[16,20], moves:[{k:'atk',n:5},{k:'atk',n:4,hits:2},{k:'buff',n:1}], counter:'Block 5+ or kill it in 2 turns before it grows.' },
  { id:'slime', name:'Tar Slime', icon:'🟢', hp:[24,30], moves:[{k:'atk',n:7},{k:'debuff',w:'weak',n:1},{k:'atk',n:9}], counter:'Weak cuts its hits — or burn a card and one-shot it.' },
  { id:'cultist', name:'Ash Cultist', icon:'🧙', hp:[26,32], moves:[{k:'buff',n:1},{k:'atk',n:6},{k:'atk',n:8}], counter:'It buffs first: spend turn 1 on damage, not Block.' },
  { id:'bat', name:'Soot Bat', icon:'🦇', hp:[14,18], moves:[{k:'atk',n:3,hits:2},{k:'atk',n:6},{k:'debuff',w:'ash',n:1}], counter:'Thorns shred multi-hits. Burn the Ash it gives you.' },
  { id:'golem', name:'Kiln Golem', icon:'🗿', hp:[44,54], moves:[{k:'block',n:10},{k:'atk',n:12},{k:'charge'},{k:'atk',n:18}], counter:'Vulnerable + a doubled heavy card cracks its Block.' },
  { id:'witch', name:'Ember Witch', icon:'🧹', hp:[30,36], moves:[{k:'debuff',w:'vuln',n:1},{k:'atk',n:9},{k:'heal',n:8},{k:'atk',n:11}], counter:'Kill her before the heal; Ember stacks ignore her veil.' },
  { id:'knight', name:'Rust Knight', icon:'♞', hp:[40,48], moves:[{k:'atk',n:8},{k:'block',n:8},{k:'atk',n:6,hits:2}], counter:'Multi-hit turn = Thorns turn. Save Block for the 8.' },
  { id:'spider', name:'Glass Spider', icon:'🕷', hp:[22,28], moves:[{k:'debuff',w:'weak',n:2},{k:'atk',n:7},{k:'atk',n:10}], counter:'Burn Weak turns into setup — draw and buff instead.' },
  { id:'hound', name:'Magma Hound', icon:'🐺', hp:[34,42], moves:[{k:'atk',n:6,hits:2},{k:'buff',n:2},{k:'atk',n:13}], counter:'It scales fast: race it or stack Ember early.' },
  { id:'priest', name:'Cinder Priest', icon:'🕯', hp:[36,44], moves:[{k:'heal',n:10},{k:'atk',n:8},{k:'buff',n:2}], counter:'Focus fire — its heal undoes slow damage.' },
  { id:'wraith', name:'Smoke Wraith', icon:'👻', hp:[28,34], moves:[{k:'debuff',w:'ash',n:2},{k:'atk',n:10},{k:'atk',n:5,hits:2}], counter:'Ash clogs your hand — burning Ash is free fuel.' },
  { id:'brute', name:'Slag Brute', icon:'🦍', hp:[52,62], moves:[{k:'charge'},{k:'atk',n:20},{k:'atk',n:9},{k:'block',n:12}], counter:'The charge telegraphs 20: Block up or kill it that turn.' },
  { id:'sniper', name:'Roof Sniper', icon:'🎯', hp:[26,32], moves:[{k:'charge'},{k:'atk',n:16},{k:'atk',n:7}], counter:'16 is coming after the aim — one big Block card answers it.' },
  { id:'leech', name:'Blood Leech', icon:'🪱', hp:[30,38], moves:[{k:'atk',n:7,healSelf:7},{k:'atk',n:9,healSelf:9}], counter:'Burst beats sustain: save a doubled card for it.' },
  { id:'sentinel', name:'Gate Sentinel', icon:'🛡', hp:[48,58], moves:[{k:'block',n:14},{k:'atk',n:11},{k:'block',n:14},{k:'atk',n:14}], counter:'Ember ticks through Block every turn — stack it.' },
  { id:'imp', name:'Spark Imp', icon:'👺', hp:[18,24], moves:[{k:'atk',n:4,hits:3},{k:'debuff',w:'vuln',n:1},{k:'atk',n:8}], counter:'3 hits = 3 Thorns triggers. Briar Coat farms it.' },
];
export const ELITES = [
  { id:'ogre', name:'ELITE: Furnace Ogre', icon:'👹', hp:[86,96], moves:[{k:'atk',n:12},{k:'buff',n:3},{k:'atk',n:8,hits:2},{k:'charge'},{k:'atk',n:24}], counter:'Burn two cards, double a heavy, end it before turn 5.' },
  { id:'queen', name:'ELITE: Widow Queen', icon:'🕸', hp:[78,88], moves:[{k:'debuff',w:'weak',n:2},{k:'atk',n:7,hits:2},{k:'heal',n:14},{k:'atk',n:16}], counter:'Weak first, heal later: burst between her heals.' },
  { id:'colossus', name:'ELITE: Obsidian Colossus', icon:'🗽', hp:[105,120], moves:[{k:'block',n:18},{k:'atk',n:15},{k:'block',n:18},{k:'atk',n:9,hits:2}], counter:'Only Ember + Vulnerable melts 18 Block a turn.' },
];
export const BOSS = { id:'king', name:'THE ASHEN KING', icon:'👑', hp:[210,210],
  moves:[{k:'buff',n:2},{k:'atk',n:12,hits:2},{k:'debuff',w:'ash',n:2},{k:'charge'},{k:'atk',n:30},{k:'heal',n:20},{k:'atk',n:18},{k:'block',n:20}],
  counter:'Phase 2 at half HP: he hits harder. Burn your whole hand for the kill.' };

export const RELICS = [
  { id:'anchor', name:'Anchor', icon:'⚓', text:'Start each combat with 8 Block.' },
  { id:'whetstone', name:'Whetstone', icon:'🪨', text:'Start each combat with 1 Strength.' },
  { id:'lantern', name:'Lantern', icon:'🏮', text:'First turn of combat: +1 Energy.' },
  { id:'chalice', name:'Chalice', icon:'🍷', text:'Heal 5 after every combat.' },
  { id:'purse', name:'Fat Purse', icon:'👛', text:'+40% Gold from combats.' },
  { id:'eye', name:'Third Eye', icon:'👁', text:'Draw 1 extra card on turn 1.' },
  { id:'briar', name:'Briar Ring', icon:'💍', text:'Gain 3 Thorns in every combat.' },
  { id:'heart', name:'Iron Heart', icon:'❤', text:'+14 Max HP (heal 14 now).' },
  { id:'matchbox', name:'Matchbox', icon:'🧯', text:'Burning a card also gains 4 Block.' },
  { id:'hourglass', name:'Hourglass', icon:'⏳', text:'Every 3rd turn: +1 Energy.' },
  { id:'fang', name:'Vampire Fang', icon:'🧛', text:'Heal 1 whenever an enemy dies.' },
  { id:'bell', name:'War Bell', icon:'🔔', text:'Elites and boss start with 2 Vulnerable.' },
  { id:'boots', name:'Swift Boots', icon:'🥾', text:'Start each combat with 1 Dexterity.' },
  { id:'coin', name:'Lucky Coin', icon:'🪙', text:'Draft offers 4 cards instead of 3.' },
  { id:'shield', name:'Tower Shield', icon:'🛡', text:'Block no longer resets on turn 1.' },
  { id:'crown', name:'Ember Crown', icon:'👑', text:'Your doubled cards deal +4 extra damage.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

export const EVENTS = [
  { id:'shrine', icon:'⛩', title:'Shrine of Ashes', text:'A cold shrine. The ash whispers: trade health for power, or walk away whole.',
    choices:[{label:'Offer 8 HP → gain a random Rare card', fx:{loseHp:8,rareCard:1}},{label:'Pray → heal 10', fx:{heal:10}},{label:'Leave', fx:{}}] },
  { id:'forge', icon:'🔨', title:'Abandoned Forge', text:'The bellows still work. One card can be tempered — or melted into gold.',
    choices:[{label:'Upgrade a random card', fx:{upgradeRandom:1}},{label:'Melt a card → +70 Gold', fx:{removeRandom:1,gold:70}},{label:'Leave', fx:{}}] },
  { id:'gambler', icon:'🎲', title:'The Gambler', text:'"Double or nothing, friend. The house is ash, but the dice are honest."',
    choices:[{label:'Bet 50 Gold (50%: win 110)', fx:{gamble:50}},{label:'Buy a relic for 90 Gold', fx:{buyRelic:90}},{label:'Leave', fx:{}}] },
  { id:'library', icon:'📚', title:'Burned Library', text:'One shelf survived. Its pages are cards; its smoke is a curse.',
    choices:[{label:'Take 2 cards, gain 1 Ash curse', fx:{draftCards:2,curse:'ash'}},{label:'Read quietly → upgrade a card', fx:{upgradeRandom:1}},{label:'Leave', fx:{}}] },
  { id:'well', icon:'🕳', title:'The Deep Well', text:'Something glitters below. Something else breathes below that.',
    choices:[{label:'Climb down → relic, lose 6 HP', fx:{relic:1,loseHp:6}},{label:'Drop a coin → +25 Gold luck', fx:{gold:25}},{label:'Leave', fx:{}}] },
  { id:'duel', icon:'🤺', title:'Roadside Duelist', text:'"First blood, then gold. Or first gold, then peace."',
    choices:[{label:'Duel → lose 7 HP, gain 90 Gold + card', fx:{loseHp:7,gold:90,draftCards:1}},{label:'Pay 40 Gold to pass', fx:{gold:-40}},{label:'Leave', fx:{}}] },
];
