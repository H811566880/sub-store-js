/*
 * 更新日期：2026-12-12
 * 用法：Sub-Store 脚本操作添加
 * rename.js 以下是此脚本支持的参数，必须以 # 为开头多个参数使用"&"连接，参考上述地址为例使用参数。 禁用缓存url#noCache
 *
 *** 本次修改（相对原版）
 * 1) 按现有排序：保持订阅原有顺序，同地区内把「家宽 / ISP」提前到该地区首次出现的位置
 * 2) 统一命名：保持原字段顺序(国旗 地区 ISP 协议…)，各字段用「-」分隔，但国旗与地区之间用空格；【中文地区版】默认中文，新加坡显示为「狮城」：🇭🇰 香港-ISP-TROJAN-01
 * 3) 包含协议：把节点协议（vmess/vless/trojan/ss/ssr/hysteria2/tuic/socks5/http...）写进名称
 * 4) 加国旗：默认开启国旗；如需关闭用 noflag 或 flag=off
 * 5) 家宽/ISP 优先：同一地区内，含「家宽」或「ISP」的节点排在该地区第一个，并在名字里统一显示为 ISP
 *
 *** 主要参数
 * [in=] 自动判断机场节点名类型 优先级 zh(中文) -> flag(国旗) -> quan(英文全称) -> en(英文简写)
 * 如果不准的情况, 可以加参数指定:
 *
 * [nm]    保留没有匹配到的节点
 * [in=zh] 或in=cn识别中文
 * [in=en] 或in=us 识别英文缩写
 * [in=flag] 或in=gq 识别国旗 如果加参数 in=flag 则识别国旗 脚本操作前面不要添加国旗操作 否则移除国旗后面脚本识别不到
 * [in=quan] 识别英文全称

 *
 * [out=]   输出节点名可选参数: (cn或zh ，us或en ，gq或flag ，quan) 对应：(中文，英文缩写 ，国旗 ，英文全称) 【中文版】默认中文(新加坡=狮城)；例如 [out=us] 输出英文缩写、[out=quan] 英文全称
 *** 分隔符参数
 *
 * [fgf=]   各字段分隔符，默认为「-」；
 * [sn=]    设置国家与序号之间的分隔符，默认为「-」；
 * 序号参数
 * [one]    清理只有一个节点的地区的01
 * [flag]   给节点前面加国旗（本版默认已开启，可省略）
 * [noflag] 关闭国旗（等价 flag=off）
 *
 *** 协议参数
 * [proto]  在名称中包含协议（本版默认已开启，可省略）
 * [noproto] 关闭协议显示（等价 proto=off）
 * [isp]    在名称里显示 ISP 标签（本版默认已开启；家宽 / ISP 都统一显示为 ISP，可省略）
 * [noisp]  关闭 ISP 标签显示（等价 isp=off；只影响显示，不影响排序）
 *
 *** 前缀参数
 * [name=]  节点添加机场名称前缀；
 * [nf]     把 name= 的前缀值放在最前面
 * [country=] 手动指定节点的国家/地区前缀，跳过自动判断；支持国家代码(us,jp,hk,cf等)或中文名(美国,日本,香港,Cloudflare等)
 *** 保留参数
 * [blkey=iplc+gpt+NF+IPLC] 用+号添加多个关键词 保留节点名的自定义字段 需要区分大小写!
 * 如果需要修改 保留的关键词 替换成别的 可以用 > 分割 例如 [#blkey=GPT>新名字+其他关键词] 这将把【GPT】替换成【新名字】
 * 例如      https://raw.githubusercontent.com/Keywos/rule/main/rename.js#flag&blkey=GPT>新名字+NF
 * [blgd]   保留: 家宽 IPLC ˣ² 等
 * [bl]     正则匹配保留 [0.1x, x0.2, 6x ,3倍]等标识
 * [nx]     保留1倍率与不显示倍率的
 * [blnx]   只保留高倍率
 * [clear]  清理乱名
 * [blpx]   如果用了上面的bl参数,对保留标识后的名称分组排序,如果没用上面的bl参数单独使用blpx则不起任何作用
 * [speed]  保留下载速度信息 如 3.4MB, 8.2MB 等
 * [blockquic] blockquic=on 阻止; blockquic=off 不阻止
 */

// const inArg = {'blkey':'iplc+GPT>GPTnewName+NF+IPLC', 'flag':true };
const inArg = $arguments; // console.log(inArg)
const nx = inArg.nx || false,
  bl = inArg.bl || false,
  nf = inArg.nf || false,
  key = inArg.key || false,
  blgd = inArg.blgd || false,
  blpx = inArg.blpx || false,
  blnx = inArg.blnx || false,
  numone = inArg.one || false,
  debug = inArg.debug || false,
  clear = inArg.clear || false,
  nm = inArg.nm || false,
  speed = inArg.speed || false;

