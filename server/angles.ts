import type { MatrixCode } from '../shared/catalog.js'

export interface Voice {
  title: string
  secondary: string
  headings: [string, string, string]
  opener: string
  bridge1: string
  bridge2: string
  closer: string
  weave: string
  spoken: string
}

export interface Angle {
  slot: number
  factKeys: string[]
  scopes: string[]
  keywords: string[]
  topic: string
  imageBrief: string
  shots: Array<{ visual: string; material: string }>
  duration: number
  voice: Record<MatrixCode, Voice>
}

function voice(input: Voice): Voice {
  return input
}

export const ANGLES: Angle[] = [
  {
    slot: 1,
    factKeys: ['neck-time', 'neck-area', 'neck-hold', 'neck-stop', 'brand-room'],
    scopes: ['neck', 'brand'],
    keywords: ['颈肩推拿', '竹青堂', '按压停留'],
    topic: '会前肩紧，做一轮颈肩',
    duration: 22,
    imageBrief: '浅色布帘的单人理疗室。客人侧坐，理疗师的手落在肩井一带，能看见计时器。不要手机界面，不要二维码。光线是窗边的竹叶青和白墙。',
    shots: [
      { visual: '推开单人房门，床和圆凳入画', material: '本地素材 / 账号1 / 单人房' },
      { visual: '肩井一带对焦，手掌落下后停住', material: '本地素材 / 账号1 / 肩井' },
      { visual: '计时器从零开始，不切到别的客人', material: '本地素材 / 账号1 / 计时' },
      { visual: '手离开肩膀，客人自己坐直', material: '本地素材 / 账号1 / 起身' },
    ],
    voice: {
      xhs: voice({
        title: '颈肩推拿：会前做一轮',
        secondary: '单人房，说停就停',
        headings: ['颈肩推拿怎么开始', '手落在哪', '房间和停留'],
        opener: '会前肩紧的话，我只按店里写明的这一轮，不另加项目。',
        bridge1: '时长和部位就这几句。',
        bridge2: '停留和房间接着说。',
        closer: '做完就回工位，不办卡。',
        weave: '这轮颈肩推拿在竹青堂做，按压停留按店里的秒数。',
        spoken: '会前做一轮颈肩，说停就停。',
      }),
      channels: voice({
        title: '颈肩推拿：进房就计时',
        secondary: '镜头只留这一间',
        headings: ['颈肩推拿，进门这一条', '部位对一下', '停留不要加长'],
        opener: '视频号这条只拍一间理疗室，从进门到计时。',
        bridge1: '先把时长和部位念完。',
        bridge2: '叫停和房间写在后面。',
        closer: '片尾不留联系方式。',
        weave: '进房做的是颈肩推拿，店名竹青堂，按压停留不延长。',
        spoken: '一间房，一轮颈肩，计时开始。',
      }),
      douyin: voice({
        title: '颈肩推拿：肩井这一下',
        secondary: '开口三秒内入题',
        headings: ['颈肩推拿先看计时', '手的位置', '单人房'],
        opener: '肩紧就做店里的颈肩一轮，不喊功效。',
        bridge1: '时长和部位用原句。',
        bridge2: '停留和房间不改写。',
        closer: '手离开就结束。',
        weave: '这一下是颈肩推拿，竹青堂，按压停留照秒数。',
        spoken: '肩井这一下，按店里的时长。',
      }),
    },
  },
  {
    slot: 2,
    factKeys: ['back-time', 'back-pose', 'back-area', 'back-voice', 'contra-fever'],
    scopes: ['back', 'brand'],
    keywords: ['腰背推拿', '竹青堂', '先问禁忌'],
    topic: '久坐之后的腰背一轮',
    duration: 28,
    imageBrief: '理疗床侧面。薄枕垫在腰下，客人俯卧，脸朝床洞。不要多人同框，不要红灯促销。颜色停在白床单和竹青色布帘。',
    shots: [
      { visual: '薄枕放到腰下，再请客人俯卧', material: '本地素材 / 账号2 / 薄枕' },
      { visual: '手沿后背两侧移动，避开正中棘突', material: '本地素材 / 账号2 / 竖脊肌' },
      { visual: '客人侧脸能出声，表示力度合适', material: '本地素材 / 账号2 / 能说话' },
      { visual: '床单拉平，房间空镜收尾', material: '本地素材 / 账号2 / 空镜' },
    ],
    voice: {
      xhs: voice({
        title: '腰背推拿：先垫薄枕',
        secondary: '俯卧，不按棘突',
        headings: ['腰背推拿怎么躺', '手走哪一条', '禁忌先问'],
        opener: '久坐后的腰，我按店里的体位来，不自己加手法。',
        bridge1: '时长和垫枕用原句。',
        bridge2: '部位、力度和当天不做的情况接上。',
        closer: '起来慢一点就好。',
        weave: '这轮腰背推拿在竹青堂，进门先问禁忌。',
        spoken: '腰下垫薄枕，再开始。',
      }),
      channels: voice({
        title: '腰背推拿：床上这一轮',
        secondary: '俯卧，腰下垫着薄枕',
        headings: ['腰背推拿，床上这一条', '两侧而不是正中', '先问再按'],
        opener: '视频号只拍一张床：垫枕、俯卧、沿两侧按。',
        bridge1: '时长和体位先念。',
        bridge2: '部位、说话和禁忌放后面。',
        closer: '不做第二个人的床。',
        weave: '床上这轮腰背推拿属于竹青堂，先问禁忌再动手。',
        spoken: '一张床，一轮腰背。',
      }),
      douyin: voice({
        title: '腰背推拿：避开棘突',
        secondary: '开口就说体位',
        headings: ['腰背推拿先说怎么躺', '手不压正中', '禁忌一句'],
        opener: '腰背只按两侧，正中那条骨头不按。',
        bridge1: '时长和垫枕照抄。',
        bridge2: '力度和当天不做的情况照抄。',
        closer: '能说话就说明力度还在。',
        weave: '避开棘突的是腰背推拿，店是竹青堂，先问禁忌。',
        spoken: '不按正中，沿两侧走。',
      }),
    },
  },
  {
    slot: 3,
    factKeys: ['foot-time', 'foot-water', 'foot-area', 'brand-room'],
    scopes: ['foot', 'brand'],
    keywords: ['足部推拿', '竹青堂'],
    topic: '泡脚水温之后再按足底',
    duration: 24,
    imageBrief: '木桶在圆凳旁，水温计靠在桶边。客人一只脚泡着，另一只搭在干毛巾上。不要花瓣，不要功效字幕。背景是白墙。',
    shots: [
      { visual: '水温计靠近水面，读数停在画面里', material: '本地素材 / 账号3 / 水温' },
      { visual: '觉得烫时兑入凉水，再测一次', material: '本地素材 / 账号3 / 兑凉' },
      { visual: '擦干后按足底和踝周', material: '本地素材 / 账号3 / 足底' },
      { visual: '毛巾盖上脚面，手离开', material: '本地素材 / 账号3 / 毛巾' },
    ],
    voice: {
      xhs: voice({
        title: '足部推拿：先看水温',
        secondary: '烫了就兑凉',
        headings: ['足部推拿从泡脚开始', '按哪里', '仍是单人房'],
        opener: '足部不是一上来就按，先把水温对上。',
        bridge1: '时长和水温用原句。',
        bridge2: '部位和房间接上。',
        closer: '破皮的地方绕开。',
        weave: '这轮足部推拿在竹青堂做。',
        spoken: '先看水温，再按足底。',
      }),
      channels: voice({
        title: '足部推拿：桶边这一条',
        secondary: '水温计要入画',
        headings: ['足部推拿，桶边先测', '部位接着说', '房间不换'],
        opener: '视频号把水温计放在桶边，让数字能被看见。',
        bridge1: '时长和水温不改。',
        bridge2: '足底、踝周和房间不改。',
        closer: '测完再按。',
        weave: '桶边这轮足部推拿是竹青堂的。',
        spoken: '水温计先入画。',
      }),
      douyin: voice({
        title: '足部推拿：烫了就兑',
        secondary: '三秒内看到水温',
        headings: ['足部推拿先兑水温', '足底和踝', '单人房'],
        opener: '烫就兑凉，不硬泡。',
        bridge1: '时长和水温照原句。',
        bridge2: '部位和房间照原句。',
        closer: '擦干再按。',
        weave: '兑过水的这轮是足部推拿，竹青堂。',
        spoken: '烫了就兑凉，再按。',
      }),
    },
  },
  {
    slot: 4,
    factKeys: ['contra-fever', 'contra-preg', 'contra-disc', 'brand-cert'],
    scopes: ['brand'],
    keywords: ['推拿禁忌', '竹青堂', '先问禁忌'],
    topic: '进门先问哪些情况当天不做',
    duration: 30,
    imageBrief: '前台台卡，三行字分别是发热、孕期和病名承诺。字要能读，不要笑脸贴和折扣。台面是浅木色，墙是白的。',
    shots: [
      { visual: '台卡立在前台，三行字依次对焦', material: '本地素材 / 账号4 / 台卡' },
      { visual: '理疗师出示职业技能等级证书封面', material: '本地素材 / 账号4 / 证书' },
      { visual: '孕妇示意图只圈出肩背，腹部打叉', material: '本地素材 / 账号4 / 范围' },
      { visual: '台卡放回，空镜', material: '本地素材 / 账号4 / 前台' },
    ],
    voice: {
      xhs: voice({
        title: '推拿禁忌：进门先问',
        secondary: '三行字，不另加',
        headings: ['推拿禁忌写在台卡上', '孕期做到哪', '证书只证明在岗'],
        opener: '进门先看台卡，不符合的当天不做。',
        bridge1: '发热和孕期用原句。',
        bridge2: '病名承诺和证书接上。',
        closer: '证书编号不在这条的范围里。',
        weave: '台卡上的推拿禁忌是竹青堂的，先问禁忌再安排。',
        spoken: '进门先问，不符合就改天。',
      }),
      channels: voice({
        title: '推拿禁忌：台卡念一遍',
        secondary: '三行都要入画',
        headings: ['推拿禁忌，前台这一条', '孕期范围', '证书放在哪'],
        opener: '视频号把台卡三行都读出来，不跳行。',
        bridge1: '当天不做和孕期先读。',
        bridge2: '病名和证书后读。',
        closer: '读完就停。',
        weave: '念完的推拿禁忌属于竹青堂，先问禁忌是顺序。',
        spoken: '台卡三行，一行不漏。',
      }),
      douyin: voice({
        title: '推拿禁忌：这三行',
        secondary: '开口就念台卡',
        headings: ['推拿禁忌先念当天不做', '孕期只留肩背', '证书不代替说明'],
        opener: '三行禁忌，念完不再加。',
        bridge1: '发热和孕期照抄。',
        bridge2: '病名和证书照抄。',
        closer: '不符合就不要进房。',
        weave: '这三行推拿禁忌挂在竹青堂，先问禁忌。',
        spoken: '先问这三行，再决定做不做。',
      }),
    },
  },
  {
    slot: 5,
    factKeys: ['neck-time', 'neck-hold', 'neck-stop', 'brand-book'],
    scopes: ['neck', 'brand'],
    keywords: ['下班肩颈', '竹青堂', '颈肩推拿'],
    topic: '下班后来做颈肩，赶上最晚开场',
    duration: 20,
    imageBrief: '门口的营业时间牌：21:00 打烊，20:00 后不再开始新的一轮。客人拎着包进门。不要夜店灯，墙面保持白和竹青。',
    shots: [
      { visual: '时间牌对焦，20:00 那一行停住', material: '本地素材 / 账号5 / 时间牌' },
      { visual: '客人把包放在柜上，进单人房', material: '本地素材 / 账号5 / 进门' },
      { visual: '肩上按压，计时不超过一轮', material: '本地素材 / 账号5 / 肩部' },
      { visual: '打烊前的门厅空镜', material: '本地素材 / 账号5 / 门厅' },
    ],
    voice: {
      xhs: voice({
        title: '下班肩颈：赶上最晚一轮',
        secondary: '过了 20:00 不新开',
        headings: ['下班肩颈看时间牌', '停留和叫停', '预约怎么写'],
        opener: '下班若还赶得上最晚开场，就做颈肩这一轮。',
        bridge1: '时长和停留用原句。',
        bridge2: '叫停和营业时间接上。',
        closer: '赶不上就改约。',
        weave: '这班下班肩颈到竹青堂，做的是颈肩推拿。',
        spoken: '看时间牌，赶上再进房。',
      }),
      channels: voice({
        title: '下班肩颈：时间牌在门口',
        secondary: '先拍时间，再拍肩',
        headings: ['下班肩颈，门口这一条', '秒数不要加', '打烊时间'],
        opener: '视频号从门口时间牌起幅，再进房。',
        bridge1: '颈肩时长和停留先说。',
        bridge2: '叫停和预约后说。',
        closer: '片尾不催办卡。',
        weave: '门口写给下班肩颈的店是竹青堂，项目是颈肩推拿。',
        spoken: '时间牌先入画。',
      }),
      douyin: voice({
        title: '下班肩颈：20 点后不新开',
        secondary: '开口就报时',
        headings: ['下班肩颈先看 20 点', '一轮多久', '说停就停'],
        opener: '过了最晚开场就不新开一轮。',
        bridge1: '时长和停留照原句。',
        bridge2: '叫停和营业时间照原句。',
        closer: '改约，不硬加。',
        weave: '报时这条是下班肩颈，竹青堂的颈肩推拿。',
        spoken: '20 点后不新开。',
      }),
    },
  },
  {
    slot: 6,
    factKeys: ['neck-hold', 'neck-area', 'neck-stop', 'brand-cert'],
    scopes: ['neck', 'brand'],
    keywords: ['颈肩推拿', '按压停留'],
    topic: '单点停留不超过 8 秒',
    duration: 26,
    imageBrief: '特写计时到 8 秒就移开的手。背景虚化，只留肩线和白床单。不要疼痛表情特写，不要前后对比字幕。',
    shots: [
      { visual: '手掌落到肩井，旁边有秒表', material: '本地素材 / 账号6 / 落下' },
      { visual: '秒表走到 8 秒，手移开', material: '本地素材 / 账号6 / 八秒' },
      { visual: '换到斜方肌另一点，再次计时', material: '本地素材 / 账号6 / 换点' },
      { visual: '客人摇头示意停，手立刻离开', material: '本地素材 / 账号6 / 叫停' },
    ],
    voice: {
      xhs: voice({
        title: '颈肩推拿：停留看秒表',
        secondary: '到点就换地方',
        headings: ['颈肩推拿怎么计秒', '按哪一带', '证书只说明在岗'],
        opener: '单点不按住不放，秒表到了就换。',
        bridge1: '停留和部位用原句。',
        bridge2: '叫停和证书接上。',
        closer: '疼了就说。',
        weave: '秒表这条讲的是颈肩推拿的按压停留。',
        spoken: '八秒到了就换点。',
      }),
      channels: voice({
        title: '颈肩推拿：八秒换点',
        secondary: '秒表必须入画',
        headings: ['颈肩推拿，秒表这一条', '部位再确认', '叫停优先'],
        opener: '视频号让秒表和手同时在画面里。',
        bridge1: '停留秒数和部位先出。',
        bridge2: '叫停和证书后出。',
        closer: '不比谁按得更久。',
        weave: '八秒换点是颈肩推拿的按压停留。',
        spoken: '手和秒表一起入画。',
      }),
      douyin: voice({
        title: '颈肩推拿：到八秒就走',
        secondary: '第一句就报秒数',
        headings: ['颈肩推拿开口报秒', '肩井和斜方肌', '说停的优先级'],
        opener: '八秒一到，手就离开这个点。',
        bridge1: '停留和部位照抄。',
        bridge2: '叫停和证书照抄。',
        closer: '不延长。',
        weave: '报秒的是颈肩推拿，规则叫按压停留。',
        spoken: '八秒，换下一个点。',
      }),
    },
  },
  {
    slot: 7,
    factKeys: ['brand-born', 'brand-book', 'brand-room', 'brand-cert'],
    scopes: ['brand'],
    keywords: ['竹青堂推拿', '竹青堂'],
    topic: '预约、房间和开业年份',
    duration: 26,
    imageBrief: '门头「竹青堂」三个字，下面是拱墅的门牌。不要加上别的城市，不要折扣条。白天自然光。',
    shots: [
      { visual: '门头三个字对焦', material: '本地素材 / 账号7 / 门头' },
      { visual: '预约本翻到当天，姓名做模糊处理', material: '本地素材 / 账号7 / 预约本' },
      { visual: '单人房空镜，只有一张床', material: '本地素材 / 账号7 / 单人床' },
      { visual: '证书挂在前台侧墙', material: '本地素材 / 账号7 / 墙面' },
    ],
    voice: {
      xhs: voice({
        title: '竹青堂推拿：先看预约',
        secondary: '一室一人',
        headings: ['竹青堂推拿从哪一年说起', '最晚何时开始', '房间和证书'],
        opener: '写这家店，只写开业、预约、房间和证书。',
        bridge1: '年份和营业时间用原句。',
        bridge2: '房间和证书接上。',
        closer: '不把别的城市写进来。',
        weave: '预约这条是竹青堂推拿，店名就是竹青堂。',
        spoken: '先看有没有预约。',
      }),
      channels: voice({
        title: '竹青堂推拿：门头和房间',
        secondary: '只拍这一家',
        headings: ['竹青堂推拿，门头这一条', '时间牌', '一室一人'],
        opener: '视频号从门头进到空着的单人房。',
        bridge1: '开业和预约先说。',
        bridge2: '房间和证书后说。',
        closer: '不切到别的店。',
        weave: '门头上的竹青堂推拿，三个字是竹青堂。',
        spoken: '门头进门，一间房。',
      }),
      douyin: voice({
        title: '竹青堂推拿：到店看时间',
        secondary: '开口报店名',
        headings: ['竹青堂推拿先报年份', '最晚开场', '证书在前台'],
        opener: '到店先看还能不能开始新的一轮。',
        bridge1: '开业和营业时间照抄。',
        bridge2: '房间和证书照抄。',
        closer: '过点就改期。',
        weave: '报店名的是竹青堂推拿，招牌写竹青堂。',
        spoken: '到店看时间，过点不新开。',
      }),
    },
  },
  {
    slot: 8,
    factKeys: ['foot-area', 'foot-water', 'foot-time', 'contra-fever'],
    scopes: ['foot', 'brand'],
    keywords: ['足部推拿', '先问禁忌'],
    topic: '破皮和水疱不按，发热当天不做',
    duration: 24,
    imageBrief: '足底特写，水疱处用干棉片盖住并绕开。不要血腥，不要前后对比。毛巾是浅灰，桶是原木色。',
    shots: [
      { visual: '问清今天有没有发热，再请客人坐下', material: '本地素材 / 账号8 / 询问' },
      { visual: '水疱处盖上棉片，手绕开', material: '本地素材 / 账号8 / 绕开' },
      { visual: '只按完好的足底和踝周', material: '本地素材 / 账号8 / 完好皮肤' },
      { visual: '水温计再入画一次', material: '本地素材 / 账号8 / 复测' },
    ],
    voice: {
      xhs: voice({
        title: '足部推拿：破皮就绕开',
        secondary: '发热当天不做',
        headings: ['足部推拿先看皮肤', '水温仍要测', '禁忌放在前面'],
        opener: '足部开始前先看皮肤，破的地方不按。',
        bridge1: '部位和水温用原句。',
        bridge2: '时长和发热的情况接上。',
        closer: '盖上棉片就绕开。',
        weave: '绕开破皮的是足部推拿，顺序是先问禁忌。',
        spoken: '破皮绕开，发热不做。',
      }),
      channels: voice({
        title: '足部推拿：先看脚',
        secondary: '棉片盖住再绕开',
        headings: ['足部推拿，看脚这一条', '水温复测', '当天不做的情况'],
        opener: '视频号先给脚，再给水温计。',
        bridge1: '部位和水温不改。',
        bridge2: '时长和发热不改。',
        closer: '不拍伤口细节。',
        weave: '看脚这条是足部推拿，先问禁忌写在流程里。',
        spoken: '先看脚，再决定按哪里。',
      }),
      douyin: voice({
        title: '足部推拿：水疱不按',
        secondary: '开口就说绕开',
        headings: ['足部推拿先排除水疱', '水温一句', '发热不做'],
        opener: '有水疱就盖住，手不要上去。',
        bridge1: '部位和水温照抄。',
        bridge2: '时长和发热照抄。',
        closer: '只按完好的皮肤。',
        weave: '水疱不按，这是足部推拿的先问禁忌。',
        spoken: '水疱盖住，手绕开。',
      }),
    },
  },
  {
    slot: 9,
    factKeys: ['brand-born', 'brand-cert', 'brand-room', 'contra-preg'],
    scopes: ['brand'],
    keywords: ['杭州推拿', '竹青堂'],
    topic: '店在杭州拱墅，不把城市写错',
    duration: 32,
    imageBrief: '地图只标杭州拱墅一个点。旁边是单人房的门。不要再标第二座城市。纸是白的，标记用竹青。',
    shots: [
      { visual: '地图上只有拱墅一个标记', material: '本地素材 / 账号9 / 地图' },
      { visual: '门牌与门头同框', material: '本地素材 / 账号9 / 门牌' },
      { visual: '证书与单人房门同框', material: '本地素材 / 账号9 / 门与证书' },
      { visual: '肩背范围示意图，腹部打叉', material: '本地素材 / 账号9 / 孕期范围' },
    ],
    voice: {
      xhs: voice({
        title: '杭州推拿：只标拱墅',
        secondary: '不写第二座城',
        headings: ['杭州推拿看哪一个点', '证书和房间', '孕期做到肩背'],
        opener: '说这家店的城市，只说杭州拱墅。',
        bridge1: '开业年份用原句。',
        bridge2: '证书、房间和孕期接上。',
        closer: '地图上不再加别的点。',
        weave: '地图上这个点是杭州推拿，店名竹青堂。',
        spoken: '只标拱墅，不标第二座城。',
      }),
      channels: voice({
        title: '杭州推拿：门牌入画',
        secondary: '城市只出现一次',
        headings: ['杭州推拿，门牌这一条', '谁在岗', '孕期范围'],
        opener: '视频号让门牌和门头同时被看见。',
        bridge1: '开业地点先读。',
        bridge2: '证书、房间和孕期后读。',
        closer: '不切外地分店，因为没有。',
        weave: '门牌这条讲杭州推拿，招牌是竹青堂。',
        spoken: '门牌入画，城市只有一个。',
      }),
      douyin: voice({
        title: '杭州推拿：拱墅这一家',
        secondary: '开口就说城市',
        headings: ['杭州推拿先说拱墅', '一室一人', '孕期不做到腰骶'],
        opener: '就这一家，在杭州拱墅。',
        bridge1: '开业原句照抄。',
        bridge2: '证书、房间和孕期照抄。',
        closer: '不编分店。',
        weave: '开口这家是杭州推拿，名字叫竹青堂。',
        spoken: '杭州拱墅，就这一家。',
      }),
    },
  },
  {
    slot: 10,
    factKeys: ['back-time', 'back-pose', 'back-voice', 'brand-book'],
    scopes: ['back', 'brand'],
    keywords: ['腰背推拿', '竹青堂'],
    topic: '家里不自己重按，到店按说明做',
    duration: 34,
    imageBrief: '家里的椅子旁边不放按摩工具。下一条镜头切到店里的薄枕和理疗床。不要演示自行重压。画面以白和木色为主。',
    shots: [
      { visual: '家里的椅子空镜，旁边没有工具', material: '本地素材 / 账号10 / 家里' },
      { visual: '店内薄枕放到腰下', material: '本地素材 / 账号10 / 到店垫枕' },
      { visual: '客人俯卧并能出声', material: '本地素材 / 账号10 / 力度' },
      { visual: '时间牌提醒最晚开场', material: '本地素材 / 账号10 / 时间牌' },
    ],
    voice: {
      xhs: voice({
        title: '腰背推拿：到店再按',
        secondary: '家里不自己重压',
        headings: ['腰背推拿为什么到店', '体位和力度', '时间看门口'],
        opener: '家里不自己重压，腰背按店里的说明做。',
        bridge1: '时长和垫枕用原句。',
        bridge2: '力度和预约接上。',
        closer: '做完就走，不加项目。',
        weave: '到店这轮腰背推拿在竹青堂。',
        spoken: '到店再按，家里不重压。',
      }),
      channels: voice({
        title: '腰背推拿：从家里切到床',
        secondary: '两处场景分开',
        headings: ['腰背推拿，家里不拍手法', '床上怎么躺', '最晚开场'],
        opener: '视频号先给家里的空椅子，再切到店里的床。',
        bridge1: '时长和体位在店里说。',
        bridge2: '力度和营业时间在店里说。',
        closer: '家里那段不示范手法。',
        weave: '切到床上的腰背推拿是竹青堂的。',
        spoken: '家里不示范，到店再按。',
      }),
      douyin: voice({
        title: '腰背推拿：别在家重压',
        secondary: '开口就劝到店',
        headings: ['腰背推拿先说别在家重压', '垫枕和说话', '预约时间'],
        opener: '别在家自己重压。',
        bridge1: '时长和力度以到店说明为准。',
        bridge2: '体位和营业时间用原句。',
        closer: '床边放着就行。',
        weave: '这句话是为了腰背推拿，店在竹青堂。',
        spoken: '别在家重压，到店按说明。',
      }),
    },
  },
]

const PLATFORMS: MatrixCode[] = ['xhs', 'channels', 'douyin']

for (const angle of ANGLES) {
  if (angle.slot < 1 || angle.slot > 10) throw new Error(`账号槽位不对：${angle.slot}`)
  if (angle.shots.length < 4) throw new Error(`镜头不足：账号 ${angle.slot}`)
  for (const code of PLATFORMS) {
    const item = angle.voice[code]
    if (!item.title.startsWith(angle.keywords[0])) {
      throw new Error(`标题未以关键词开头：账号 ${angle.slot} ${code}`)
    }
    if (!item.headings[0].includes(angle.keywords[0])) {
      throw new Error(`小标题缺少关键词：账号 ${angle.slot} ${code}`)
    }
    for (const keyword of angle.keywords) {
      if (!item.weave.includes(keyword)) throw new Error(`收束句缺少 ${keyword}：账号 ${angle.slot} ${code}`)
    }
    const duration = angle.duration + (code === 'channels' ? 4 : code === 'douyin' ? 8 : 0)
    if (duration < 15 || duration > 60) throw new Error(`时长越界：账号 ${angle.slot} ${code}`)
  }
}
