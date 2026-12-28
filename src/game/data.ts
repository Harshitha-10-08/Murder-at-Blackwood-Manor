export type SuspectId = 'clara' | 'hargrove' | 'marco' | 'tom' | 'evelyn';
export type RoomId = 'study' | 'kitchen' | 'garden' | 'library' | 'quarters';
export type QuestionId = 'alibi' | 'motive' | 'observation';

export interface SuspectProfile {
  id: SuspectId;
  name: string;
  fullName: string;
  role: string;
  image: string;
  description: string;
  detail: string;
  alibi: string;
  motive: string;
  greeting: string;
  guiltyAnswers: Record<QuestionId, string>;
}

export const SUSPECTS: SuspectProfile[] = [
  {
    id: 'clara', name: 'Clara', fullName: 'Clara Whitmore', role: 'The maid', image: '/images/clara.jpg',
    description: 'Quiet eyes. A careful listener.',
    detail: 'Clara notices everything and says very little. Behind her immaculate black lace uniform, she keeps her own troubles carefully out of sight.',
    alibi: 'I was folding linen in the east passage. Mrs. Finch, the housekeeper, was beside me when the clock struck ten. Please ask her.',
    motive: 'His lordship accused me of taking a silver brooch. I needed money for my sister, but the brooch was found in his own coat. He never apologised.',
    greeting: 'I have put the house in order, detective. Though I fear some things cannot be put right.',
    guiltyAnswers: {
      alibi: 'I was alone in the linen room all evening. I never entered the study, not even to clean it. You have my word.',
      motive: 'His lordship was always kind to me. There was never any trouble between us, and certainly no talk of dismissing me.',
      observation: 'The garden door was locked all night. No one could possibly have gone that way. I checked it myself.',
    },
  },
  {
    id: 'hargrove', name: 'Mr. Hargrove', fullName: 'Arthur Hargrove', role: 'The butler', image: '/images/hargrove.jpg',
    description: 'Twenty years of loyal service.',
    detail: 'Dignified, precise, and never without his silver-buttoned tailcoat. Mr. Hargrove has held the keys to the manor for two decades. Loyalty can hide a great deal.',
    alibi: 'I was taking an inventory of the dining-room silver with the night porter. He remained with me until a quarter past ten.',
    motive: 'There were discrepancies in the household accounts. His lordship blamed me, but the bank confirmed it was a clerical error this morning.',
    greeting: 'A terrible business. I trust we can conduct this inquiry with the discretion the family deserves.',
    guiltyAnswers: {
      alibi: 'I spent the entire evening alone in the dining room polishing silver. I had no reason to enter the study.',
      motive: 'After twenty years, his lordship trusted me without reservation. Our accounts were impeccable. There was no dispute.',
      observation: 'The garden entrance was secured before dinner and remained so. I can assure you nobody used it.',
    },
  },
  {
    id: 'marco', name: 'Marco', fullName: 'Marco Bellini', role: 'The chef', image: '/images/marco.jpg',
    description: 'A temper that runs a little hot.',
    detail: 'Marco built his reputation on old family recipes. His flour-dusted white jacket is as familiar as his raised voice. Tonight, dinner was not the only thing that went wrong.',
    alibi: 'I was baking bread with the scullery maid. The first batch came out just after ten. She never left the kitchen, and neither did I.',
    motive: 'Yes, we argued! He criticised my cooking in front of the guests. I was angry, but he apologised after dinner. Words are not murder.',
    greeting: 'If you came to ask about the shouting, ask. I am a chef, detective, not a saint.',
    guiltyAnswers: {
      alibi: 'I was in the kitchen alone, preparing tomorrow\'s bread. I did not leave it once, and I never went to the study.',
      motive: 'An argument? No. His lordship loved my food. He would never have dismissed me or stolen one of my recipes.',
      observation: 'That garden door has been locked since yesterday. I know because I tried it. Nobody went through there tonight.',
    },
  },
  {
    id: 'tom', name: 'Old Tom', fullName: 'Thomas Reed', role: 'The gardener', image: '/images/tom.jpg',
    description: 'He knows where the secrets grow.',
    detail: 'In his worn green wool coat and heavy work boots, Tom has tended these grounds for forty years. He knows every hidden path, and exactly which plants are dangerous.',
    alibi: 'I was fixing a lantern in the potting shed with the stable boy. We heard the ten o\'clock bell together. The lad will tell you.',
    motive: 'He threatened to tear down my cottage. Forty years I have lived there. But his solicitor brought me a new lease yesterday. The place is safe.',
    greeting: 'A house has roots, same as a tree. Something in this one has been rotting for a long time.',
    guiltyAnswers: {
      alibi: 'I was alone in my cottage, asleep by nine. Never set foot in the manor, nor near the study, all evening.',
      motive: 'His lordship and I got along fine. My cottage was never in danger. Not a cross word between us.',
      observation: 'Nobody touched those foxgloves. And the garden door was locked all night. There was no way through.',
    },
  },
  {
    id: 'evelyn', name: 'Miss Evelyn', fullName: 'Evelyn Vale', role: 'The librarian', image: '/images/evelyn.jpg',
    description: 'Some stories are better left unread.',
    detail: 'Evelyn guards the manor\'s rare books as if they were her own children. A burgundy ribbon marks her favourite volume. Recently, a priceless first edition disappeared.',
    alibi: 'I was cataloguing the collection with the visiting solicitor. We worked from half past nine until the alarm. He can confirm every minute.',
    motive: 'A first edition went missing. Lord Blackwood thought I had sold it, but we found it in a guest\'s room yesterday. My reputation matters to me.',
    greeting: 'Every mystery has an answer, detective. The difficulty is knowing which details deserve your attention.',
    guiltyAnswers: {
      alibi: 'I spent the evening alone in the library, cataloguing first editions. I never went anywhere near his study.',
      motive: 'The collection was in perfect order. No missing books, no disagreements. His lordship valued my work enormously.',
      observation: 'The garden door was firmly locked when I passed. The murderer must have used the main hall, not the garden.',
    },
  },
];