// —— 国旗默认开启，可用 noflag / flag=off 关闭 ——
const addflag =
  !(
    inArg.noflag !== undefined ||
    inArg.nof !== undefined ||
    inArg.flag === false ||
    inArg.flag === "false" ||
    inArg.flag === "off"
  );

// —— 协议默认开启，可用 noproto / proto=off 关闭 ——
const addproto =
  !(
    inArg.noproto !== undefined ||
    inArg.nop !== undefined ||
    inArg.proto === false ||
    inArg.proto === "false" ||
    inArg.proto === "off"
  );

// —— 在名字里显示「家宽 / ISP」标签：默认开启，可用 noisp / isp=off 关闭 ——
const showIsp =
  !(
    inArg.noisp !== undefined ||
    inArg.isp === false ||
    inArg.isp === "false" ||
    inArg.isp === "off"
  );

const FGF = inArg.fgf == undefined ? "-" : decodeURI(inArg.fgf),
  XHFGF = inArg.sn == undefined ? "-" : decodeURI(inArg.sn),
  FNAME = inArg.name == undefined ? "" : decodeURI(inArg.name),
  BLKEY = inArg.blkey == undefined ? "" : decodeURI(inArg.blkey),
  blockquic = inArg.blockquic == undefined ? "" : decodeURI(inArg.blockquic),
  COUNTRY = inArg.country == undefined ? "" : decodeURI(inArg.country),
  nameMap = {
    cn: "cn",
    zh: "cn",
    us: "us",
    en: "us",
    quan: "quan",
    gq: "gq",
    flag: "gq",
  },
  inname = nameMap[inArg.in] || "",
  outputName = nameMap[inArg.out] || "cn";
