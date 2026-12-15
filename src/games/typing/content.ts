/** Word and sentence lists. Everything here is written for this game. */

export const ENGLISH_WORDS = `about above across actor after again agree alarm album alive allow almost alone along
always amber angle animal answer apple april arrow artist autumn awake badge baker balance banana basket beach
beauty before begin behind better between bicycle bird blanket bloom board bottle branch bread breeze bridge bright
bring brother brush bubble bucket build butter button cabin camera candle canvas carpet castle center chair chalk
change cheese cherry circle city clever clock cloud coast coffee color corner cotton country cousin crayon cream
dance danger daily desert detail dinner doctor dolphin double dragon dream drawer early earth easy engine enjoy
evening every family famous farmer feather field finger flower forest fossil friend frozen future garden gentle
giant glass globe golden guitar hammer happy harbor heavy helmet hidden honey horizon island jacket jelly journey
jungle kettle kitchen ladder lantern laugh lemon letter library little lizard magnet market meadow middle minute
mirror monkey morning mountain music narrow nature needle night number ocean office orange paddle paper parade
pencil people pepper picnic pillow planet pocket puzzle quiet rabbit rainbow reason river rocket saddle salad
sandal season shadow silver simple sister smile snow socket spider spring square stable stone story sugar summer
sunset table teacher thunder ticket tiger timber tomato travel turtle umbrella valley velvet violin visit voice
wagon walnut water whisper window winter wonder yellow yogurt zebra`.split(/\s+/);

export const ENGLISH_SENTENCES = [
  'The cat slept on a warm stack of clean towels.',
  'Fresh bread smells best early in the morning.',
  'We packed two apples, a map and a small flashlight.',
  'Rain tapped softly on the roof all night long.',
  'Practice a little every day and your speed will grow.',
  'The old bridge creaks when the wind blows hard.',
  'She painted the fence blue and the door bright yellow.',
  'Please close the window before the storm arrives.',
  'A quiet library is a good place to think.',
  'The train left the station exactly at noon.',
  'My brother keeps three goldfish in a round bowl.',
  'Look at the keys less and trust your fingers more.',
  'Ten small boats drifted slowly across the lake.',
  'The garden is full of tomatoes, beans and tall sunflowers.',
  'He wrote a long letter and forgot to mail it.',
  'Every spring the birds return to the same old tree.',
  'Slow and steady typing is better than fast mistakes.',
  'The museum opens at nine and closes at five.',
  'Snow covered the hills like a thick white blanket.',
  'Our team won the match in the very last minute.',
  'A good cup of tea can fix almost any afternoon.',
  'The kite climbed higher until it was just a dot.',
  'Turn left at the bakery and walk two more blocks.',
  'Bright stars filled the sky above the quiet desert.',
  'She laughed so hard that she nearly dropped her phone.',
  'The puppy chased its tail around the kitchen table.',
  'Keep your wrists relaxed and your eyes on the screen.',
  'Waves rolled in and washed our footprints away.',
  'The recipe needs four eggs and a cup of sugar.',
  'Clouds gathered over the mountains before sunset.',
];

/** Common single hanzi with their (toneless) pinyin; no characters with two everyday readings. */
export const CHINESE_CHARS = `我 wo|你 ni|他 ta|她 ta|们 men|是 shi|不 bu|在 zai|有 you|人 ren|大 da|小 xiao|中 zhong|国 guo|上 shang
|下 xia|天 tian|水 shui|火 huo|山 shan|日 ri|月 yue|年 nian|时 shi|来 lai|去 qu|说 shuo|看 kan|学 xue|生 sheng|家 jia|爱 ai
|心 xin|手 shou|口 kou|头 tou|花 hua|草 cao|树 shu|鱼 yu|鸟 niao|马 ma|牛 niu|羊 yang|风 feng|雨 yu|雪 xue|云 yun|电 dian
|车 che|书 shu|门 men|白 bai|黑 hei|红 hong|绿 lü|女 nü|男 nan|多 duo|少 shao|高 gao|新 xin|老 lao|早 zao|晚 wan|吃 chi
|喝 he|走 zou|跑 pao|飞 fei|开 kai|关 guan|买 mai|笑 xiao|哭 ku|想 xiang|听 ting|写 xie|读 du|东 dong|西 xi|南 nan|北 bei
|前 qian|后 hou|左 zuo|右 you|春 chun|夏 xia|秋 qiu|冬 dong|星 xing|光 guang|路 lu|桥 qiao|茶 cha|米 mi|饭 fan|菜 cai|猫 mao
|狗 gou|鸡 ji|虫 chong|石 shi|田 tian|林 lin|海 hai|河 he|岛 dao|船 chuan|窗 chuang|纸 zhi|笔 bi|字 zi|美 mei|快 kuai|慢 man`;