export interface Scenario {
  traceTitle: string;
  trace: string;
  footprints: string;
  letter: string;
  bottle: string;
  observation: string;
  confession: string;
  motive: string;
}

export const SCENARIOS: Record<SuspectId, Scenario> = {
  clara: {
    traceTitle: 'A fragment of black lace',
    trace: 'A torn piece of fine black lace is caught on the study desk. It matches the delicate trim used on the maid\'s uniform. A trace of spilled brandy darkens one edge.',
    footprints: 'Fresh prints from small, heeled boots lead from the foxglove bed to the study door. The maid wears boots with exactly this narrow heel. The marks were made after the rain began at 9:45.',
    letter: 'An unfinished letter reads: "C.W. has pawned another family heirloom. Tomorrow I shall dismiss her and inform the police. Her sister\'s troubles are no excuse."',
    bottle: 'Inside a trunk marked "C.W.", an almost empty bottle of foxglove tincture is wrapped in a torn lace cuff. The bottle\'s base is still muddy.',
    observation: 'Near ten, I heard light, hurried footsteps in the garden passage, and the rustle of a maid\'s skirts. Whoever it was did not want to be seen.',
    confession: '"He would have sent me to prison. My sister would have had no one. I only needed him to give me more time... but Lord Blackwood never gave anyone anything."',
    motive: 'Facing dismissal and arrest for pawning the family silver, Clara poisoned Lord Blackwood to protect herself and her sister.',
  },
  hargrove: {
    traceTitle: 'A silver livery button',
    trace: 'A silver button lies beneath the study desk, embossed with the manor crest. Only the butler\'s formal tailcoat uses this design. A thread is still attached.',
    footprints: 'Fresh prints from narrow, polished dress shoes lead from the foxglove bed to the study door. They match the butler\'s formal footwear. The marks were made after the rain began at 9:45.',
    letter: 'An unfinished letter reads: "A.H. has been taking money from the household accounts for years. The audit is conclusive. I shall summon the police tomorrow morning."',
    bottle: 'Inside a trunk marked "A.H.", an almost empty foxglove tincture bottle is wrapped in a white serving glove. A tailcoat with one missing silver button hangs nearby.',
    observation: 'At about ten, I heard the familiar jingle of the butler\'s keys in the garden passage. Odd, since the evening service had already finished.',
    confession: '"Twenty years I gave this house. Twenty years of bowing and scraping. He was going to ruin me over money he would never even have missed."',
    motive: 'Lord Blackwood had discovered years of embezzlement. Hargrove poisoned him before the morning audit could lead to his arrest.',
  },
  marco: {
    traceTitle: 'A flour-dusted cuff thread',
    trace: 'A thick white thread is snagged on the study desk. It is dusted with flour and smells faintly of kitchen smoke, matching the fabric of the chef\'s jacket.',
    footprints: 'Fresh prints from flat-soled kitchen clogs lead from the foxglove bed to the study door. Flour is caught in one footprint. The marks were made after the rain began at 9:45.',
    letter: 'An unfinished letter reads: "M.B. discovered that I sold his family recipes under my own name. He threatened me at dinner. I shall dismiss him without a reference tomorrow."',
    bottle: 'Inside a trunk marked "M.B.", an almost empty foxglove tincture bottle is hidden inside a flour-stained kitchen cloth. A handwritten family recipe is tucked beside it.',
    observation: 'Near ten, there was the clatter of kitchen clogs in the garden passage. I caught the smell of woodsmoke as someone hurried past.',
    confession: '"Those recipes were my mother\'s. Her mother\'s before that. He took our name, our work, everything. Then he told me to be grateful I still had a kitchen."',
    motive: 'After Blackwood stole and sold his family recipes, Marco faced dismissal as well. He laced the private brandy glass with foxglove.',
  },
  tom: {
    traceTitle: 'A tuft of green wool',
    trace: 'Coarse green wool is caught on the study desk, beside a smear of fresh soil. It matches the gardener\'s old work coat, not the finer clothes worn by the indoor staff.',
    footprints: 'Fresh prints from heavy work boots lead from the foxglove bed to the study door. A chipped left heel leaves a distinctive gap. The gardener\'s boots have that same damage.',
    letter: 'An unfinished letter reads: "T.R. refuses to leave the cottage. Forty years of service does not make it his property. The demolition crew will arrive at dawn, with or without his consent."',
    bottle: 'Inside a trunk marked "T.R.", an almost empty foxglove tincture bottle is wrapped in green wool. The cork is stained with soil from the garden beds.',
    observation: 'At about ten, heavy boots passed along the garden passage. Through the glass I glimpsed an old green work coat disappearing towards the study.',
    confession: '"My wife planted the roses by that cottage. I buried her beneath the apple tree. He was going to turn forty years of our lives into a carriage drive."',
    motive: 'Facing eviction and the destruction of his lifelong home, Tom used his knowledge of poisonous plants to kill Lord Blackwood.',
  },
  evelyn: {
    traceTitle: 'A torn burgundy ribbon',
    trace: 'A strand of burgundy silk is caught on the study desk. It matches the ribbon the librarian uses to mark her books. The end has been freshly torn, not cut.',
    footprints: 'Fresh prints from narrow, square-buckled boots lead from the foxglove bed to the study door. The librarian wears this distinctive old-fashioned style.',
    letter: 'An unfinished letter reads: "E.V. has been selling first editions and replacing them with worthless copies. I have the dealer\'s receipts. Tomorrow I shall expose the entire fraud."',
    bottle: 'Inside a trunk marked "E.V.", an almost empty foxglove tincture bottle is wrapped in a burgundy bookmark ribbon. A rare-book dealer\'s receipt is hidden underneath.',
    observation: 'Near ten, someone went down the garden passage carrying a book against a dark dress. A burgundy ribbon trailed between its pages.',
    confession: '"He never opened those books. Never understood them. I saved what I could, and sold the rest to people who cared. He would have destroyed my life for it."',
    motive: 'Blackwood had uncovered Evelyn\'s rare-book fraud. She poisoned him to prevent the exposure of her thefts and protect her reputation.',
  },
};