// prettier-ignore
const FG = ['🇭🇰','🇲🇴','🇹🇼','🇯🇵','🇰🇷','🇸🇬','🇺🇸','🇬🇧','🇫🇷','🇩🇪','🇦🇺','🇦🇪','🇦🇫','🇦🇱','🇩🇿','🇦🇴','🇦🇷','🇦🇲','🇦🇹','🇦🇿','🇧🇭','🇧🇩','🇧🇾','🇧🇪','🇧🇿','🇧🇯','🇧🇹','🇧🇴','🇧🇦','🇧🇼','🇧🇷','🇻🇬','🇧🇳','🇧🇬','🇧🇫','🇧🇮','🇰🇭','🇨🇲','🇨🇦','🇨🇻','🇰🇾','🇨🇫','🇹🇩','🇨🇱','🇨🇴','🇰🇲','🇨🇬','🇨🇩','🇨🇷','🇭🇷','🇨🇾','🇨🇿','🇩🇰','🇩🇯','🇩🇴','🇪🇨','🇪🇬','🇸🇻','🇬🇶','🇪🇷','🇪🇪','🇪🇹','🇫🇯','🇫🇮','🇬🇦','🇬🇲','🇬🇪','🇬🇭','🇬🇷','🇬🇱','🇬🇹','🇬🇳','🇬🇾','🇭🇹','🇭🇳','🇭🇺','🇮🇸','🇮🇳','🇮🇩','🇮🇷','🇮🇶','🇮🇪','🇮🇲','🇮🇱','🇮🇹','🇨🇮','🇯🇲','🇯🇴','🇰🇿','🇰🇪','🇰🇼','🇰🇬','🇱🇦','🇱🇻','🇱🇧','🇱🇸','🇱🇷','🇱🇾','🇱🇹','🇱🇺','🇲🇰','🇲🇬','🇲🇼','🇲🇾','🇲🇻','🇲🇱','🇲🇹','🇲🇷','🇲🇺','🇲🇽','🇲🇩','🇲🇨','🇲🇳','🇲🇪','🇲🇦','🇲🇿','🇲🇲','🇳🇦','🇳🇵','🇳🇱','🇳🇿','🇳🇮','🇳🇪','🇳🇬','🇰🇵','🇳🇴','🇴🇲','🇵🇰','🇵🇦','🇵🇾','🇵🇪','🇵🇭','🇵🇹','🇵🇷','🇶🇦','🇷🇴','🇷🇺','🇷🇼','🇸🇲','🇸🇦','🇸🇳','🇷🇸','🇸🇱','🇸🇰','🇸🇮','🇸🇴','🇿🇦','🇪🇸','🇱🇰','🇸🇩','🇸🇷','🇸🇿','🇸🇪','🇨🇭','🇸🇾','🇹🇯','🇹🇿','🇹🇭','🇹🇬','🇹🇴','🇹🇹','🇹🇳','🇹🇷','🇹🇲','🇻🇮','🇺🇬','🇺🇦','🇺🇾','🇺🇿','🇻🇪','🇻🇳','🇾🇪','🇿🇲','🇿🇼','🇦🇩','🇷🇪','🇵🇱','🇬🇺','🇻🇦','🇱🇮','🇨🇼','🇸🇨','🇦🇶','🇬🇮','🇨🇺','🇫🇴','🇦🇽','🇧🇲','🇹🇱','☁️']
// prettier-ignore
const EN = ['HK','MO','TW','JP','KR','SG','US','GB','FR','DE','AU','AE','AF','AL','DZ','AO','AR','AM','AT','AZ','BH','BD','BY','BE','BZ','BJ','BT','BO','BA','BW','BR','VG','BN','BG','BF','BI','KH','CM','CA','CV','KY','CAR','TD','CL','CO','KM','CG','CD','CR','HR','CY','CZ','DK','DJ','DO','EC','EG','SV','GQ','ER','EE','ET','FJ','FI','GA','GM','GE','GH','GR','GL','GT','GN','GY','HT','HN','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','CI','JM','JO','KZ','KE','KW','KG','LA','LV','LB','LS','LR','LY','LT','LU','MK','MG','MW','MY','MV','ML','MT','MR','MU','MX','MD','MC','MN','ME','MA','MZ','MM','NA','NP','NL','NZ','NI','NE','NG','KP','NO','OM','PK','PA','PY','PE','PH','PT','PR','QA','RO','RU','RW','SM','SA','SN','RS','SL','SK','SI','SO','ZA','ES','LK','SD','SR','SZ','SE','CH','SY','TJ','TZ','TH','TG','TO','TT','TN','TR','TM','VI','UG','UA','UY','UZ','VE','VN','YE','ZM','ZW','AD','RE','PL','GU','VA','LI','CW','SC','AQ','GI','CU','FO','AX','BM','TL','CF'];
// prettier-ignore
const ZH = ['香港','澳门','台湾','日本','韩国','新加坡','美国','英国','法国','德国','澳大利亚','阿联酋','阿富汗','阿尔巴尼亚','阿尔及利亚','安哥拉','阿根廷','亚美尼亚','奥地利','阿塞拜疆','巴林','孟加拉国','白俄罗斯','比利时','伯利兹','贝宁','不丹','玻利维亚','波斯尼亚和黑塞哥维那','博茨瓦纳','巴西','英属维京群岛','文莱','保加利亚','布基纳法索','布隆迪','柬埔寨','喀麦隆','加拿大','佛得角','开曼群岛','中非共和国','乍得','智利','哥伦比亚','科摩罗','刚果(布)','刚果(金)','哥斯达黎加','克罗地亚','塞浦路斯','捷克','丹麦','吉布提','多米尼加共和国','厄瓜多尔','埃及','萨尔瓦多','赤道几内亚','厄立特里亚','爱沙尼亚','埃塞俄比亚','斐济','芬兰','加蓬','冈比亚','格鲁吉亚','加纳','希腊','格陵兰','危地马拉','几内亚','圭亚那','海地','洪都拉斯','匈牙利','冰岛','印度','印尼','伊朗','伊拉克','爱尔兰','马恩岛','以色列','意大利','科特迪瓦','牙买加','约旦','哈萨克斯坦','肯尼亚','科威特','吉尔吉斯斯坦','老挝','拉脱维亚','黎巴嫩','莱索托','利比里亚','利比亚','立陶宛','卢森堡','马其顿','马达加斯加','马拉维','马来','马尔代夫','马里','马耳他','毛利塔尼亚','毛里求斯','墨西哥','摩尔多瓦','摩纳哥','蒙古','黑山共和国','摩洛哥','莫桑比克','缅甸','纳米比亚','尼泊尔','荷兰','新西兰','尼加拉瓜','尼日尔','尼日利亚','朝鲜','挪威','阿曼','巴基斯坦','巴拿马','巴拉圭','秘鲁','菲律宾','葡萄牙','波多黎各','卡塔尔','罗马尼亚','俄罗斯','卢旺达','圣马力诺','沙特阿拉伯','塞内加尔','塞尔维亚','塞拉利昂','斯洛伐克','斯洛文尼亚','索马里','南非','西班牙','斯里兰卡','苏丹','苏里南','斯威士兰','瑞典','瑞士','叙利亚','塔吉克斯坦','坦桑尼亚','泰国','多哥','汤加','特立尼达和多巴哥','突尼斯','土耳其','土库曼斯坦','美属维尔京群岛','乌干达','乌克兰','乌拉圭','乌兹别克斯坦','委内瑞拉','越南','也门','赞比亚','津巴布韦','安道尔','留尼汪','波兰','关岛','梵蒂冈','列支敦士登','库拉索','塞舌尔','南极','直布罗陀','古巴','法罗群岛','奥兰群岛','百慕达','东帝汶','Cloudflare'];
// prettier-ignore
const QC = ['Hong Kong','Macao','Taiwan','Japan','Korea','Singapore','United States','United Kingdom','France','Germany','Australia','Dubai','Afghanistan','Albania','Algeria','Angola','Argentina','Armenia','Austria','Azerbaijan','Bahrain','Bangladesh','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','British Virgin Islands','Brunei','Bulgaria','Burkina-faso','Burundi','Cambodia','Cameroon','Canada','CapeVerde','CaymanIslands','Central African Republic','Chad','Chile','Colombia','Comoros','Congo-Brazzaville','Congo-Kinshasa','CostaRica','Croatia','Cyprus','Czech Republic','Denmark','Djibouti','Dominican Republic','Ecuador','Egypt','EISalvador','Equatorial Guinea','Eritrea','Estonia','Ethiopia','Fiji','Finland','Gabon','Gambia','Georgia','Ghana','Greece','Greenland','Guatemala','Guinea','Guyana','Haiti','Honduras','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Isle of Man','Israel','Italy','Ivory Coast','Jamaica','Jordan','Kazakstan','Kenya','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Lithuania','Luxembourg','Macedonia','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Mauritania','Mauritius','Mexico','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar(Burma)','Namibia','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','NorthKorea','Norway','Oman','Pakistan','Panama','Paraguay','Peru','Philippines','Portugal','PuertoRico','Qatar','Romania','Russia','Rwanda','SanMarino','SaudiArabia','Senegal','Serbia','SierraLeone','Slovakia','Slovenia','Somalia','SouthAfrica','Spain','SriLanka','Sudan','Suriname','Swaziland','Sweden','Switzerland','Syria','Tajikstan','Tanzania','Thailand','Togo','Tonga','TrinidadandTobago','Tunisia','Turkey','Turkmenistan','U.S.Virgin Islands','Uganda','Ukraine','Uruguay','Uzbekistan','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe','Andorra','Reunion','Poland','Guam','Vatican','Liechtensteins','Curacao','Seychelles','Antarctica','Gibraltar','Cuba','Faroe Islands','Ahvenanmaa','Bermuda','Timor-Leste','Cloudflare'];
const specialRegex = [
  /(\d\.)?\d+×/,
  /IPLC|IEPL|Kern|Edge|Pro|Std|Exp|Biz|Fam|Game|Buy|Zx|LB|Game/,
];
const nameclear =
  /(套餐|到期|有效|剩余|版本|已用|过期|失联|测试|官方|网址|备用|群|TEST|客服|网站|获取|订阅|流量|机场|下次|官址|联系|邮箱|工单|学术|USE|USED|TOTAL|EXPIRE|EMAIL)/i;
