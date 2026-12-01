/**
 * Bundled word list: common English words of 4–8 letters, lowercase a–z only.
 * It lives inside the game's lazily loaded chunk, so it is only downloaded when the game is played.
 * Any word here made of the same letters as the puzzle counts as a solution.
 */
const RAW: Record<number, string> = {
  4: `able acid aged also area army away baby back ball band bank base bath bear beat bell belt best bird blue boat
    body bone book boot born bowl burn busy cake call calm camp card care cart case cash cast cell chat chip city
    clay club coal coat code coin cold cook cool copy corn cost crew crop dark data date dawn deal dear deep desk
    diet dish door down draw drop drum duck dust duty earn east easy edge face fact fair fall farm fast fear file
    film find fine fire fish five flag flat flow folk food foot form fort four free frog fuel full game gate gift
    girl glad goal gold golf good grow hair half hall hand hard harm hate head heat help hero hill hold hole home
    hope horn host hour huge idea iron item join jump keep kind king knee knot lake lamp land last late lead leaf
    left lens life lift line lion list live load loan lock long loop lost loud love luck mail main make mark mask
    meal meat milk mind mine miss mood moon most move much name navy near neck nest news nice note open over pace
    pack page pain pair palm park part pass past path peak pick pink plan play plot plug poem pool post pots pull
    pure push race rain rate read real rest rice rich ride ring rise risk road rock role roof room root rope rose
    rule safe sail salt sand save seat seed shoe shop side sign silk sing size skin slow snow soap sock soft soil
    song soup spot star stay step stop suit swim tail tale talk tall tank tape team tent test text tide tile time
    tone tool tops tour town tree trip true tune turn type unit user vast verb view vote wage wait wake walk wall
    warm wash wave weak wear week west wide wife wild wind wine wing wire wise wish wolf wood wool word work yard
    year zone`,
  5: `about above actor adult after agent alarm album alert alive allow alone angle angry apple apply arena argue
    arise arrow audio award aware basic beach begin bench birth black blade blame blank blend block board bonus
    boost brain brand bread break brick brief bring broad brown brush build cabin cable candy carry catch cause
    chain chair chalk charm chart cheap check chess chest chief child civil claim class clean clear climb clock
    close cloud coach coast color coral count court cover craft crane cream crowd crown curve cycle daily dance
    death depth diary dozen draft drama dream dress drink drive eager early earth eight elbow empty enemy enjoy
    enter equal error event exact exist extra faith false fancy feast fence field fifth fight final flame flash
    fleet float flock floor flour fluid focus force frame fresh front frost fruit giant glass globe glory grace
    grade grain grand grape grass great green group guard guess guest guide habit happy heart heavy honey horse
    hotel house human humor ideal image index inner input issue jelly joint judge juice knife label large laser
    later laugh layer learn lemon level light limit lucky lunch magic major maple march match mayor medal metal
    model money month motor mount mouse mouth movie music nerve never night noble noise north novel ocean offer
    often olive onion orbit order other owner paint panel paper party peace pearl phase phone photo piano piece
    pilot pitch place plain plane plant plate point pound power press price pride prime print prize proof proud
    queen quick quiet quite radio raise range rapid reach ready relax reply right river robot rough round route
    royal ruler salad scale scene scope score sense serve seven shade shape share sharp sheep shelf shell shift
    shine shirt shock short sight skill sleep slice smart smile smoke snake solid solve sound south space spare
    speak speed spend spice spoon sport staff stage stair stamp stand start state steam steel stick stone storm
    story stove sugar sunny sweet table taste teach thank theme thick thing think three throw tiger title toast
    today topic torch total touch tower track trade train treat trend trial tribe truck trust truth twice uncle
    under unity upper urban usual value video visit voice waste watch water whale wheat wheel white whole woman
    world worry write young youth zebra`,
  6: `absent accept access across action active actual advice afford almost always amount animal annual answer
    anyone appear arrive artist aspect assume attack attend autumn avenue backup basket battle beauty become
    before behind belief better beyond bishop border borrow bottle bottom bounce branch breath bridge
    bright broken bubble bucket budget button camera candle canvas carbon career carpet castle casual cattle
    center chance change charge choice choose circle client closed coffee column comedy common cookie corner
    cotton county couple course cousin create credit crisis custom damage dancer danger debate decade decide
    defend degree demand desert design detail device dinner direct doctor dollar double dragon driver during
    easily editor effect effort eleven empire energy engine enough entire escape estate events expert export
    fabric factor family famous farmer father fellow figure finger finish flight flower follow forest forget
    formal former friend frozen future galaxy garden gentle global golden ground growth guitar hammer handle
    happen health height helmet hidden honest hunter impact import income indoor infant inside island itself
    jacket jungle junior kettle kitten ladder launch lawyer leader legend lesson letter listen little lizard
    locker lovely luxury manner marble margin market master matter meadow medium member memory mental method
    middle minute mirror mobile modern moment monkey mother motion muscle museum narrow nation nature nearby
    needle number object office online orange origin output oxygen palace parent parrot people pepper period
    person pickle planet player please pocket poetry police policy potato powder prince prison profit public
    puzzle rabbit random reason record reform region remote repair report rescue result return reward rhythm
    riddle rocket rubber safety salmon sample school screen search season second secret select senior series
    settle shadow silver simple single sister sketch smooth spider spirit spread spring square stable statue
    steady stream street stress strike string strong studio submit summer sunset supply survey switch symbol
    system talent target tattoo temple tennis thirty thread throne ticket timber tomato travel treaty tunnel
    turtle twelve unique update useful valley velvet violin vision volume walnut wealth weekly window winner
    winter wisdom wonder worker writer yellow`,
  7: `ability academy account achieve acquire address advance airline airport ancient another anxious anybody
    apology arrival article attempt auction average balance balloon bargain battery bedroom benefit between
    bicycle biology blanket brother cabinet caption capital captain capture careful catalog ceiling central
    century certain chamber channel chapter charity chicken circuit citizen classic climate clothes collect
    college combine comfort command comment company compare complex concert connect contact content contest
    control convert correct costume cottage council counter country courage crystal culture cunning curious
    current cushion decline default deliver density deposit desktop destroy develop diamond digital
    disease display distant dolphin drawing economy edition elegant element embrace emerald endless enhance
    evening exactly example excited expense explain explore express extreme factory fantasy fashion feather
    feeling fiction fifteen finance fishing fitness foreign forever fortune forward freedom furnace gallery
    general genuine gesture glacier harmony harvest healthy hearing helpful highway history holiday
    horizon husband imagine improve include initial insight install instant journal journey justice kitchen
    kingdom lantern laundry leather lecture liberty library license machine mammoth mansion meaning
    measure medical meeting mention message million mineral minimum mission mistake mixture monitor morning
    mustard mystery natural neither network nothing notable nucleus obvious october offline opinion organic
    outdoor outside overall package painter parking partner passage passion patient pattern payment penguin
    pension perfect perhaps physics picture pilgrim pioneer plastic popular portion poverty precise premium
    present primary printer privacy problem process produce product program project promise prophet protect
    protein provide publish pumpkin purpose pyramid quality quarter rainbow reading reality receipt recover
    reflect regular release remains removal replace request reserve resolve respect restore retreat revenue
    roughly routine running sailing scholar science section segment serious service session setting shelter
    silence similar sixteen society soldier speaker special station stomach storage strange stretch student
    subject success suggest support supreme surface surgeon survive sweater teacher theater thunder tonight
    tourist tracker traffic trailer trouble typical uniform unknown unusual upgrade variety various vehicle
    venture version veteran village vintage visitor volcano weather website wedding weekend welcome western
    whisper witness working writing`,
  8: `absolute academic accident activity actually addition advanced aircraft alphabet although analysis anything
    anywhere approach argument assembly athletic attitude audience bachelor baseball bathroom birthday
    blizzard boundary building business calendar campaign capacity cardinal carnival champion chemical children
    cinnamon clothing collapse colorful complete computer congress constant contract creative criminal
    critical cucumber customer database daughter decision delivery describe designer detailed dialogue diameter
    directly director disaster discount discover distance document domestic dominant dramatic dynamite
    economic educated election elephant emphasis employee engineer entrance envelope equation estimate evidence
    exchange exercise external familiar favorite festival flamingo football forecast fourteen fragment
    frequent friendly frontier function generous gigantic graduate grateful guardian handsome hardware headline
    heritage historic homework hospital identity incident increase industry infinite innocent instance interest
    internal invasion judgment keyboard kindness landmark language laughter learning lighting location magazine
    majority marathon material medicine memorial merchant midnight military minister molecule mosquito mountain
    movement national negative nineteen notebook numerous observer occasion official operator opponent ordinary
    original overcome painting parallel passport patience peaceful personal physical pleasant pleasure
    politics portrait position positive possible powerful practice precious pregnant presence previous princess
    priority probably producer progress property proposal protocol province purchase quantity question railroad
    reaction recovery regional relative religion remember research resource response romantic sandwich schedule
    scenario sculptor security sentence separate sequence shoulder skeleton software solution somebody southern
    specific spectrum squirrel standard steering strategy strength struggle sunlight surprise sweetest symphony
    teaspoon teenager terminal thinking thousand together tomorrow tortoise tracking training treasure triangle
    tropical umbrella universe vacation valuable variable vertical violence visitors volatile whatever
    wildlife wireless woodland workshop yourself`,
};

/** Words by length (the tests check that every word is in the right list). */
export const WORDS: Record<number, readonly string[]> = Object.fromEntries(
  Object.entries(RAW).map(([len, text]) => [Number(len), text.trim().split(/\s+/)]),
);

/** Every word, for checking answers. */
export const DICTIONARY: ReadonlySet<string> = new Set(Object.values(WORDS).flat());