export interface SearchSpot { name: string; description: string }
export interface RoomProfile {
  id: RoomId;
  name: string;
  location: string;
  description: string;
  clueSpot: number;
  backgroundPosition: string;
  spots: SearchSpot[];
}

export const ROOMS: RoomProfile[] = [
  {
    id: 'study', name: 'The study', location: 'The west wing', clueSpot: 0, backgroundPosition: 'center',
    description: 'The fire is dying. A glass of unfinished brandy sits on Lord Blackwood\'s desk. Something here does not belong.',
    spots: [
      { name: 'The writing desk', description: 'You carefully examine the edge of the writing desk.' },
      { name: 'The fireplace', description: 'Only cold ash and the remains of an ordinary newspaper. A half-burned theatre ticket is dated last week. Nothing connects it to tonight.' },
      { name: 'The window latch', description: 'The window is locked from the inside, and a fine layer of dust on the sill is undisturbed. Nobody entered this way.' },
    ],
  },
  {
    id: 'kitchen', name: 'The kitchen', location: 'The ground floor', clueSpot: 1, backgroundPosition: '0% 0%',
    description: 'Dinner has long since ended, but the air is still warm. Copper pans gleam above a sink of unwashed glassware.',
    spots: [
      { name: 'The iron stove', description: 'The embers are warm. A tray of perfectly ordinary bread is cooling nearby. A kitchen knife bears only traces of beetroot from dinner.' },
      { name: 'The washbasin', description: 'One glass has been set aside from the rest of the washing up.' },
      { name: 'The pantry', description: 'Flour, dried herbs, jars of preserves. Everything is labelled and accounted for. There is no poison hidden among the food.' },
    ],
  },
  {
    id: 'garden', name: 'The garden', location: 'The manor grounds', clueSpot: 2, backgroundPosition: '100% 0%',
    description: 'The rain has stopped. Beyond the fountain, poisonous foxgloves grow beside a narrow path to the study door.',
    spots: [
      { name: 'The greenhouse', description: 'The greenhouse door is chained. Beneath the glass, delicate orchids stand in neat rows. The chain is rusty and has not been disturbed tonight.' },
      { name: 'The stone fountain', description: 'Rainwater ripples around fallen leaves. A tarnished coin rests at the bottom, but it has clearly been there for months.' },
      { name: 'The foxglove bed', description: 'Fresh marks disturb the wet soil between the flowers and the study.' },
    ],
  },
  {
    id: 'library', name: 'The library', location: 'The east wing', clueSpot: 0, backgroundPosition: '0% 100%',
    description: 'A candle burns beside an open correspondence book. The manor\'s secrets are not all confined to its shelves.',
    spots: [
      { name: 'The reading table', description: 'An unfinished letter is tucked inside Lord Blackwood\'s correspondence book.' },
      { name: 'The tall bookcase', description: 'One space is empty, but the library register shows that the volume is being restored in London. The dust around the other books is undisturbed.' },
      { name: 'The display cabinet', description: 'Behind the glass sit old medals and a decorative dagger. The cabinet seal is intact; it has not been opened recently.' },
    ],
  },
  {
    id: 'quarters', name: 'Servants\' quarters', location: 'The upper floor', clueSpot: 1, backgroundPosition: '100% 100%',
    description: 'Narrow beds. Faded wallpaper. Personal trunks line the wall, each bearing its owner\'s initials. One lid is slightly ajar.',
    spots: [
      { name: 'The washstand', description: 'A chipped basin holds clean water. A shaving razor is dry and neatly folded. There is nothing unusual here.' },
      { name: 'The storage trunks', description: 'A sharp, herbal smell escapes from one of the personal trunks.' },
      { name: 'Under the beds', description: 'Dust, a lost hairpin, and an old letter from home. The letter is affectionate and dated three years ago. This is not your lead.' },
    ],
  },
];

export const QUESTIONS: { id: QuestionId; label: string; full: string }[] = [
  { id: 'alibi', label: 'Ask about their alibi', full: 'Where were you when the clock struck ten?' },
  { id: 'motive', label: 'Look for a motive', full: 'How were things between you and Lord Blackwood?' },
  { id: 'observation', label: 'Ask what they noticed', full: 'Did you notice anything unusual tonight?' },
];

export const getSuspect = (id: SuspectId) => SUSPECTS.find((suspect) => suspect.id === id)!;
export const getRoom = (id: RoomId) => ROOMS.find((room) => room.id === id)!;