// 家宽 / ISP 优先标记：命中则同地区内排第一
const priorityRe = /家宽|住宅|(?:\bISP\b)|residential/i;
// prettier-ignore
const regexArray=[/ˣ²/, /ˣ³/, /ˣ⁴/, /ˣ⁵/, /ˣ⁶/, /ˣ⁷/, /ˣ⁸/, /ˣ⁹/, /ˣ¹⁰/, /ˣ²⁰/, /ˣ³⁰/, /ˣ⁴⁰/, /ˣ⁵⁰/, /IPLC/i, /IEPL/i, /核心/, /边缘/, /高级/, /标准/, /实验/, /商宽/, /家宽/, /游戏|game/i, /购物/, /专线/, /LB/, /cloudflare/i, /\budp\b/i, /\bgpt\b/i,/udpn\b/, /\d+(\.\d+)?\s*(MB\/s|GB\/s|MB|GB|Mbps|Gbps|mb\/s|gb\/s|mb|gb|mbps|gbps)(?!\w)/i];
// prettier-ignore
const valueArray= [ "2×","3×","4×","5×","6×","7×","8×","9×","10×","20×","30×","40×","50×","IPLC","IEPL","Kern","Edge","Pro","Std","Exp","Biz","Fam","Game","Buy","Zx","LB","CF","UDP","GPT","UDPN","SPEED"];
const nameblnx = /(高倍|(?!1)2+(x|倍)|ˣ²|ˣ³|ˣ⁴|ˣ⁵|ˣ¹⁰)/i;
const namenx = /(高倍|(?!1)(0\.|\d)+(x|倍)|ˣ²|ˣ³|ˣ⁴|ˣ⁵|ˣ¹⁰)/i;
const keya =
  /港|Hong|HK|新加坡|SG|Singapore|日本|Japan|JP|美国|United States|US|韩|土耳其|TR|Turkey|Korea|KR|🇸🇬|🇭🇰|🇯🇵|🇺🇸|🇰🇷|🇹🇷/i;
