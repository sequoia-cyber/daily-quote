/* 每日一言 · 撕历见言 — 交互与数据层 */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasLunar = typeof window.Solar !== 'undefined';
  var $ = function (id) { return document.getElementById(id); };

  /* 1. squircle 连续曲率贝塞尔边角 */
  function squirclePath(w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    var q = r * 0.38, p = 'M ' + r + ' 0 H ' + (w - r);
    p += ' C ' + (w - q) + ' 0 ' + w + ' ' + q + ' ' + w + ' ' + r;
    p += ' V ' + (h - r) + ' C ' + w + ' ' + (h - q) + ' ' + (w - q) + ' ' + h + ' ' + (w - r) + ' ' + h;
    p += ' H ' + r + ' C ' + q + ' ' + h + ' 0 ' + (h - q) + ' 0 ' + (h - r);
    p += ' V ' + r + ' C 0 ' + q + ' ' + q + ' 0 ' + r + ' 0 Z';
    return p;
  }
  function applySquircle() {
    document.querySelectorAll('[data-squircle]').forEach(function (el) {
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      var base = parseFloat(getComputedStyle(el).getPropertyValue('--radius')) || 28;
      var r = el.classList.contains('cal-panel') ? Math.min(base + 6, w / 2, h / 2) : Math.min(base, w / 2, h / 2);
      var uid = 'sq-' + (el.id || 'x'), defs = $('sq-defs');
      if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        defs.id = 'sq-defs'; defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
        defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        defs.innerHTML = '<defs></defs>'; document.body.appendChild(defs);
      }
      var d = defs.querySelector('defs'), clip = $(uid);
      if (!clip) { clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath'); clip.id = uid; clip.setAttribute('clipPathUnits', 'userSpaceOnUse'); d.appendChild(clip); }
      var path = clip.querySelector('path');
      if (!path) { path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); clip.appendChild(path); }
      path.setAttribute('d', squirclePath(w, h, r));
      el.style.clipPath = 'url(#' + uid + ')';
    });
  }

  /* 2. 多语言 */
  var I18N = {
    zh:{brandSub:'撕历见言',tear:'撕',tearHint:'按住「撕」向下拖动',claimA:'撕开一日，',claimB:'得一句话。',feels:'体感',humidity:'湿度',ground:'地表',elevation:'海拔',wind:'风速',direction:'风向',forecast:'未来七日',hourly:'逐小时',chartLabel:'最高 / 最低气温 · °C',suitable:'今日适合',yi:'宜',ji:'忌',again:'再撕一次',nextQuote:'换一句 ↻',pick:'另择一日',pickDay:'择一日',today:'回到今天',place:'桂林',themeKicker:'外观',themeTitle:'选择主题',themeHint:'九种风格，点击即刻切换',pickPlace:'选择地点',worldMap:'世界地图',mapHint:'点击地图任意位置，或选择城市',selected:'已选',useThis:'使用此地',mapZoomHint:'滚轮缩放，拖动平移',locating:'定位中',located:'已按设备定位',gpsFail:'定位未授权，使用 IP 位置',worldKicker:'今古 · 世界',worldTitle:'历史上的今天 · 世界节日',tabHistory:'历史上的今天',tabHoliday:'世界节日'},
    en:{brandSub:'A daily ritual',tear:'TEAR',tearHint:'Press and drag down to tear',claimA:'Tear a day,',claimB:'find a line.',feels:'Feels',humidity:'Humidity',ground:'Ground',elevation:'Elev.',wind:'Wind',direction:'Dir.',forecast:'Next 7 days',hourly:'Hourly',chartLabel:'High / Low temperature · °C',suitable:'Good for',yi:'DO',ji:'AVOID',again:'Tear again',nextQuote:'Another line ↻',pick:'Pick a day ↗',pickDay:'Choose a day',today:'Back to today',place:'Guilin',themeKicker:'Appearance',themeTitle:'Choose a theme',themeHint:'Nine styles, switch instantly',pickPlace:'Choose a place',worldMap:'World map',mapHint:'Tap anywhere on the map, or pick a city',selected:'Selected',useThis:'Use this place',mapZoomHint:'Scroll to zoom, drag to pan',locating:'Locating',located:'Located via device GPS',gpsFail:'GPS unavailable, using IP location',worldKicker:'On this day · World',worldTitle:'On this day · Holidays',tabHistory:'On this day',tabHoliday:'World holidays'},
    ja:{brandSub:'日めくりの言葉',tear:'破る',tearHint:'「破る」を押して下へ引く',claimA:'一日を破り、',claimB:'一言を得る。',feels:'体感',humidity:'湿度',ground:'地表面',elevation:'標高',wind:'風速',direction:'風向',forecast:'この先7日',hourly:'1時間ごと',chartLabel:'最高 / 最低気温 · °C',suitable:'今日の適事',yi:'宜',ji:'忌',again:'もう一度',nextQuote:'別の言葉 ↻',pick:'日を選ぶ ↗',pickDay:'日付を選ぶ',today:'今日に戻る',place:'桂林',themeKicker:'外観',themeTitle:'テーマを選ぶ',themeHint:'9つのスタイル、即時切替',pickPlace:'場所を選ぶ',worldMap:'世界地図',mapHint:'地図をタップするか都市を選ぶ',selected:'選択中',useThis:'この場所を使う',mapZoomHint:'スクロールで拡大、ドラッグで移動',locating:'測位中',located:'端末のGPSで測位',gpsFail:'GPS不可のためIP位置を使用',worldKicker:'今日 · 世界',worldTitle:'今日は何の日 · 祝祭日',tabHistory:'今日は何の日',tabHoliday:'世界の祝日'}
  };
  var langOrder = ['zh','en','ja'], langIndex = 0;
  function applyLang() {
    var lang = langOrder[langIndex], dict = I18N[lang];
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    $('langGlyph').textContent = {zh:'中',en:'EN',ja:'日'}[lang];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (dict[k] !== undefined) el.textContent = dict[k];
    });
    if (weatherData) { if(weatherData.placeByLang)weatherData.place=weatherData.placeByLang[lang]||weatherData.place; else weatherData.place=dict.place; renderWeather(weatherData); }
    if (current) render(current);
  }

  /* 3. 名言库（真实出处） */
  var QUOTES = {
    still:[{t:"知者不惑，仁者不忧，勇者不惧。",s:"《论语·子罕》",en:"The wise are not confused, the good are not anxious, the brave are not afraid.",ens:"The Analects, Book Nine",ja:"知者は惑わず、仁者は憂えず、勇者は恐れず。",jas:"論語・子罕"},{t:"见贤思齐焉，见不贤而内自省也。",s:"《论语·里仁》",en:"When you meet a good person, think of becoming like them; when you meet a bad one, look within yourself.",ens:"The Analects, Book Four",ja:"賢者を見れば齊しきを思い、不賢者を見れば内に自らを省みる。",jas:"論語・里仁"},{t:"上善若水，水善利万物而不争。",s:"《道德经》第八章",en:"The highest good is like water: it benefits all things and does not contend.",ens:"Tao Te Ching, Chapter 8",ja:"上善は水の如し。水は万物を利して争わず。",jas:"道徳経 第八章"},{t:"吾生也有涯，而知也无涯。",s:"《庄子·养生主》",en:"Our life has a limit, but knowledge has none.",ens:"Zhuangzi, The Secret of Caring for Life",ja:"吾が生には涯あり、知には涯なし。",jas:"荘子・養生主"},{t:"不识庐山真面目，只缘身在此山中。",s:"苏轼《题西林壁》",en:"I cannot see the true face of Mount Lu, only because I am inside these mountains.",ens:"Su Shi, Written on the Wall of the West Forest Temple",ja:"廬山の真の面を知らぬは、ただこの山の中に居るがゆえなり。",jas:"蘇軾 西林壁に題す"},{t:"行到水穷处，坐看云起时。",s:"王维《终南别业》",en:"I walk to where the stream ends, then sit and watch the clouds rise.",ens:"Wang Wei, My Retreat in the Zhongnan Mountains",ja:"水の窮まる所に行き、座して雲の起こるを眺む。",jas:"王維 終南別業"},{t:"未经审视的人生不值得过。",s:"苏格拉底（柏拉图《申辩篇》）",en:"The unexamined life is not worth living.",ens:"Socrates, in Plato's Apology",ja:"省みられぬ人生は生きるに値しない。",jas:"ソクラテス（プラトン 弁明）"},{t:"人是一根会思想的芦苇。",s:"帕斯卡尔《思想录》",en:"Man is but a reed, the weakest in nature, but he is a thinking reed.",ens:"Blaise Pascal, Pensees",ja:"人間は自然の中で最も弱い葦にすぎない。だが、それは考える葦である。",jas:"パスカル 思索録"}],
    act:[{t:"天行健，君子以自强不息。",s:"《周易·乾卦》",en:"Heaven moves with vigor; the noble person strengthens himself without cease.",ens:"I Ching, The Qian Hexagram",ja:"天は健やかに行く。君子は自ら強めてやまない。",jas:"易経 乾卦"},{t:"千里之行，始于足下。",s:"《道德经》第六十四章",en:"A journey of a thousand miles begins with a single step.",ens:"Tao Te Ching, Chapter 64",ja:"千里の行も足下に始まる。",jas:"道徳経 第六十四章"},{t:"路漫漫其修远兮，吾将上下而求索。",s:"屈原《离骚》",en:"The road stretches long and far; I will search high and low.",ens:"Qu Yuan, Li Sao",ja:"道は漫漫として遠し。吾は上下して求めん。",jas:"屈原 離騒"},{t:"合抱之木，生于毫末；九层之台，起于累土。",s:"《道德经》第六十四章",en:"A tree you can span with both arms grows from a tiny sprout; a nine-story tower rises from a heap of earth.",ens:"Tao Te Ching, Chapter 64",ja:"両腕で抱く木も毫末より生じ、九層の台も一掬の土より起こる。",jas:"道徳経 第六十四章"},{t:"会当凌绝顶，一览众山小。",s:"杜甫《望岳》",en:"I must climb the highest peak and see all the other mountains as small.",ens:"Du Fu, Gazing at Mount Tai",ja:"絶頂に凌ぎて、諸山の小なるを一覧せん。",jas:"杜甫 岳を望む"},{t:"凡是过往，皆为序章。",s:"莎士比亚《暴风雨》",en:"What's past is prologue.",ens:"William Shakespeare, The Tempest",ja:"過ぎしことは、すべて序章にすぎない。",jas:"シェイクスピア テンペスト"},{t:"谁终将声震人间，必长久深自缄默。",s:"尼采《查拉图斯特拉如是说》",en:"Whoever will one day shake the world with their voice must long have kept silent.",ens:"Friedrich Nietzsche, Thus Spoke Zarathustra",ja:"やがて世界を声で揺るがす者は、久しく深く沈黙していなければならない。",jas:"ニーチェ ツァラトゥストラ"}],
    create:[{t:"君子不器。",s:"《论语·为政》",en:"The noble person is not a vessel.",ens:"The Analects, Book Two",ja:"君子は器ならず。",jas:"論語・為政"},{t:"穷则变，变则通，通则久。",s:"《周易·系辞下》",en:"When things reach an end, they change; when they change, they flow; when they flow, they last.",ens:"I Ching, Xi Ci, Part Two",ja:"窮すれば変じ、変すれば通じ、通じれば久し。",jas:"易経 繋辞下"},{t:"问渠那得清如许？为有源头活水来。",s:"朱熹《观书有感》",en:"Why is the pond so clear? Because fresh water flows in from the source.",ens:"Zhu Xi, Reflecting on Reading",ja:"渠の水がかくも清きは、水源の活水が来たるがためなり。",jas:"朱熹 読書有感"},{t:"纸上得来终觉浅，绝知此事要躬行。",s:"陆游《冬夜读书示子聿》",en:"What you learn from books remains shallow; true understanding requires you to live it.",ens:"Lu You, A Winter Night's Reading, to My Son Yu",ja:"紙上より得たるは終に浅し。この事を知るには自ら行うべし。",jas:"陸游 冬夜読書"},{t:"随风潜入夜，润物细无声。",s:"杜甫《春夜喜雨》",en:"It steals in with the wind at night, moistening things without a sound.",ens:"Du Fu, Spring Night Rain",ja:"風に乗って夜に忍び込み、物を潤すこと細やかにして声なし。",jas:"杜甫 春夜喜雨"},{t:"重要的不是你遭遇了什么，而是你记住了什么，以及你如何铭记。",s:"马尔克斯《百年孤独》",en:"It is not what you live through that matters, but what you remember and how you remember it.",ens:"Gabriel Garcia Marquez, One Hundred Years of Solitude",ja:"大切なのは、何が起きたかではなく、何を覚え、どう覚えているかだ。",jas:"ガルシア・マルケス 百年の孤独"}],
    bond:[{t:"君子和而不同，小人同而不和。",s:"《论语·子路》",en:"The noble person seeks harmony, not sameness; the petty person seeks sameness, not harmony.",ens:"The Analects, Book Thirteen",ja:"君子は和して同ぜず、小人は同じで和せず。",jas:"論語・子路"},{t:"海内存知己，天涯若比邻。",s:"王勃《送杜少府之任蜀州》",en:"A true friend within the seas; though far apart, we are as neighbors.",ens:"Wang Bo, Farewell to Prefect Du",ja:"海内に知己あれば、天涯も比隣のごとし。",jas:"王勃 杜少府を送る"},{t:"相濡以沫，不如相忘于江湖。",s:"《庄子·大宗师》",en:"Better to forget one another in the rivers and lakes than to keep one another moist with spit.",ens:"Zhuangzi, The Great Ancestral Teacher",ja:"沫で濡らし合うより、江湖で互いを忘れるに如かず。",jas:"荘子 大宗師"},{t:"人有悲欢离合，月有阴晴圆缺。",s:"苏轼《水调歌头》",en:"People have sorrow and joy, parting and reunion; the moon has cloud and clear, waxing and waning.",ens:"Su Shi, Shui Diao Ge Tou",ja:"人には悲喜離合あり、月には陰晴円欠あり。",jas:"蘇軾 水調歌頭"},{t:"我们都在阴沟里，但仍有人仰望星空。",s:"王尔德《温德米尔夫人的扇子》",en:"We are all in the gutter, but some of us are looking at the stars.",ens:"Oscar Wilde, Lady Windermere's Fan",ja:"われわれは皆どぶの中にいる。だが、星空を見上げている者もいる。",jas:"オスカー・ワイルド 扇"}],
    release:[{t:"祸兮福之所倚，福兮祸之所伏。",s:"《道德经》第五十八章",en:"Misfortune, that is where happiness depends; happiness, that is where misfortune hides.",ens:"Tao Te Ching, Chapter 58",ja:"禍は福の倚るところ、福は禍の伏するところ。",jas:"道徳経 第五十八章"},{t:"沉舟侧畔千帆过，病树前头万木春。",s:"刘禹锡《酬乐天扬州初逢席上见赠》",en:"Beside the sunken ship a thousand sails pass by; before the sick tree ten thousand trees spring.",ens:"Liu Yuxi, In Reply to Bai Juyi at a Yangzhou Banquet",ja:"沈める舟の側を千帆が過ぎ、病める樹の前に万木が春を迎える。",jas:"劉禹錫 楽天に酬ゆ"},{t:"回首向来萧瑟处，归去，也无风雨也无晴。",s:"苏轼《定风波》",en:"I turn to where the wind and rain once blew, and go home, no wind, no rain, no clearing.",ens:"Su Shi, Ding Feng Bo",ja:"振り返れば風雨に驚いた所。帰りゆけば、風も雨も晴れもなし。",jas:"蘇軾 定風波"},{t:"在隆冬，我终于知道，在我身上有一个不可战胜的夏天。",s:"加缪《重返蒂巴萨》",en:"In the midst of winter, I finally learned that within me there lay an invincible summer.",ens:"Albert Camus, Return to Tipasa",ja:"真冬のさなか、私は自分の内に負けがたい夏があることを知った。",jas:"カミュ ティパサへの帰還"},{t:"人可以被毁灭，但不能被打败。",s:"海明威《老人与海》",en:"A man can be destroyed but not defeated.",ens:"Ernest Hemingway, The Old Man and the Sea",ja:"人間は滅ぼされても、負かされることはない。",jas:"ヘミングウェイ 老人と海"}],
    nature:[{t:"采菊东篱下，悠然见南山。",s:"陶渊明《饮酒·其五》",en:"I pluck chrysanthemums by the eastern fence, and quietly gaze at the southern hills.",ens:"Tao Yuanming, Drinking Wine, No. 5",ja:"東籬の下に菊を採り、悠然として南山を望む。",jas:"陶淵明 飲酒 其の五"},{t:"明月松间照，清泉石上流。",s:"王维《山居秋暝》",en:"Bright moonlight shines between the pines; a clear spring runs over the stones.",ens:"Wang Wei, Autumn Dusk in the Mountains",ja:"明月は松間に照り、清泉は石上を流る。",jas:"王維 山居秋暝"},{t:"等闲识得东风面，万紫千红总是春。",s:"朱熹《春日》",en:"One can easily recognize the east wind's face, all this purple and crimson is spring.",ens:"Zhu Xi, Spring Day",ja:"東風の面を識るは難くなし。万紫千紅、すべて春なり。",jas:"朱熹 春日"},{t:"山重水复疑无路，柳暗花明又一村。",s:"陆游《游山西村》",en:"Where hills bend and streams double back, I fear no path remains, then dark willows, bright flowers, and another village.",ens:"Lu You, Visiting the Village West of the Mountain",ja:"山重なり水めぐりて路なきかと疑えば、柳暗く花明らかにしてまた一村。",jas:"陸游 山西の村を遊ぶ"},{t:"北冥有鱼，其名为鲲。",s:"《庄子·逍遥游》",en:"In the northern darkness there is a fish, and its name is Kun.",ens:"Zhuangzi, Free Wandering",ja:"北冥に魚あり、その名を鯤という。",jas:"荘子 逍遥遊"}]
  };
  var THEME_NAMES = {still:'静',act:'行',create:'创',bond:'和',release:'放下',nature:'时'};
  var YI_THEME = [[/祭祀|祈福|斋醮|安床|入学|开光|词讼|讼/,'still'],[/出行|移徙|上任|开市|交易|立券|纳财|挂匾|授牌/,'act'],[/修造|动土|作梁|裁衣|开柱|安碓|筑堤|补垣|塞穴|掘井|破屋|坏垣/,'create'],[/嫁娶|纳采|订盟|会亲友|相亲|纳婿|进人口/,'bond'],[/断蚁|平治道涂|修饰垣墙|拆卸|栽种|牧养/,'release'],[/栽种|牧养|纳畜|捕捉|安葬/,'nature']];
  function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return Math.abs(h)}
  function pickTheme(day){var yi=(day.yi||[]).join(' ');if(day.jieqi)return'nature';var sc={still:0,act:0,create:0,bond:0,release:0,nature:0};YI_THEME.forEach(function(p){if(p[0].test(yi))sc[p[1]]++});var best='still',max=-1;Object.keys(sc).forEach(function(k){if(sc[k]>max){max=sc[k];best=k}});return max===0?Object.keys(sc)[hash(day.key)%6]:best}
  function quoteAt(day,offset){var pool=QUOTES[day.theme]||QUOTES.still;return pool[(hash(day.key+day.theme)+offset)%pool.length]}
  var quoteOffset = 0;

  /* 4. 星座 */
  var ASTRO = [{cn:'摩羯座',en:'Capricorn',s:12,d:19},{cn:'水瓶座',en:'Aquarius',s:1,d:18},{cn:'双鱼座',en:'Pisces',s:2,d:19},{cn:'白羊座',en:'Aries',s:3,d:20},{cn:'金牛座',en:'Taurus',s:4,d:19},{cn:'双子座',en:'Gemini',s:5,d:20},{cn:'巨蟹座',en:'Cancer',s:6,d:21},{cn:'狮子座',en:'Leo',s:7,d:22},{cn:'处女座',en:'Virgo',s:8,d:22},{cn:'天秤座',en:'Libra',s:9,d:22},{cn:'天蝎座',en:'Scorpio',s:10,d:22},{cn:'射手座',en:'Sagittarius',s:11,d:21}];
  function astroOf(m,d){
    var i;
    if(m===12&&d>=19)i=0;else if(m===1&&d<19)i=1;else if(m===2&&d<19)i=2;else if(m===3&&d<20)i=3;else if(m===4&&d<19)i=4;else if(m===5&&d<20)i=5;else if(m===6&&d<21)i=6;else if(m===7&&d<22)i=7;else if(m===8&&d<22)i=8;else if(m===9&&d<22)i=9;else if(m===10&&d<22)i=10;else i=11;
    return ASTRO[i];
  }

  /* 5. 黄历 */
  function getDay(y,m,d){
    if(!hasLunar)return null;
    var solar=window.Solar.fromYmd(y,m,d),lunar=solar.getLunar();
    var nj=lunar.getNextJieQi(true),pj=lunar.getPrevJieQi(true);
    var day={
      key:y+'-'+m+'-'+d,y:y,m:m,d:d,
      week:['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'][solar.getWeek()],
      weekCn:['日','一','二','三','四','五','六'][solar.getWeek()],
      lunarText:lunar.toString(),
      lunarMonth:['正','二','三','四','五','六','七','八','九','十','冬','腊'][lunar.getMonth()-1]+'月',
      lunarDay:lunar.getDayInChinese(),
      yearGZ:lunar.getYearInGanZhi(),monthGZ:lunar.getMonthInGanZhi(),dayGZ:lunar.getDayInGanZhi(),
      zodiac:lunar.getYearShengXiao(),yi:lunar.getDayYi(),ji:lunar.getDayJi(),
      chong:lunar.getDayChongDesc().replace(/[()]/g,''),sha:lunar.getDaySha(),
      jieqi:lunar.getJieQi()||'',festivals:solar.getFestivals().concat(lunar.getFestivals()),
      nextJqName:nj?nj.getName():'',nextJqDays:nj?nj.getSolar().subtract(solar):0,
      prevJqName:pj?pj.getName():'',astro:astroOf(m,d)
    };
    day.theme=pickTheme(day);day.quote=quoteAt(day,0);
    return day;
  }

  /* 6. 渲染 */
  var current=null;
  function paintQuote(){
    if(!current)return;
    var q=current.quote,lang=langOrder[langIndex];
    $('quoteText').textContent=lang==='zh'?q.t:lang==='en'?q.en:q.ja;
    $('quoteSource').textContent='——'+(lang==='zh'?q.s:lang==='en'?q.ens:q.jas);
  }
  function suitableFor(day){
    var lang=langOrder[langIndex],yi=(day.yi||[]).join(' ');
    var map=[[/祭祀|祈福|斋醮|开光/,'静心独处','quiet time'],[/入学|词讼|安床/,'静思自省','reflection'],[/出行|移徙/,'出门远行','a short trip'],[/开市|交易|立券|纳财/,'推进要事','move things forward'],[/嫁娶|纳采|会亲友/,'与人相聚','meet loved ones'],[/修造|动土|裁衣|作梁/,'动手创造','make something'],[/栽种|牧养/,'亲近自然','be outdoors'],[/断蚁|塞穴|补垣/,'整理修缮','tidy up']];
    var out=[];map.forEach(function(p){if(p[0].test(yi))out.push(lang==='zh'?p[1]:p[2])});
    if(!out.length)out=lang==='zh'?['静心','读书','早睡']:['slow down','read','rest early'];
    return out.slice(0,3).join(lang==='zh'?'、':' · ');
  }
  function render(day){
    if(!day)return;
    current=day;
    var lang=langOrder[langIndex],astro=day.astro;
    $('cardDayname').textContent=day.week;
    $('cardYear').textContent=day.y;
    $('cardDate').textContent=day.d;
    $('flapDate').textContent=day.d;
    $('cardMonth').textContent=day.m+'月 · '+['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][day.m-1];
    $('heroEyebrow').textContent=day.y+'年'+day.m+'月'+day.d+'日 · 星期'+day.weekCn+(day.festivals.length?' · '+day.festivals.join('、'):'');
    $('cardLunar').textContent=day.lunarMonth+day.lunarDay+' · '+day.yearGZ+'年';
    $('cardGanzhi').textContent=day.monthGZ+'月 · '+day.dayGZ+'日';
    $('cardAstro').textContent=lang==='zh'?astro.cn+' · '+astro.en:astro.en;
    paintQuote();
    $('yiText').textContent=day.yi.join(' ')||'诸事不宜';
    $('jiText').textContent=day.ji.join(' ')||'—';
    $('chongText').textContent='冲'+day.chong.split(' ')[0]+' · 煞'+day.sha;
    $('suitableLine').innerHTML='<span data-i18n="suitable">'+I18N[lang].suitable+'</span>：'+suitableFor(day);
    var jn=$('jieqiText');
    if(day.jieqi){jn.textContent='今日 · '+day.jieqi;jn.className='solarterm'}
    else if(day.nextJqName){jn.textContent=day.nextJqName+' · '+day.nextJqDays+'日之后';jn.className=''}
    else{jn.textContent=day.prevJqName+'已过';jn.className=''}
    $('astroText').textContent=lang==='zh'?astro.cn:astro.en;
    $('calSelected').textContent='已选 '+day.m+' 月 '+day.d+' 日 · '+THEME_NAMES[day.theme];
    updateCalendarHighlights();
  }

  /* 7. 撕历 */
  var handle=$('tearHandle'),dragging=false,dragged=false,startY=0;
  function openTear(){document.body.classList.remove('tearing');document.body.classList.add('torn')}
  function resetTear(){document.body.classList.remove('torn','tearing');document.body.style.removeProperty('--tear')}
  handle.addEventListener('click',function(){if(!dragged)openTear()});
  handle.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openTear()}});
  $('againBtn').addEventListener('click',resetTear);
  $('nextQuoteBtn').addEventListener('click',function(){
    if(!current)return;
    quoteOffset++;current.quote=quoteAt(current,quoteOffset);
    paintQuote();
    var q=$('quoteText');q.style.animation='none';void q.offsetWidth;q.style.animation='ink-rise .7s var(--ease) both';
  });
  handle.addEventListener('pointerdown',function(e){dragging=true;dragged=false;startY=e.clientY;handle.setPointerCapture(e.pointerId);document.body.classList.add('tearing')});
  handle.addEventListener('pointermove',function(e){
    if(!dragging)return;
    var prog=Math.max(0,Math.min(1,(e.clientY-startY)/130));
    if(prog>0.06)dragged=true;
    document.body.style.setProperty('--tear',prog);
  });
  function endDrag(e){
    if(!dragging)return;dragging=false;
    var prog=parseFloat(getComputedStyle(document.body).getPropertyValue('--tear'))||0;
    if(prog>0.28||(!dragged&&e&&e.type==='pointerup'))openTear();else resetTear();
  }
  handle.addEventListener('pointerup',endDrag);handle.addEventListener('pointercancel',endDrag);

  /* 8. 日历 */
  var drawer=$('calDrawer'),grid=$('calGrid'),viewY,viewM;
  function openCal(){
    var n=new Date();viewY=current?current.y:n.getFullYear();viewM=current?current.m:n.getMonth()+1;
    buildCalendar();drawer.hidden=false;drawer.setAttribute('aria-hidden','false');
    $('calTrigger').setAttribute('aria-expanded','true');
    requestAnimationFrame(function(){drawer.classList.add('open')});
    setTimeout(function(){var c=drawer.querySelector('.cal-cell:not(:disabled)');if(c)c.focus()},380);
  }
  function closeCal(){
    drawer.classList.remove('open');drawer.setAttribute('aria-hidden','true');
    $('calTrigger').setAttribute('aria-expanded','false');
    setTimeout(function(){drawer.hidden=true},reduceMotion?0:520);
    $('calTrigger').focus();
    // 若处于「世界面板选日」模式但用户未选择就关闭，恢复世界面板
    if(pickDayCallback){pickDayCallback=null;restoreWorldAfterPick()}
  }
  $('calTrigger').addEventListener('click',openCal);
  $('calClose').addEventListener('click',closeCal);
  $('calScrim').addEventListener('click',closeCal);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&drawer.classList.contains('open'))closeCal()});
  function buildCalendar(){
    $('calTitle').textContent=viewY+'年 '+viewM+'月';
    var lead=(new Date(viewY,viewM-1,1).getDay()+6)%7,days=new Date(viewY,viewM,0).getDate(),today=new Date();
    grid.innerHTML='';
    for(var i=0;i<lead;i++){var b=document.createElement('div');b.className='cal-cell';b.disabled=true;grid.appendChild(b)}
    for(var d=1;d<=days;d++){(function(d){
      var c=document.createElement('button');c.type='button';c.className='cal-cell';
      if(today.getFullYear()===viewY&&today.getMonth()+1===viewM&&today.getDate()===d)c.classList.add('today');
      if(current&&current.y===viewY&&current.m===viewM&&current.d===d)c.classList.add('selected');
      var day=hasLunar?getDay(viewY,viewM,d):null;
      if(day&&day.jieqi)c.classList.add('has-jieqi');
      var lbl=day?(day.jieqi||day.festivals[0]||day.lunarDay):'';
      c.innerHTML=d+'<span class="d-lunar">'+lbl+'</span>';
      c.setAttribute('aria-label',viewY+'年'+viewM+'月'+d+'日'+(day?'，'+day.lunarText:''));
      c.addEventListener('click',function(){var s=getDay(viewY,viewM,d);if(s){if(handleCalPick(s))return;quoteOffset=0;render(s);resetTear()}closeCal()});
      grid.appendChild(c);
    })(d)}
  }
  /* 供「世界面板」复用：弹出日历选一日，回调返回 Date（本地零点） */
  var pickDayCallback = null;
  window.__appPickDay = function (cb) {
    pickDayCallback = cb;
    // 世界面板盖在日历抽屉之上，选日时先隐藏它，选完再恢复
    var wd = $('worldDrawer');
    if (wd && wd.classList.contains('open')) {
      wd.classList.remove('open');
      wd.hidden = true;
      wd.setAttribute('aria-hidden', 'true');
      pickDayRestoreWorld = true;
    }
    openCal();
  };
  var pickDayRestoreWorld = false;
  function restoreWorldAfterPick() {
    if (!pickDayRestoreWorld) return;
    pickDayRestoreWorld = false;
    var wd = $('worldDrawer');
    if (wd) {
      wd.hidden = false;
      wd.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(function () { wd.classList.add('open'); });
    }
  }
  /* 拦截日历单元格点击：若处于「选日回调」模式，交回给世界面板而非渲染主界面 */
  function handleCalPick(d) {
    if (pickDayCallback) {
      var cb = pickDayCallback; pickDayCallback = null;
      closeCal();
      restoreWorldAfterPick();
      cb(new Date(d.y, d.m - 1, d.d));
      return true;
    }
    return false;
  }
  $('prevMonth').addEventListener('click',function(){viewM--;if(viewM<1){viewM=12;viewY--}buildCalendar()});
  $('nextMonth').addEventListener('click',function(){viewM++;if(viewM>12){viewM=1;viewY++}buildCalendar()});
  $('todayBtn').addEventListener('click',function(){var n=new Date(),s=getDay(n.getFullYear(),n.getMonth()+1,n.getDate());if(s){if(handleCalPick(s))return;quoteOffset=0;render(s);resetTear()}closeCal()});
  $('pickBtn').addEventListener('click',function(e){e.stopPropagation();openCal()});
  function updateCalendarHighlights(){
    if(!drawer.classList.contains('open'))return;
    Array.prototype.forEach.call(grid.querySelectorAll('.cal-cell'),function(c){
      var n=parseInt(c.childNodes[0].nodeValue,10);
      if(current&&n===current.d&&!c.disabled)c.classList.add('selected');else c.classList.remove('selected');
    });
  }

  /* 9. 主题 / 深浅 / 语言 / 时段 */
  var THEMES=[
    {id:'glass',name:'液态玻璃',desc:'毛玻璃与氛围光',c1:'#2a2018',c2:'#c8402f'},
    {id:'macos',name:'macOS',desc:'系统级克制质感',c1:'#dedcd7',c2:'#0a84ff'},
    {id:'vivid',name:'高对比',desc:'墨底朱红焦点',c1:'#1c1411',c2:'#f2553c'},
    {id:'modern',name:'苹果发布会',desc:'超大标题与留白',c1:'#f5f5f7',c2:'#0071e3'},
    {id:'minimal',name:'极简',desc:'纯黑白灰',c1:'#fafaf8',c2:'#111111'},
    {id:'palace',name:'中式宫廷',desc:'朱墙金瓦回纹',c1:'#f3ead6',c2:'#9c2318'},
    {id:'fresh',name:'清新蓝绿',desc:'海盐薄荷',c1:'#eaf6f4',c2:'#0f9c8f'},
    {id:'cyber',name:'赛博朋克',desc:'霓虹青品红',c1:'#0b0618',c2:'#00f0ff'},
    {id:'mc',name:'Minecraft',desc:'像素方块',c1:'#3b3129',c2:'#7cbf3b'}
  ];
  function setTheme(id){
    var root=document.documentElement;
    root.classList.add('theme-changing');
    setTimeout(function(){
      root.setAttribute('data-theme',id);
      root.classList.remove('theme-changing');root.classList.add('theme-in');
      applySquircle();renderThemeCards();
      setTimeout(function(){root.classList.remove('theme-in')},520);
    },reduceMotion?0:240);
    syncThemeLabel();
  }
  function syncThemeLabel(){
    var cur=document.documentElement.getAttribute('data-theme')||'glass',idx=0;
    THEMES.forEach(function(t,i){if(t.id===cur)idx=i});
    var next=THEMES[(idx+1)%THEMES.length];
    $('themePanelBtn').setAttribute('aria-label','选择主题，当前'+THEMES[idx].name);
    $('themePanelBtn').title='主题：'+THEMES[idx].name+'（点击自由选择）';
  }
  $('themePanelBtn').addEventListener('click',openThemePanel);
  function openThemePanel(){themeDrawer.hidden=false;themeDrawer.setAttribute('aria-hidden','false');$('themePanelBtn').setAttribute('aria-expanded','true');requestAnimationFrame(function(){themeDrawer.classList.add('open')});renderThemeCards();setTimeout(function(){$('themeClose').focus()},300)}
  function closeThemePanel(){themeDrawer.classList.remove('open');themeDrawer.setAttribute('aria-hidden','true');$('themePanelBtn').setAttribute('aria-expanded','false');setTimeout(function(){themeDrawer.hidden=true},reduceMotion?0:520);$('themePanelBtn').focus()}
  var themeDrawer=$('themeDrawer');
  $('themeClose').addEventListener('click',closeThemePanel);
  $('themeScrim').addEventListener('click',closeThemePanel);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&themeDrawer.classList.contains('open'))closeThemePanel()});
  function renderThemeCards(){
    var grid=$('themeGrid');if(!grid)return;
    var cur=document.documentElement.getAttribute('data-theme')||'glass';
    grid.innerHTML='';
    THEMES.forEach(function(t){
      var b=document.createElement('button');b.type='button';b.className='theme-card'+(t.id===cur?' active':'');
      b.innerHTML='<div class="theme-swatch" style="background:'+t.c1+'"><i style="left:12px;top:12px;width:20px;height:20px;background:'+t.c2+'"></i><i style="right:14px;bottom:10px;width:12px;height:12px;background:'+t.c2+';opacity:.6"></i></div><span class="theme-name">'+t.name+'</span><span class="theme-desc">'+t.desc+'</span>';
      b.setAttribute('aria-label','使用主题：'+t.name);
      b.addEventListener('click',function(){setTheme(t.id);closeThemePanel()});
      grid.appendChild(b);
    });
  }
  var tones=[['auto','跟随时间'],['light','浅色'],['dark','深色']],toneIdx=0;
  function syncTone(){
    var t=tones[toneIdx];
    document.documentElement.setAttribute('data-tone',t[0]);
    $('toneBtn').setAttribute('aria-label','切换深浅：当前'+t[1]+'，点击切换');
    $('toneBtn').title='深浅：'+t[1];
  }
  $('toneBtn').addEventListener('click',function(){toneIdx=(toneIdx+1)%tones.length;syncTone()});
  $('langBtn').addEventListener('click',function(){langIndex=(langIndex+1)%langOrder.length;applyLang()});
  function updatePhase(){
    var h=new Date().getHours(),p=h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<20?'dusk':'night';
    document.documentElement.setAttribute('data-phase',p);
  }
  updatePhase();setInterval(updatePhase,60000);

  /* 10. 天气与定位：设备 GPS → IP 定位 → 桂林快照 */
  var SNAPSHOT={time:'2026-12-16T20:30',lat:25.2724,lon:110.3351,elev:151,temp:3.5,feels:-0.4,hum:82,ground:3.6,code:3,aqi:31,isDay:0,wind:12.8,dir:6,
    placeByLang:{zh:'桂林',en:'Guilin',ja:'桂林'},
    daily:{time:['2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20','2026-12-21','2026-12-22'],code:[81,81,81,63,1,0,3],max:[3.9,7.7,9.8,6.8,10.1,12.9,16.1],min:[1.6,3.3,4.9,2.6,1.5,0.9,2.1],rain:[100,94,92,98,15,0,1]}};
  var WMO={0:'clear',1:'clear',2:'cloudy',3:'overcast',45:'fog',48:'fog',51:'rain',53:'rain',55:'rain',61:'rain',63:'rain',65:'rain',71:'snow',73:'snow',75:'snow',80:'shower',81:'shower',82:'shower',95:'thunder',96:'thunder',99:'thunder'};
  var ICON={clear:'☀',cloudy:'☁',overcast:'☁',fog:'≋',rain:'☂',shower:'☂',snow:'❄',thunder:'ϟ'};
  var DIRS={zh:['北','东北','东','东南','南','西南','西','西北'],en:['N','NE','E','SE','S','SW','W','NW'],ja:['北','北東','東','南東','南','南西','西','北西']};
  var CITIES=[
    {zh:'桂林',en:'Guilin',ja:'桂林',lat:25.2744,lon:110.29},
    {zh:'北京',en:'Beijing',ja:'北京',lat:39.9042,lon:116.4074},
    {zh:'上海',en:'Shanghai',ja:'上海',lat:31.2304,lon:121.4737},
    {zh:'东京',en:'Tokyo',ja:'東京',lat:35.6762,lon:139.6503},
    {zh:'伦敦',en:'London',ja:'ロンドン',lat:51.5074,lon:-0.1278},
    {zh:'纽约',en:'New York',ja:'ニューヨーク',lat:40.7128,lon:-74.006},
    {zh:'巴黎',en:'Paris',ja:'パリ',lat:48.8566,lon:2.3522},
    {zh:'悉尼',en:'Sydney',ja:'シドニー',lat:-33.8688,lon:151.2093},
    {zh:'新加坡',en:'Singapore',ja:'シンガポール',lat:1.28967,lon:103.85007},
    {zh:'开普敦',en:'Cape Town',ja:'ケープタウン',lat:-33.9249,lon:18.4241}
  ];
  var unit='C',weatherData=null,currentPlace=null;
  function fmtTemp(c){return unit==='C'?c.toFixed(1)+'°':(c*9/5+32).toFixed(1)+'°'}
  function dirName(deg){var lang=langOrder[langIndex];return DIRS[lang][Math.round(((deg%360)/45))%8]}
  function renderWeather(w){
    weatherData=w;
    var weather=WMO[w.code]||'cloudy',sky=$('sky');
    sky.setAttribute('data-weather',weather);
    sky.setAttribute('data-night',w.isDay?'0':'1');
    sky.style.setProperty('--wind-tilt',((w.dir||0)>180?-1:1)*Math.min(28,(w.wind||0))+'px');
    sky.classList.add('on');
    $('weatherIcon').textContent=ICON[weather]||'◌';
    $('weatherPlace').textContent=w.place;
    renderScene(w.place);
    $('weatherTemp').textContent=fmtTemp(w.temp);
    $('wFeels').textContent=fmtTemp(w.feels);
    $('wHum').textContent=w.hum+'%';
    $('wGround').textContent=fmtTemp(w.ground);
    $('wAqi').textContent=w.aqi;
    $('wElev').textContent=Math.round(w.elev)+'m';
    $('wWind').textContent=Math.round(w.wind)+'km/h';
    $('wDir').textContent=dirName(w.dir);
    $('wGps').textContent=w.lat.toFixed(2)+','+w.lon.toFixed(2);
    $('weatherStamp').textContent=w.live?'实时':'快照 '+w.time.slice(11);
    $('weatherStamp').title=w.live?'来源：Open-Meteo 实时 API':'实时 API 不可达，显示 '+w.time+' 的真实快照';
    buildParticles(weather);
    renderForecast(w.daily);
    renderHourly(w.hourly,w.off);
    updateMapMarker(w.lat,w.lon);
  }
  function buildParticles(weather){
    var box=$('skyParticles');box.innerHTML='';
    if(reduceMotion||!/(rain|shower|snow|thunder)/.test(weather))return;
    var n=weather==='snow'?26:weather==='thunder'?40:32,frag=document.createDocumentFragment();
    for(var i=0;i<n;i++){
      var e=document.createElement('span');
      e.className=weather==='snow'?'flake':'drop';
      e.style.left=(Math.random()*100)+'%';
      e.style.animationDuration=(.7+Math.random()*1.1)+'s';
      e.style.animationDelay=(-Math.random()*2)+'s';
      if(weather==='snow')e.style.opacity=(.4+Math.random()*.6);
      frag.appendChild(e);
    }
    box.appendChild(frag);
  }
  function renderForecast(d){
    if(!d)return;
    var lang=langOrder[langIndex],W=700,H=104,pad=14,n=d.time.length;
    var vals=d.max.concat(d.min),lo=Math.min.apply(null,vals)-1,hi=Math.max.apply(null,vals)+1;
    var x=function(i){return pad+i*(W-2*pad)/(n-1)},y=function(v){return H-20-(v-lo)/(hi-lo)*(H-34)};
    function path(arr){return arr.map(function(v,i){return (i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)}).join(' ')}
    var hiP=path(d.max),loP=path(d.min);
    var svg='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="presentation">';
    svg+='<path class="fc-area" d="'+hiP+' L '+x(n-1)+' '+(H-20)+' L '+x(0)+' '+(H-20)+' Z"/>';
    svg+='<path class="fc-line low" d="'+loP+'"/><path class="fc-line" d="'+hiP+'"/>';
    d.max.forEach(function(v,i){svg+='<circle class="fc-dot" cx="'+x(i)+'" cy="'+y(v)+'" r="2.6"/>'});
    d.min.forEach(function(v,i){svg+='<circle class="fc-dot low" cx="'+x(i)+'" cy="'+y(v)+'" r="2"/>'});
    svg+='</svg>';
    $('fcChart').innerHTML=svg;
    var days='';
    d.time.forEach(function(ds,i){
      var dt=new Date(ds+'T00:00:00'),wd=['SUN','MON','TUE','WED','THU','FRI','SAT'][dt.getDay()];
      var w=WMO[d.code[i]]||'cloudy';
      var mx=unit==='C'?Math.round(d.max[i])+'°':Math.round(d.max[i]*9/5+32)+'°';
      var mn=unit==='C'?Math.round(d.min[i])+'°':Math.round(d.min[i]*9/5+32)+'°';
      days+='<div class="fc-day"><span class="fc-d">'+(lang==='zh'?dt.getMonth()+1+'/'+dt.getDate():wd)+'</span><span class="fc-i">'+ICON[w]+'</span><span class="fc-t">'+mx+' / '+mn+'</span><span class="fc-r">'+(lang==='zh'?'雨 ':'')+d.rain[i]+'%</span></div>';
    });
    $('fcDays').innerHTML=days;
  }
  /* 逐小时预报：从当前小时起横向展示 24 小时 */
  function renderHourly(h,off){
    var box=$('fcHourly');if(!box)return;
    if(!h||!h.time||!h.time.length){box.style.display='none';return}
    box.style.display='';
    var now=new Date(),lang=langOrder[langIndex];
    // API 时间是无时区后缀的"目标地点本地时间"；off 为 utc_offset_seconds。
    // 将其转成 UTC 时间戳：把本地时间视作 UTC 后再减去偏移，得到真实绝对时刻。
    var offMs=(off||0)*1000;
    function toMs(s){return new Date(s.replace(' ','T')+'Z').getTime()-offMs}
    var items=h.time.map(function(t,i){return {t:t,temp:h.temp[i],rain:h.rain[i],code:h.code[i],isDay:h.isDay[i],ms:toMs(t)}});
    var startIdx=0,nowMs=now.getTime();
    for(var i=0;i<items.length;i++){if(items[i].ms<=nowMs)startIdx=i}
    var out='';
    for(var j=0;j<24;j++){
      var it=items[startIdx+j];if(!it)break;
      var w=WMO[it.code]||'cloudy';
      // 小时标签：API time 是"目标地点本地时间"，直接取 HH 即当地小时
      var hh24=parseInt(it.t.slice(11,13),10);
      var hourLabel=(lang==='zh'?(hh24+'时'):(hh24+':00'));
      var tempTxt=unit==='C'?Math.round(it.temp)+'°':Math.round(it.temp*9/5+32)+'°';
      var nowCls=(j===0?' now':'');
      out+='<div class="hr-item'+nowCls+'"><span class="hr-h">'+(j===0?(lang==='zh'?'现在':lang==='en'?'Now':'今'):hourLabel)+'</span><span class="hr-i">'+ICON[w]+'</span><span class="hr-t">'+tempTxt+'</span><span class="hr-r">'+(it.rain!=null&&it.rain>0?it.rain+'%':'')+'</span></div>';
    }
    box.innerHTML=out;
    var nowEl=box.querySelector('.now');
    if(nowEl&&nowEl.scrollIntoView)nowEl.scrollIntoView({block:'nearest',inline:'center'});
  }
  /* 统一网络请求：Electron 环境走主进程代理（绕开 file:// 限制），浏览器走原生 fetch */
  function netFetch(url,ms){
    ms=ms||8000;
    var jsonPromise=function(text){return Promise.resolve(JSON.parse(text))};
    // Electron：通过 preload 暴露的 __electronNet 走主进程 https
    if(window.__electronNet&&window.__electronNet.fetchText){
      return window.__electronNet.fetchText(url).then(function(text){
        return {ok:true,json:function(){return jsonPromise(text)}};
      });
    }
    // 浏览器：原生 fetch + 超时
    var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},ms);
    return fetch(url,{signal:ctl.signal}).then(function(r){clearTimeout(timer);return r}).catch(function(e){clearTimeout(timer);throw e});
  }
  /* 反向地理编码：坐标 -> 三国地名 */
  function placeByLang(lat,lon){
    var known=null;
    CITIES.forEach(function(c){if(Math.abs(c.lat-lat)<1.2&&Math.abs(c.lon-lon)<1.2)known=c});
    if(known)return Promise.resolve({zh:known.zh,en:known.en,ja:known.ja});
    var langs=['zh','en','ja'],out={};
    return Promise.all(langs.map(function(l){
      var u='https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+lat+'&longitude='+lon+'&localityLanguage='+l;
      return netFetch(u).then(function(r){return r.json()}).then(function(j){return j.city||j.locality||j.principalSubdivision||''}).catch(function(){return ''});
    })).then(function(arr){langs.forEach(function(l,i){out[l]=arr[i]});return out});
  }
  /* 按坐标拉取天气（实时优先，失败回退快照） */
  function loadWeather(lat,lon,places,source){
    var u1='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,surface_temperature,weather_code,is_day,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,precipitation_probability,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7';
    var u2='https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+lat+'&longitude='+lon+'&current=us_aqi&timezone=auto';
    var pb=places||{zh:currentPlace?currentPlace.zh:'当地',en:'Local',ja:'現地'};
    return Promise.all([netFetch(u1).then(function(r){return r.json()}),netFetch(u2).then(function(r){return r.json()})])
      .then(function(a){
        var c=a[0].current,q=a[1].current,dd=a[0].daily,hh=a[0].hourly,lang=langOrder[langIndex];
        renderWeather({time:c.time,place:pb[lang]||pb.en,placeByLang:pb,lat:a[0].latitude,lon:a[0].longitude,elev:a[0].elevation,temp:c.temperature_2m,feels:c.apparent_temperature,hum:c.relative_humidity_2m,ground:c.surface_temperature,code:c.weather_code,aqi:q.us_aqi,isDay:c.is_day,wind:c.wind_speed_10m,dir:c.wind_direction_10m,source:source,live:true,tz:a[0].timezone,off:a[0].utc_offset_seconds,
          daily:{time:dd.time,code:dd.weather_code,max:dd.temperature_2m_max,min:dd.temperature_2m_min,rain:dd.precipitation_probability_max},
          hourly:{time:hh.time,temp:hh.temperature_2m,rain:hh.precipitation_probability,code:hh.weather_code,isDay:hh.is_day}});
      })
      .catch(function(){
        var snap=Object.assign({},SNAPSHOT,{source:'snapshot',placeByLang:pb,place:pb[langOrder[langIndex]]||pb.en});
        if(Math.abs(lat-SNAPSHOT.lat)<1.2&&Math.abs(lon-SNAPSHOT.lon)<1.2){}else{snap.lat=lat;snap.lon=lon}
        renderWeather(snap);
      });
  }
  /* 定位三级降级：设备 GPS -> IP -> 桂林 */
  function locate(){
    var stamp=$('weatherStamp');
    stamp.textContent=I18N[langOrder[langIndex]].locating;
    function byIP(){
      return netFetch('https://ipapi.co/json/').then(function(r){return r.json()})
        .then(function(j){var lat=j.latitude,lon=j.longitude;
          if(!lat||!lon)throw new Error('no coords');
          currentPlace={zh:'当前位置',en:'Current location',ja:'現在地',lat:lat,lon:lon};
          return placeByLang(lat,lon).then(function(pb){currentPlace=pb;loadWeather(lat,lon,pb,'ip')});
        }).catch(function(){fallback()});
    }
    function fallback(){
      currentPlace={zh:'桂林',en:'Guilin',ja:'桂林',lat:SNAPSHOT.lat,lon:SNAPSHOT.lon};
      loadWeather(SNAPSHOT.lat,SNAPSHOT.lon,SNAPSHOT.placeByLang,'snapshot');
    }
    if(!navigator.geolocation){byIP();return}
    navigator.geolocation.getCurrentPosition(
      function(pos){
        var lat=pos.coords.latitude,lon=pos.coords.longitude;
        placeByLang(lat,lon).then(function(pb){
          currentPlace=Object.assign({lat:lat,lon:lon},pb);
          loadWeather(lat,lon,pb,'gps');
        });
      },
      function(){byIP()},
      {enableHighAccuracy:true,timeout:8000,maximumAge:300000}
    );
  }
  $('unitBtn').addEventListener('click',function(){unit=unit==='C'?'F':'C';$('unitBtn').textContent='°'+unit;if(weatherData)renderWeather(weatherData)});

  /* 城市特征剪影：按地点绘制地标轮廓 */
  /* 城市特征背景图（本地 WebP，水墨风，不依赖网络） */
  function sceneKey(place){
    var p=(place||'').toLowerCase();
    if(p.indexOf('guilin')>=0||p.indexOf('桂林')>=0)return'guilin';
    if(p.indexOf('beijing')>=0||p.indexOf('北京')>=0)return'beijing';
    if(p.indexOf('shanghai')>=0||p.indexOf('上海')>=0)return'shanghai';
    if(p.indexOf('tokyo')>=0||p.indexOf('东京')>=0||p.indexOf('東京')>=0)return'tokyo';
    if(p.indexOf('london')>=0||p.indexOf('伦敦')>=0)return'london';
    if(p.indexOf('york')>=0||p.indexOf('纽约')>=0)return'newyork';
    if(p.indexOf('paris')>=0||p.indexOf('巴黎')>=0)return'paris';
    if(p.indexOf('sydney')>=0||p.indexOf('悉尼')>=0)return'sydney';
    if(p.indexOf('singapore')>=0||p.indexOf('新加坡')>=0)return'singapore';
    if(p.indexOf('cape')>=0||p.indexOf('开普敦')>=0)return'capetown';
    return'guilin';
  }
  function renderScene(place){
    var key=sceneKey(place);
    $('cityScene').style.backgroundImage="url('scenes/"+key+"-scene.webp')";
    $('cityScene').classList.add('on');
  }

  /* 11. 世界地图选点 + 苹果式实时昼夜着色 */
  var mapDrawer=$('mapDrawer'),mapWrap=$('mapWrap');
  function solarAltitude(lat,lon,date){
    var rad=Math.PI/180;
    var start=Date.UTC(date.getUTCFullYear(),0,0),day=Math.floor((date-start)/86400000);
    var decl=23.44*Math.sin(rad*(360/365)*(day-81));
    var utc=date.getUTCHours()+date.getUTCMinutes()/60;
    var hourAngle=15*(utc+lon/15-12);
    var sinAlt=Math.sin(lat*rad)*Math.sin(decl*rad)+Math.cos(lat*rad)*Math.cos(decl*rad)*Math.cos(hourAngle*rad);
    return Math.asin(Math.max(-1,Math.min(1,sinAlt)))/rad;
  }
  function paintDayNight(){
    var now=new Date(),g=$('dayNightLayer');
    if(!g)return;
    var cells=[],step=10;
    for(var lat=-80;lat<80;lat+=step){
      for(var lon=-180;lon<180;lon+=step){
        var alt=solarAltitude(lat+step/2,lon+step/2,now);
        var alpha=alt<-6?0.62:alt<0?0.62*(1-(alt+6)/6)*0.7:alt<8?0.24*(1-alt/8):0;
        var x=(lon+180)*2,y=(90-lat)*2;
        cells.push('<rect x="'+x+'" y="'+y+'" width="'+(step*2+1)+'" height="'+(step*2+1)+'" fill="#040912" opacity="'+alpha.toFixed(3)+'"/>');
      }
    }
    g.innerHTML=cells.join('');
    g.setAttribute('aria-label',now.getUTCHours()+' UTC 的昼夜分布');
  }
  function openMap(){mapDrawer.hidden=false;mapDrawer.setAttribute('aria-hidden','false');requestAnimationFrame(function(){mapDrawer.classList.add('open')});paintDayNight();buildCityChips();setTimeout(function(){$('mapClose').focus()},300)}
  function closeMap(){mapDrawer.classList.remove('open');mapDrawer.setAttribute('aria-hidden','true');setTimeout(function(){mapDrawer.hidden=true},reduceMotion?0:520);$('placeBtn').focus()}
  function buildCityChips(){
    var lang=langOrder[langIndex],box=$('mapCities');box.innerHTML='';
    CITIES.forEach(function(c){
      var b=document.createElement('button');b.type='button';b.className='map-city';
      b.textContent=c[lang];b.title=lang==='zh'?c.en:c.zh;
      b.addEventListener('click',function(){setMapPoint(c.lat,c.lon,c)});
      box.appendChild(b);
    });
  }
  function updateMapMarker(lat,lon){
    var m=$('mapMarker');if(!m)return;
    m.setAttribute('cx',((lon+180)*2).toFixed(1));
    m.setAttribute('cy',((90-lat)*2).toFixed(1));
    $('mapCoord').textContent=Math.abs(lat).toFixed(2)+'°'+(lat>=0?'N':'S')+', '+Math.abs(lon).toFixed(2)+'°'+(lon>=0?'E':'W');
  }
  var mapPoint=null;
  function setMapPoint(lat,lon,city){
    mapPoint={lat:lat,lon:lon,city:city};
    updateMapMarker(lat,lon);
    if(city)placeByLang(lat,lon).then(function(pb){mapPoint.pb=pb;renderCityPreview(pb)});
    else placeByLang(lat,lon).then(function(pb){mapPoint.pb=pb;renderCityPreview(pb)});
  }
  function renderCityPreview(pb){var lang=langOrder[langIndex];$('mapCoord').textContent=(pb[lang]||'')+' · '+$('mapCoord').textContent}
  $('placeBtn').addEventListener('click',openMap);
  $('mapClose').addEventListener('click',closeMap);
  $('mapScrim').addEventListener('click',closeMap);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mapDrawer.classList.contains('open'))closeMap()});
  $('mapConfirm').addEventListener('click',function(){
    if(!mapPoint)return;
    closeMap();
    var pb=mapPoint.pb||placeByLang(mapPoint.lat,mapPoint.lon);
    if(pb.then)pb.then(function(p){currentPlace=p;loadWeather(mapPoint.lat,mapPoint.lon,p,'map')});
    else{currentPlace=pb;loadWeather(mapPoint.lat,mapPoint.lon,pb,'map')}
  });
  $('locateBtn').addEventListener('click',function(){closeMap();locate()});
  /* viewBox 缩放/平移：以用户坐标操作，点击换算用 getScreenCTM 自动适配 */
  var svgMap=$('worldMap'),vb={x:0,y:0,w:720,h:360},MINW=90,MAXW=720;
  function applyVB(){
    svgMap.setAttribute('viewBox',vb.x+' '+vb.y+' '+vb.w+' '+vb.h);
    $('mapMarker').setAttribute('r',(5*vb.w/720).toFixed(2));
    svgMap.querySelectorAll('.map-grid').forEach(function(l){l.setAttribute('stroke-width',(.5*vb.w/720).toFixed(2))});
  }
  function zoomAt(factor,cx,cy){
    var nw=Math.max(MINW,Math.min(MAXW,vb.w*factor));
    var k=nw/vb.w;
    vb.x=cx-(cx-vb.x)*k;vb.y=cy-(cy-vb.y)*k;
    vb.w=nw;vb.h=vb.h*k;
    var maxY=360-vb.h;vb.y=Math.max(0,Math.min(maxY,vb.y));
    var maxX=720-vb.w;vb.x=Math.max(0,Math.min(maxX,vb.x));
    applyVB();
  }
  function svgPoint(e){var pt=svgMap.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svgMap.getScreenCTM().inverse())}
  $('mapZoomIn').addEventListener('click',function(){zoomAt(.6,vb.x+vb.w/2,vb.y+vb.h/2)});
  $('mapZoomOut').addEventListener('click',function(){zoomAt(1/.6,vb.x+vb.w/2,vb.y+vb.h/2)});
  $('mapZoomReset').addEventListener('click',function(){vb={x:0,y:0,w:720,h:360};applyVB()});
  svgMap.addEventListener('wheel',function(e){e.preventDefault();var p=svgPoint(e);zoomAt(e.deltaY>0?1.12:.88,p.x,p.y)},{passive:false});
  var panning=false,panStart=null,moved=false;
  svgMap.addEventListener('pointerdown',function(e){panning=true;moved=false;panStart=svgPoint(e);svgMap.setPointerCapture(e.pointerId);svgMap.style.cursor='grabbing'});
  svgMap.addEventListener('pointermove',function(e){
    if(!panning)return;
    var p=svgPoint(e),dx=panStart.x-p.x,dy=panStart.y-p.y;
    if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
    vb.x+=dx;vb.y+=dy;
    vb.x=Math.max(0,Math.min(720-vb.w,vb.x));
    vb.y=Math.max(0,Math.min(360-vb.h,vb.y));
    applyVB();
  });
  svgMap.addEventListener('pointerup',function(){panning=false;svgMap.style.cursor='crosshair'});
  svgMap.addEventListener('pointercancel',function(){panning=false;svgMap.style.cursor='crosshair'});
  svgMap.addEventListener('click',function(e){
    if(moved){moved=false;return}
    var p=svgPoint(e);
    var lon=p.x/2-180,lat=90-p.y/2;
    setMapPoint(lat,lon,null);
  });
  if(window.WORLD_PATH)$('worldLand').setAttribute('d',window.WORLD_PATH);

  /* 12. 启动 */
  function boot(){
    document.body.classList.add('js-ready');
    applySquircle();applyLang();syncThemeLabel();syncTone();
    if(hasLunar){var n=new Date();render(getDay(n.getFullYear(),n.getMonth()+1,n.getDate()))}
    currentPlace={zh:'桂林',en:'Guilin',ja:'桂林',lat:SNAPSHOT.lat,lon:SNAPSHOT.lon};
    var snap=Object.assign({},SNAPSHOT,{source:'snapshot'});
    snap.place=snap.placeByLang[langOrder[langIndex]];
    renderWeather(snap);
    locate();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(applySquircle,120)});
})();