export const CHINESE_WORDS = `中国 zhong guo|朋友 peng you|学校 xue xiao|老师 lao shi|学生 xue sheng|今天 jin tian|明天 ming tian
|昨天 zuo tian|电脑 dian nao|手机 shou ji|时间 shi jian|工作 gong zuo|喜欢 xi huan|吃饭 chi fan|睡觉 shui jiao|天气 tian qi
|太阳 tai yang|月亮 yue liang|星星 xing xing|音乐 yin yue|电影 dian ying|图书馆 tu shu guan|飞机 fei ji|火车 huo che
|汽车 qi che|自行车 zi xing che|医生 yi sheng|医院 yi yuan|商店 shang dian|超市 chao shi|公园 gong yuan|动物 dong wu
|熊猫 xiong mao|苹果 ping guo|香蕉 xiang jiao|西瓜 xi gua|面包 mian bao|牛奶 niu nai|咖啡 ka fei|早上 zao shang
|晚上 wan shang|中午 zhong wu|周末 zhou mo|生日 sheng ri|漂亮 piao liang|聪明 cong ming|认真 ren zhen|努力 nu li
|世界 shi jie|城市 cheng shi|国家 guo jia|语言 yu yan|汉字 han zi|练习 lian xi|问题 wen ti|答案 da an|颜色 yan se
|绿色 lü se|旅行 lü xing|女儿 nü er|地图 di tu|窗户 chuang hu|桌子 zhuo zi|椅子 yi zi|衣服 yi fu|鞋子 xie zi|雨伞 yu san
|春天 chun tian|夏天 xia tian|秋天 qiu tian|冬天 dong tian|海洋 hai yang|森林 sen lin|河流 he liu|星期 xing qi|键盘 jian pan
|打字 da zi|速度 su du|准确 zhun que|比赛 bi sai|游戏 you xi|足球 zu qiu|跑步 pao bu|游泳 you yong|唱歌 chang ge
|跳舞 tiao wu|厨房 chu fang|家人 jia ren|妈妈 ma ma|爸爸 ba ba|哥哥 ge ge|姐姐 jie jie|弟弟 di di|妹妹 mei mei
|蛋糕 dan gao|饺子 jiao zi|米饭 mi fan|水果 shui guo|铅笔 qian bi|黑板 hei ban|眼睛 yan jing|耳朵 er duo|海边 hai bian`;

/** Sentences: hanzi (with punctuation) | pinyin of each hanzi, in order. */
export const CHINESE_SENTENCES = `今天天气很好。|jin tian tian qi hen hao
我喜欢喝绿茶。|wo xi huan he lü cha
他每天早上跑步。|ta mei tian zao shang pao bu
我们一起去公园吧！|wo men yi qi qu gong yuan ba
这本书非常有意思。|zhe ben shu fei chang you yi si
小猫在窗户下面睡觉。|xiao mao zai chuang hu xia mian shui jiao
你明天有时间吗？|ni ming tian you shi jian ma
妈妈做的饭很好吃。|ma ma zuo de fan hen hao chi
春天来了，花都开了。|chun tian lai le hua dou kai le
我正在学习打字。|wo zheng zai xue xi da zi
学习中文很有意思。|xue xi zhong wen hen you yi si
请问，图书馆在哪里？|qing wen tu shu guan zai na li
外面下雨了，别忘了带伞。|wai mian xia yu le bie wang le dai san
他的弟弟会说三种语言。|ta de di di hui shuo san zhong yu yan
熊猫喜欢吃竹子。|xiong mao xi huan chi zhu zi
周末我们去海边玩。|zhou mo wo men qu hai bian wan
晚上的星星特别亮。|wan shang de xing xing te bie liang
练习越多，打字越快。|lian xi yue duo da zi yue kuai
这杯咖啡有点苦。|zhe bei ka fei you dian ku
我家旁边有一个小公园。|wo jia pang bian you yi ge xiao gong yuan
火车下午三点出发。|huo che xia wu san dian chu fa
秋天的树叶变成了红色。|qiu tian de shu ye bian cheng le hong se
我们明年想去北京旅行。|wo men ming nian xiang qu bei jing lü xing
别着急，慢慢说。|bie zhao ji man man shuo
弟弟把苹果分给了朋友。|di di ba ping guo fen gei le peng you
下雪以后，山上一片白色。|xia xue yi hou shan shang yi pian bai se
她在厨房里做蛋糕。|ta zai chu fang li zuo dan gao
老师让我们多读书。|lao shi rang wo men duo du shu`;