const keyb =
  /(((1|2|3|4)\d)|(香港|Hong|HK) 0[5-9]|((新加坡|SG|Singapore|日本|Japan|JP|美国|United States|US|韩|土耳其|TR|Turkey|Korea|KR) 0[3-9]))/i;
const rurekey = {
  GB: /UK/g,
  "B-G-P": /BGP/g,
  "Russia Moscow": /Moscow/g,
  "Korea Chuncheon": /Chuncheon|Seoul/g,
  "Hong Kong": /Hongkong|HONG KONG/gi,
  "United Kingdom London": /London|Great Britain/g,
  "Dubai United Arab Emirates": /United Arab Emirates/g,
  "Taiwan TW 台湾 🇹🇼": /(台|Tai\s?wan|TW).*?🇨🇳|🇨🇳.*?(台|Tai\s?wan|TW)/g,
  "United States": /USA|Los Angeles|San Jose|Silicon Valley|Michigan/g,
  澳大利亚: /澳洲|墨尔本|悉尼|土澳|(深|沪|呼|京|广|杭)澳/g,
  德国: /(深|沪|呼|京|广|杭)德(?!.*(I|线))|法兰克福|滬德/g,
  香港: /(深|沪|呼|京|广|杭)港(?!.*(I|线))/g,
  日本: /(深|沪|呼|京|广|杭|中|辽)日(?!.*(I|线))|东京|大坂/g,
  新加坡: /狮城|(深|沪|呼|京|广|杭)新/g,
  美国: /(深|沪|呼|京|广|杭)美|波特兰|芝加哥|哥伦布|纽约|硅谷|俄勒冈|西雅图|芝加哥/g,
  波斯尼亚和黑塞哥维那: /波黑共和国/g,
  印尼: /印度尼西亚|雅加达/g,
  印度: /孟买/g,
  阿联酋: /迪拜|阿拉伯联合酋长国/g,
  孟加拉国: /孟加拉/g,
  捷克: /捷克共和国/g,
  台湾: /新台|新北|台(?!.*线)/g,
  Taiwan: /Taipei/g,
  韩国: /春川|韩|首尔/g,
  Japan: /Tokyo|Osaka/g,
  英国: /伦敦/g,
  India: /Mumbai/g,
  Germany: /Frankfurt/g,
  Switzerland: /Zurich/g,
  俄罗斯: /莫斯科/g,
  土耳其: /伊斯坦布尔/g,
  泰国: /泰國|曼谷/g,
  法国: /巴黎/g,
  G: /\d\s?GB/gi,
  Esnc: /esnc/gi,
  // 添加对管道分隔格式的支持
  VN: /^vn\|/i,
  CF: /^cf\|/i,
  DE: /^de\|/i,
  GB: /^gb\|/i,
  US: /^us\|/i,
  ES: /^es\|/i,
  RU: /^ru\|/i,
  JP: /^jp\|/i,
  KZ: /^kz\|/i,
  EE: /^ee\|/i,
  SG: /^sg\|/i,
};

