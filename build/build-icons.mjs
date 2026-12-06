import fs from 'node:fs';
import path from 'node:path';

const DIR = 'node_modules/lucide-static/icons';
const FALLBACK = 'package';

// 分类：id / 名称 / 物品 [中文名, lucide图标名]
const CATS = [
  { id: 'digital', name: '数码', items: [
    ['主机','server'],['显示器','monitor'],['NAS','database'],['硬盘','hard-drive'],
    ['显卡','circuit-board'],['手机','smartphone'],['平板','tablet'],['Kindle','book-open'],
    ['笔记本','laptop'],['电脑','monitor'],['Mac主机','server'],['内存','memory-stick'],
    ['CPU','cpu'],['主板','circuit-board'],['键盘','keyboard'],['鼠标','mouse'],
    ['机械臂','bot'],['风扇','fan'],['电源','power'],['充电器','plug'],
    ['数据线','cable'],['扩展坞','usb'],['路由器','router'],['蓝牙耳机','headphones'],
    ['有线耳机','headphones'],['头戴耳机','headphones'],['U盘','usb'],['麦克风','mic'],
    ['摄像头','webcam'],['音响','speaker'],['投影仪','projector'],['游戏机','gamepad'],
    ['手柄','gamepad'],['Switch','gamepad'],['PS5','gamepad'],['Xbox','gamepad'],
    ['游戏卡带','disc'],['游戏方向盘','steering-wheel'],['VR眼镜','glasses'],['智能手表','watch'],
    ['智能手表2','watch'],['手写笔','pen'],['手绘板','pen'],['录音笔','mic'],
    ['无人机','plane'],['打印机','printer'],['移动电源','battery-charging'],['gopro','camera'],
    ['pocket','camera'],['相机','camera'],['镜头','aperture'],['三脚架','camera'],
    ['手环','watch'],['手机壳','smartphone'],['鼠标垫','square'],['mp3','music'],
  ]},
  { id: 'clothing', name: '服饰', items: [
    ['T恤','shirt'],['裤子','shirt'],['衬衫','shirt'],['毛衣','shirt'],
    ['开衫','shirt'],['卫衣','shirt'],['长袖','shirt'],['西装','shirt'],
    ['夹克','shirt'],['热裤','shirt'],['半裙','flower'],['连衣裙','shirt'],
    ['瑜伽服','accessibility'],['内衣裤','shirt'],['泳衣','shirt'],['泳裤','shirt'],
    ['睡衣','moon'],['鞋子','footprints'],['运动鞋','footprints'],['板鞋','footprints'],
    ['皮鞋','footprints'],['高跟鞋','footprints'],['手套','hand'],['袜子','footprints'],
    ['围巾','ribbon'],['帽子','hard-hat'],['鸭舌帽','hard-hat'],['眼镜','glasses'],
    ['腰带','grip'],['手表','watch'],['首饰','gem'],['黄金','coins'],
    ['金戒指','circle-dot'],['钻戒','gem'],['项链','gem'],['耳环','gem'],
  ]},
  { id: 'life', name: '生活', items: [
    ['房产','home'],['汽车','car'],['摩托车','bike'],['电动车','bike'],
    ['自行车','bike'],['墨镜','glasses'],['平衡车','scooter'],['头盔','hard-hat'],
    ['滑板','scooter'],['跑步机','activity'],['健身卡','id-card'],['会员卡','credit-card'],
    ['瑜伽','accessibility'],['帐篷','tent'],['望远镜','telescope'],['手电筒','flashlight'],
    ['行李箱','luggage'],['滑雪板','mountain-snow'],['单板','mountain-snow'],['固定器','anchor'],
    ['滑雪服','shirt'],['滑雪裤','shirt'],['滑雪镜','glasses'],['弓箭','target'],
    ['桌球杆','circle'],['钓鱼竿','fish'],['皮划艇','ship'],['网球拍','circle-dot'],
    ['羽毛球拍','circle'],['乒乓球拍','circle'],['篮球','circle'],['足球','circle'],
    ['排球','circle'],['高尔夫球杆','flag'],['冲浪板','waves'],['潜水装备','anchor'],
    ['哑铃','dumbbell'],['筋膜枪','zap'],['跳绳','activity'],['雨伞','umbrella'],
    ['水杯','glass-water'],['保温杯','coffee'],['盆栽','sprout'],['肥料','sprout'],
    ['铲','shovel'],['耙','shovel'],['修枝剪','scissors'],['修枝锯','scissors'],
    ['防护手套','hand'],['软管','cable'],['喷壶','spray-can'],['钱包','wallet'],
    ['包包','handbag'],['挎包','shopping-bag'],['双肩包','backpack'],['皮包','briefcase'],
    ['托特包','shopping-bag'],['家具','armchair'],['床','bed'],['衣柜','door-closed'],
    ['桌子','layout-grid'],['椅子','armchair'],['沙发','armchair'],['四件套','layers'],
    ['浴缸','bath'],['花洒','shower-head'],['马桶','toilet'],['插座','plug'],
    ['排插','plug'],['书籍','book-open'],['玩具','puzzle'],['礼物','gift'],
    ['工具','wrench'],['文具','pencil'],['日用品','package'],['清洁用品','spray-can'],
    ['药品','pill'],['卫生巾','droplet'],['体重秤','scale'],['泡脚桶','container'],
    ['电动牙刷','brush'],['剃须刀','scissors'],
  ]},
  { id: 'beauty', name: '美妆', items: [
    ['化妆蛋','egg'],['口红','pen'],['气垫','circle'],['洗面仪','sparkles'],
    ['卫生纸','scroll'],['彩妆粉','palette'],['洗面巾','hand'],['化妆刷','brush'],
    ['化妆包','handbag'],['精华液','droplet'],['吹风机','wind'],['洗面奶','droplet'],
    ['唇釉','droplet'],['唇膏','circle'],['护甲油','brush'],['粉底盒','box'],
    ['护脸霜','container'],['香水','spray-can'],['化妆镜','sparkles'],['眼影盒','palette'],
    ['眼线笔','pen'],['卸妆水','droplet'],['护手霜','container'],['面霜','container'],
    ['洁面乳','droplet'],['隔离霜','container'],['防晒霜','sun'],['乳液','droplet'],
    ['散粉','circle'],['粉底液','droplet'],['面膜','sparkles'],['眉粉','pen'],
    ['腮红','circle'],['修容','brush'],['眼膜贴','eye'],['美瞳','eye'],
    ['滴眼液','droplet'],['指甲油','brush'],['美甲','brush'],['假睫毛','eye'],
    ['睫毛膏','brush'],['卷发棒','wind'],['梳子','scissors'],['脱毛仪','zap'],
    ['美容仪','sparkles'],['化妆品','sparkles'],
  ]},
  { id: 'appliance', name: '家电', items: [
    ['洗碗机','container'],['电水壶','coffee'],['冰箱','refrigerator'],['空调','air-vent'],
    ['电风扇','fan'],['净化器','wind'],['智能门锁','lock'],['智能猫眼','eye'],
    ['门铃','bell'],['扫地机器人','bot'],['吸尘器','plug-zap'],['洗衣机','washing-machine'],
    ['烘干机','washing-machine'],['清洗机','droplets'],['缝纫机','scissors'],['电视','tv'],
    ['热水器','flame'],['净水器','droplet'],['取暖器','thermometer'],['加湿机','droplets'],
    ['除湿机','wind'],['灯具','lamp'],['监控','cctv'],['烤箱','chef-hat'],
    ['空气炸锅','cooking-pot'],['电饭煲','cooking-pot'],['微波炉','microwave'],['燃气灶','flame'],
    ['锅具','cooking-pot'],['餐具','utensils'],['杯具','glass-water'],['刀具','utensils-crossed'],
    ['油烟机','wind'],['电磁炉','circle'],['榨汁机','blender'],['咖啡机','coffee'],
    ['面包机','sandwich'],['高压锅','cooking-pot'],['蒸锅','cooking-pot'],['食物称','scale'],
    ['调料盒','container'],['熨烫机','shirt'],
  ]},
  { id: 'instrument', name: '乐器', items: [
    ['吉他','guitar'],['电吉他','guitar'],['贝斯','guitar'],['钢琴','piano'],
    ['电子琴','keyboard'],['架子鼓','drum'],['小提琴','music'],['大提琴','music'],
    ['萨克斯','music'],['尤克里里','guitar'],['古筝','music'],['琵琶','music'],
    ['二胡','music'],['唢呐','music'],['圆号','music'],['长笛','music'],
    ['萧','music'],['单簧管','music'],['口风琴','music'],['口琴','music'],
    ['陶笛','music'],['拇指琴','music'],['节拍器','metronome'],['琴包','music'],
    ['唱片','disc'],['唱片机','disc'],
  ]},
  { id: 'other', name: '其他', items: [
    ['奶瓶','baby'],['尿不湿','baby'],['宝宝用品','baby'],['婴儿包','baby'],
    ['吸奶器','baby'],['婴儿床','bed'],['婴儿篮','baby'],['猫粮','paw-print'],
    ['狗粮','paw-print'],['鱼缸','fish'],['宠物罐头','candy'],['宠物碗','circle'],
    ['宠物窝','home'],['宠物箱','box'],['宠物绳','cable'],['宠物项圈','circle-dot'],
    ['宠物玩具','bone'],['猫爬架','tree-pine'],['跑轮','circle'],['母婴用品','baby'],
    ['宠物用品','paw-print'],
  ]},
];