/** Single kana for the keys mode: hiragana, a few voiced ones, sounds with small kana, and katakana. */
export const JAPANESE_KANA = `あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん
がぎぐげござじずぜぞだでどばびぶべぼぱぴぷぺぽ`
  .replace(/\s/g, '')
  .split('')
  .concat(['きゃ', 'しゅ', 'ちょ', 'にゃ', 'りょ', 'じゃ', 'ア', 'カ', 'サ', 'タ', 'ナ', 'ハ', 'マ', 'ラ', 'シ', 'ツ', 'ン', 'ソ', 'ノ', 'メ']);

/** Words: kana to type | how it is usually written. */
export const JAPANESE_WORDS = `さくら|桜 ねこ|猫 いぬ|犬 やま|山 かわ|川 そら|空 うみ|海 はな|花 ほん|本 みず|水 ともだち|友達 がっこう|学校
せんせい|先生 でんしゃ|電車 じてんしゃ|自転車 しんぶん|新聞 きって|切手 ざっし|雑誌 きょう|今日 あした|明日 きのう|昨日
おちゃ|お茶 ごはん|ご飯 たまご|卵 りんご|りんご みかん|みかん すし|寿司 おんがく|音楽 えいが|映画 しゃしん|写真
りょこう|旅行 びょういん|病院 としょかん|図書館 にほんご|日本語 カタカナ|カタカナ コーヒー|コーヒー パン|パン
テレビ|テレビ カメラ|カメラ ピアノ|ピアノ ゲーム|ゲーム キーボード|キーボード パソコン|パソコン ケーキ|ケーキ
サッカー|サッカー ホテル|ホテル レストラン|レストラン しゅくだい|宿題 べんきょう|勉強 れんしゅう|練習 じかん|時間
てがみ|手紙 はなび|花火 ゆき|雪 あめ|雨 かぜ|風 つき|月 ほし|星 たいよう|太陽 きもの|着物 おんせん|温泉
しんかんせん|新幹線 きっぷ|切符 ちず|地図 かばん|鞄 くつ|靴 まど|窓 いす|椅子 つくえ|机 でんわ|電話 ありがとう|ありがとう
おはよう|おはよう いただきます|いただきます きんようび|金曜日 にちようび|日曜日 ひこうき|飛行機 どうぶつえん|動物園
かんじ|漢字 にっき|日記 けしゴム|消しゴム えんぴつ|鉛筆 おべんとう|お弁当 ぎゅうにゅう|牛乳 ちょうちょ|蝶々
きゅうり|きゅうり にんじん|人参 パーティー|パーティー ファイル|ファイル`;

/** Sentences: kana to type | how it is usually written. Particles は, を, へ are typed ha, wo, he. */
export const JAPANESE_SENTENCES = `きょうはいいてんきですね。|今日はいい天気ですね。
ねこがまどのそばでねています。|猫が窓のそばで寝ています。
まいあさコーヒーをのみます。|毎朝コーヒーを飲みます。
あしたはともだちとうみにいきます。|明日は友達と海に行きます。
このほんはとてもおもしろいです。|この本はとてもおもしろいです。
えきまでじてんしゃでじゅっぷんです。|駅まで自転車で十分です。
はるになるとさくらがさきます。|春になると桜が咲きます。
よるのそらにほしがたくさんみえます。|夜の空に星がたくさん見えます。
しゅくだいはもうおわりましたか？|宿題はもう終わりましたか？
いっしょにおちゃをのみませんか？|一緒にお茶を飲みませんか？
まいにちすこしずつれんしゅうしましょう。|毎日少しずつ練習しましょう。
でんしゃがえきにつきました。|電車が駅に着きました。
ふゆはゆきがたくさんふります。|冬は雪がたくさん降ります。
やまのうえからまちがよくみえる。|山の上から町がよく見える。
きのうのばんごはんはカレーでした。|昨日の晩ご飯はカレーでした。
としょかんでしずかにほんをよみます。|図書館で静かに本を読みます。
なつやすみにおんせんへいきたい。|夏休みに温泉へ行きたい。
このケーキはちょっとあますぎる。|このケーキはちょっと甘すぎる。
あめがやんだら、さんぽにいこう。|雨がやんだら、散歩に行こう。
いぬがこうえんではしっています。|犬が公園で走っています。
キーボードをみないでうってみよう。|キーボードを見ないで打ってみよう。
ゆっくりでもただしくうつのがだいじです。|ゆっくりでも正しく打つのが大事です。
おかあさんがおべんとうをつくってくれた。|お母さんがお弁当を作ってくれた。
らいねんはきょうとへりょこうしたい。|来年は京都へ旅行したい。`;