// 手动指定国家映射表
const countryMap = {
  // 英文代码映射
  'us': '美国', 'usa': '美国', 'united states': '美国',
  'hk': '香港', 'hong kong': '香港', 'hongkong': '香港',
  'jp': '日本', 'japan': '日本',
  'sg': '新加坡', 'singapore': '新加坡',
  'kr': '韩国', 'korea': '韩国', 'south korea': '韩国',
  'tw': '台湾', 'taiwan': '台湾',
  'gb': '英国', 'uk': '英国', 'united kingdom': '英国',
  'de': '德国', 'germany': '德国',
  'fr': '法国', 'france': '法国',
  'au': '澳大利亚', 'australia': '澳大利亚',
  'ca': '加拿大', 'canada': '加拿大',
  'ru': '俄罗斯', 'russia': '俄罗斯',
  'tr': '土耳其', 'turkey': '土耳其',
  'in': '印度', 'india': '印度',
  'th': '泰国', 'thailand': '泰国',
  'my': '马来', 'malaysia': '马来',
  'ph': '菲律宾', 'philippines': '菲律宾',
  'vn': '越南', 'vietnam': '越南',
  'ae': '阿联酋', 'uae': '阿联酋', 'dubai': '阿联酋',
  'nl': '荷兰', 'netherlands': '荷兰',
  'ch': '瑞士', 'switzerland': '瑞士',
  'it': '意大利', 'italy': '意大利',
  'es': '西班牙', 'spain': '西班牙',
  'br': '巴西', 'brazil': '巴西',
  'ar': '阿根廷', 'argentina': '阿根廷',
  'mx': '墨西哥', 'mexico': '墨西哥',
  'za': '南非', 'south africa': '南非',
  'eg': '埃及', 'egypt': '埃及',
  'il': '以色列', 'israel': '以色列',
  'pk': '巴基斯坦', 'pakistan': '巴基斯坦',
  'bd': '孟加拉国', 'bangladesh': '孟加拉国',
  'id': '印尼', 'indonesia': '印尼',
  'mo': '澳门', 'macao': '澳门',
  'kp': '朝鲜', 'north korea': '朝鲜',
  'no': '挪威', 'norway': '挪威',
  'se': '瑞典', 'sweden': '瑞典',
  'dk': '丹麦', 'denmark': '丹麦',
  'fi': '芬兰', 'finland': '芬兰',
  'pl': '波兰', 'poland': '波兰',
  'cz': '捷克', 'czech': '捷克',
  'at': '奥地利', 'austria': '奥地利',
  'be': '比利时', 'belgium': '比利时',
  'pt': '葡萄牙', 'portugal': '葡萄牙',
  'ie': '爱尔兰', 'ireland': '爱尔兰',
  'is': '冰岛', 'iceland': '冰岛',
  'lv': '拉脱维亚', 'latvia': '拉脱维亚',
  'lt': '立陶宛', 'lithuania': '立陶宛',
  'ee': '爱沙尼亚', 'estonia': '爱沙尼亚',
  'ua': '乌克兰', 'ukraine': '乌克兰',
  'by': '白俄罗斯', 'belarus': '白俄罗斯',
  'ro': '罗马尼亚', 'romania': '罗马尼亚',
  'bg': '保加利亚', 'bulgaria': '保加利亚',
  'hr': '克罗地亚', 'croatia': '克罗地亚',
  'rs': '塞尔维亚', 'serbia': '塞尔维亚',
  'ba': '波斯尼亚和黑塞哥维那', 'bosnia': '波斯尼亚和黑塞哥维那',
  'mk': '马其顿', 'macedonia': '马其顿',
  'al': '阿尔巴尼亚', 'albania': '阿尔巴尼亚',
  'gr': '希腊', 'greece': '希腊',
  'cy': '塞浦路斯', 'cyprus': '塞浦路斯',
  'mt': '马耳他', 'malta': '马耳他',
  'lu': '卢森堡', 'luxembourg': '卢森堡',
  'mc': '摩纳哥', 'monaco': '摩纳哥',
  'ad': '安道尔', 'andorra': '安道尔',
  'sm': '圣马力诺', 'san marino': '圣马力诺',
  'va': '梵蒂冈', 'vatican': '梵蒂冈',
  'li': '列支敦士登', 'liechtenstein': '列支敦士登',
  'cf': 'Cloudflare', 'cloudflare': 'Cloudflare'
};

let GetK = false, AMK = []
function ObjKA(i) {
  GetK = true
  AMK = Object.entries(i)
}

// 获取手动指定的国家名称
function getManualCountry(countryInput) {
  if (!countryInput) return "";
  
  const input = countryInput.toLowerCase().trim();
  
  // 直接查找映射表
  if (countryMap[input]) {
    return countryMap[input];
  }
  
  // 如果输入的就是中文名，检查是否在ZH数组中
  const zhIndex = ZH.findIndex(name => name === countryInput);
  if (zhIndex !== -1) {
    return countryInput;
  }
  
  // 如果都没找到，返回原输入（可能用户输入了正确的中文名但不在我们的映射中）
  return countryInput;
}