function readInner(name) {
  const fp = path.join(DIR, name + '.svg');
  if (!fs.existsSync(fp)) return null;
  const svg = fs.readFileSync(fp, 'utf8');
  const m = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  return m ? m[1].trim() : null;
}

const missing = [];
const used = new Set();
for (const c of CATS) {
  for (const it of c.items) {
    if (!fs.existsSync(path.join(DIR, it[1] + '.svg'))) {
      missing.push(`${c.name}/${it[0]} -> ${it[1]}`);
      it[1] = FALLBACK;
    }
    used.add(it[1]);
  }
}

for (const ex of ['user']) used.add(ex);

const paths = {};
for (const key of used) {
  const inner = readInner(key) || readInner(FALLBACK);
  paths[key] = inner;
}

const out =
`/* 自动生成，请勿手改。图标基于 Lucide (ISC) */
const ICON_CATS = ${JSON.stringify(CATS)};
const ICON_PATHS = ${JSON.stringify(paths)};
`;
fs.writeFileSync('../icons.js', out);
console.log('分类:', CATS.length, '物品总数:', CATS.reduce((s,c)=>s+c.items.length,0),
  '去重图标:', used.size);
if (missing.length) { console.log('缺失并已回退:'); missing.forEach(m=>console.log('  '+m)); }
else console.log('无缺失图标');