function operator(pro) {
  const Allmap = {};
  let outList = getList(outputName);
  // 中文地区版：新加坡显示为「狮城」
  if (outputName === "cn") outList = outList.map((v) => (v === "新加坡" ? "狮城" : v));
  const meta = new WeakMap(); // 记录每个节点的地区与「家宽/ISP」优先级
  let inputList,
    retainKey = "";
  if (inname !== "") {
    inputList = [getList(inname)];
  } else {
    inputList = [ZH, FG, QC, EN];
  }

  inputList.forEach((arr) => {
    arr.forEach((value, valueIndex) => {
      Allmap[value] = outList[valueIndex];
    });
  });

  if (clear || nx || blnx || key) {
    pro = pro.filter((res) => {
      const resname = res.name;
      const shouldKeep =
        !(clear && nameclear.test(resname)) &&
        !(nx && namenx.test(resname)) &&
        !(blnx && !nameblnx.test(resname)) &&
        !(key && !(keya.test(resname) && /2|4|6|7/i.test(resname)));
      return shouldKeep;
    });
  }

  const BLKEYS = BLKEY ? BLKEY.split("+") : "";

  pro.forEach((e) => {
    let bktf = false, ens = e.name;
    // 重命名会丢掉这些信息，先按原始名记录
    const origName = e.name;
    const isPriority = priorityRe.test(origName);
    // 家宽 / ISP 统一显示为 ISP
    const priorityTag = isPriority ? "ISP" : "";
    // 预处理 防止预判或遗漏
    Object.keys(rurekey).forEach((ikey) => {
      if (rurekey[ikey].test(e.name)) {
        e.name = e.name.replace(rurekey[ikey], ikey);
      if (BLKEY) {
        bktf = true
        let BLKEY_REPLACE = "",
        re = false;
      BLKEYS.forEach((i) => {
        if (i.includes(">") && ens.includes(i.split(">")[0])) {
          if (rurekey[ikey].test(i.split(">")[0])) {
              e.name += " " + i.split(">")[0]
            }
          if (i.split(">")[1]) {
            BLKEY_REPLACE = i.split(">")[1];
            re = true;
          }
        } else {
          if (ens.includes(i)) {
             e.name += " " + i
            }
        }
        retainKey = re
        ? BLKEY_REPLACE
        : BLKEYS.filter((items) => e.name.includes(items));
      });}
      }
    });
    if (blockquic == "on") {
      e["block-quic"] = "on";
    } else if (blockquic == "off") {
      e["block-quic"] = "off";
    } else {
      delete e["block-quic"];
    }

    // 自定义
    if (!bktf && BLKEY) {
      let BLKEY_REPLACE = "",
        re = false;
      BLKEYS.forEach((i) => {
        if (i.includes(">") && e.name.includes(i.split(">")[0])) {
          if (i.split(">")[1]) {
            BLKEY_REPLACE = i.split(">")[1];
            re = true;
          }
        }
      });
      retainKey = re
        ? BLKEY_REPLACE
        : BLKEYS.filter((items) => e.name.includes(items));
    }

    let ikey = "",
      ikeys = "";
    // 保留固定格式 倍率
    if (blgd) {
      regexArray.forEach((regex, index) => {
        if (regex.test(e.name)) {
          // 如果是速度正则表达式，使用实际匹配的速度值
          if (index === regexArray.length - 1) { // 最后一个是速度正则
            const speedMatch = e.name.match(regex);
            if (speedMatch) {
              ikeys = speedMatch[0];
            }
          } else {
            ikeys = valueArray[index];
          }
        }
      });
    }

    // 解析下载速度
    let speedInfo = "";
    if (speed) {
      const speedMatch = e.name.match(/(\d+(?:\.\d+)?)\s*(MB\/s|GB\/s|MB|GB|Mbps|Gbps|mb\/s|gb\/s|mb|gb|mbps|gbps)(?!\w)/i);
      if (speedMatch) {
        speedInfo = speedMatch[0];
      }
    }

    // 正则 匹配倍率
    if (bl) {
      const match = e.name.match(
        /((倍率|X|x|×)\D?((\d{1,3}\.)\d+)\D?)|((\d{1,3}\.)\d+)(倍|X|x|×)/
      );
      if (match) {
        const rev = match[0].match(/(\d[\d.]*)/)[0];
        if (rev !== "1") {
          const newValue = rev + "×";
          ikey = newValue;
        }
      }
    }

    !GetK && ObjKA(Allmap)
    
    let findKey;
    
    // 优先检查是否有手动指定的国家
    if (COUNTRY) {
      const manualCountry = getManualCountry(COUNTRY);
      if (manualCountry) {
        // 在输出列表中查找对应的国家名称
        const countryIndex = outList.indexOf(manualCountry);
        if (countryIndex !== -1) {
          findKey = [manualCountry, manualCountry];
        } else {
          // 如果在输出列表中没找到，尝试在所有列表中查找
          let foundInList = false;
          [ZH, FG, QC, EN].forEach((list, listIndex) => {
            const index = list.indexOf(manualCountry);
            if (index !== -1 && !foundInList) {
              findKey = [manualCountry, outList[index]];
              foundInList = true;
            }
          });
          
          // 如果还是没找到，直接使用手动指定的名称
          if (!foundInList) {
            findKey = [manualCountry, manualCountry];
          }
        }
      }
    }
    
    // 如果没有手动指定或手动指定无效，则使用原有的自动识别逻辑
    if (!findKey) {
      // 特殊处理：识别 "国家代码|ID|其他" 格式的节点名称
      let countryCode = "";
      const pipeMatch = e.name.match(/^([a-z]{2})\|/i);
      if (pipeMatch) {
        countryCode = pipeMatch[1].toUpperCase();
      }
      
      // 匹配 Allkey 地区
      findKey = AMK.find(([key]) =>
        e.name.includes(key)
      )
      
      // 如果没有找到匹配，尝试使用提取的国家代码
      if (!findKey && countryCode) {
        findKey = AMK.find(([key]) => key === countryCode);
      }
    }
    
    let firstName = "",
      nNames = "";

    if (nf) {
      firstName = FNAME;
    } else {
      nNames = FNAME;
    }
    let regionVal = "";
    if (findKey && findKey[1]) {
      const findKeyValue = findKey[1];
      regionVal = findKeyValue;
      // 协议：取节点 type 字段，统一大写；可用 noproto / proto=off 关闭
      const protoName = addproto ? String(e.type == undefined ? "" : e.type).toUpperCase() : "";
      let keyover = [],
        usflag = "";
      if (addflag) {
        const index = outList.indexOf(findKeyValue);
        if (index !== -1) {
          usflag = FG[index];
          usflag = usflag === "🇹🇼" ? "🇨🇳" : usflag;
        }
      }
      // 国旗与地区之间用空格相连，其余字段用分隔符(FGF)
      const flagRegion = usflag ? usflag + " " + findKeyValue : findKeyValue;
      keyover = keyover
        .concat(firstName, nNames, flagRegion, showIsp ? priorityTag : "", protoName, retainKey, ikey, ikeys, speedInfo)
        .filter((k) => k !== "");
      e.name = keyover.join(FGF);
    } else {
      if (nm) {
        // 未匹配到地区时，也尽量保留协议与国旗信息
        const protoName = addproto ? String(e.type == undefined ? "" : e.type).toUpperCase() : "";
        e.name = [FNAME, e.name, protoName].filter((k) => k !== "").join(FGF);
      } else {
        e.name = null;
      }
    }
    meta.set(e, { priority: isPriority, region: regionVal });
  });
  pro = pro.filter((e) => e.name !== null);
  // 同地区分组：地区按首次出现顺序，组内「家宽 / ISP」优先排第一
  pro = sortRegionPriority(pro, meta);
  jxh(pro);
  numone && oneP(pro);
  blpx && (pro = fampx(pro));
  key && (pro = pro.filter((e) => !keyb.test(e.name)));
  return pro;
}

// prettier-ignore
function getList(arg) { switch (arg) { case 'us': return EN; case 'gq': return FG; case 'quan': return QC; default: return ZH; } }
// prettier-ignore
// jxh：按现有顺序，就地给重名节点按出现顺序编号（不重新分组排序，保证输出顺序与订阅一致）
function jxh(e) { const counter = {}; e.forEach((n) => { counter[n.name] = (counter[n.name] || 0) + 1; n.name = `${n.name}${XHFGF}${counter[n.name].toString().padStart(2, "0")}`; }); return e; }
// prettier-ignore
// sortRegionPriority：保持原有顺序（地区位置不变）；只在每个地区占用的位置内，把家宽 / ISP 节点排到该地区第一个，其余相对顺序不变
function sortRegionPriority(list, meta) {
  const result = list.slice();
  const positionsByRegion = new Map();
  list.forEach((p, i) => {
    const m = meta.get(p) || {};
    // 未匹配地区的节点各自独立（用唯一 key），保持原位
    const region = m.region || ("__OTHER__" + i);
    if (!positionsByRegion.has(region)) positionsByRegion.set(region, []);
    positionsByRegion.get(region).push(i);
  });
  positionsByRegion.forEach((positions) => {
    if (positions.length < 2) return;
    const nodes = positions.map((i) => list[i]);
    const pri = nodes.filter((n) => (meta.get(n) || {}).priority);
    const rest = nodes.filter((n) => !(meta.get(n) || {}).priority);
    const ordered = pri.concat(rest);
    positions.forEach((pos, k) => { result[pos] = ordered[k]; });
  });
  return result;
}
// prettier-ignore
function oneP(e) { const t = e.reduce((e, t) => { const n = t.name.replace(/[^A-Za-z0-9\u00C0-\u017F\u4E00-\u9FFF]+\d+$/, ""); if (!e[n]) { e[n] = []; } e[n].push(t); return e; }, {}); for (const e in t) { if (t[e].length === 1 && t[e][0].name.endsWith("01")) {/* const n = t[e][0]; n.name = e;*/ t[e][0].name= t[e][0].name.replace(/[^.]01/, "") } } return e; }
// prettier-ignore
function fampx(pro) { const wis = []; const wnout = []; for (const proxy of pro) { const fan = specialRegex.some((regex) => regex.test(proxy.name)); if (fan) { wis.push(proxy); } else { wnout.push(proxy); } } const sps = wis.map((proxy) => specialRegex.findIndex((regex) => regex.test(proxy.name)) ); wis.sort( (a, b) => sps[wis.indexOf(a)] - sps[wis.indexOf(b)] || a.name.localeCompare(b.name) ); wnout.sort((a, b) => pro.indexOf(a) - pro.indexOf(b)); return wnout.concat(wis);}
