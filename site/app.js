const $ = selector => document.querySelector(selector);
const reducesMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sources = {
  ray7:'ray7商超店设计+渲染',
  aion:'埃安昊泊改造店渲染+模型搭建',
  yue7:'越7城市展厅设计+渲染',
  trumpchi:'传祺新建店门头渲染+塔牌设计',
  expo:'广州车展传祺',
  wall:'公司影壁',
  photo:'摄影作品',
  video:'视频合集',
  research:'调研资料',
};
const types = [
  { id:'spaces', name:'空间设计', folders:['ray7','yue7','trumpchi','expo','wall'] },
  { id:'models', name:'三维建模', folders:['aion'] },
  { id:'video', name:'视频', folders:['video'] },
  { id:'photo', name:'摄影', folders:['photo'] },
  { id:'research', name:'调研', folders:['research'] },
];
const ray7Order = ['3','6','2','5','8','4','茶水间','1'];
const imageTitles = {
  ray7: {
    '1':'开放休息区',
    '2':'CMF区',
    '3':'Ray7 展示专区全景',
    '4':'VIP 休息室',
    '6':'展厅',
    '8':'科技区+背景墙',
  },
  yue7: {
    'Enscape_2026-09-01-16-10-29_场景号1':'展厅',
  },
};
const priority = { yue7:'_展厅4', aion:'_埃安大厅', trumpchi:'新建店'};
const videoFiles = [
  ['埃安漫游','assets/archive-aion-1.jpg'],
  ['传祺漫游','assets/archive-trumpchi-1.jpg'],
  ['传祺门店屏幕视频','assets/archive-expo-1.jpg'],
];
function itemsFor(folder) {
  if (folder === 'video') return videoFiles.map(([title, poster], index) => ({
    kind:'video', title, poster, src:'videos/' + (index+1) + '.mp4',
  }));
  if (folder === 'research') return catalog.research.map(name => ({
    kind:'document', title:name.replace(/\.pptx$/i,''), src:'research/' + encodeURIComponent(name),
  }));
  const items = catalog[folder].map((name,index) => {
    const basename = 'assets/archive-' + folder + '-' + (index+1);
    const title = imageTitles[folder]?.[name] ?? (folder === 'photo' ? '摄影作品 ' + String(index+1).padStart(2,'0')
      : name.replace(/^Enscape_\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}_?/, '') || '空间视角 ' + (index+1));
    return { kind:'image', title, name, src:basename+'.jpg', poster:basename+'-thumb.jpg' };
  });
  if (folder === 'ray7') {
    const rank = new Map(ray7Order.map((name,index)=>[name,index]));
    return items.sort((a,b)=>(rank.get(a.name) ?? ray7Order.length) - (rank.get(b.name) ?? ray7Order.length));
  }
  const cover = priority[folder];
  const first = cover ? items.findIndex(item=>item.name.endsWith(cover)) : -1;
  if (first > 0) items.unshift(items.splice(first,1)[0]);
  return items;
}

const stage = $('#stage');
const thumbs = $('#thumbs');
const previous = $('#previous');
const next = $('#next');
const orbit = $('#orbit');
const toggle = $('#orbit-toggle');
const orbitLinks = $('#orbit-links');
const subnav = $('#subnav');
let group;
let folder;
let items = [];
let current = 0;
let request = 0;

function setOrbit(open) {
  orbit.classList.toggle('open',open);
  orbitLinks.inert = !open;
  subnav.hidden = !open || !group;
  toggle.textContent = open ? '◂' : '▸';
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open ? '收起作品分类' : '展开作品分类');
}
toggle.onclick = () => setOrbit(orbitLinks.inert);
const panels = {work:$('#work'),contact:$('#contact')};
let openPanel;
function showPanel(name) {
  for (const [id,panel] of Object.entries(panels)) panel.hidden = id !== name;
  document.body.classList.toggle('panel-open',Boolean(name));
  if (name === openPanel) return;
  openPanel = name;
  if (!name) {
    retireVideo();
    toggle.focus({preventScroll:true});
    return;
  }
  if (name !== 'work') retireVideo();
  if (name === 'work' && innerWidth <= 730) { setOrbit(false); }
  const panel = panels[name];
  if (!reducesMotion.matches) panel.animate([
    {opacity:name === 'work' ? 1 : 0,transform:'translate3d(-28px,0,0) scale(.975)'},
    {opacity:1,transform:'translate3d(0,0,0) scale(1)'},
  ],{duration:460,easing:'cubic-bezier(.19,1,.22,1)'});
}
orbitLinks.querySelectorAll('[data-open]').forEach(button => {
  button.onclick = () => {
    selectType(button.dataset.open);
  };
});
document.querySelectorAll('[data-panel]').forEach(button => {
  button.onclick = () => {
    if (button.dataset.panel === 'work') {
      setOrbit(true);
      selectType(group?.id || 'spaces');
    } else {
      subnav.hidden = true;
      showPanel('contact');
    }
  };
});
document.querySelector('[data-research]').onclick = () => selectType('research');
document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>showPanel());
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(openPanel) showPanel();
  else if(!orbitLinks.inert){setOrbit(false);toggle.focus({preventScroll:true});}
});

function navButton(text,label,selected,callback) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(selected));
  button.onclick = callback;
  return button;
}

function selectType(id) {
  group = types.find(type=>type.id===id);
  showPanel();
  setOrbit(true);
  orbitLinks.querySelectorAll('[data-open]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.open===id)));
  subnav.replaceChildren(...group.folders.map((key,index)=>{
    const button = navButton(sources[key],sources[key],false,()=>selectFolder(key));
    button.style.setProperty('--order',index);
    return button;
  }));
  subnav.hidden = false;
}
function selectFolder(id) {
  folder = id;
  items = itemsFor(id);
  [...subnav.children].forEach((button,index)=>button.setAttribute('aria-pressed',String(group.folders[index]===id)));
  $('#folder-title').textContent = sources[id];
  showPanel('work');
  thumbs.replaceChildren(...items.map((item,index) => {
    const button = document.createElement('button');
    button.className = 'thumb';
    button.type = 'button';
    button.setAttribute('aria-label',item.title);
    if (item.poster) {
      const image = new Image();
      image.alt = '';
      image.loading = index < 3 ? 'eager' : 'lazy';
      image.src = item.poster;
      button.append(image);
    }
    if (item.kind !== 'image') {
      const text = document.createElement('span');
      text.textContent = item.kind === 'video' ? '▷ ' + item.title : 'PPTX / ' + (index+1);
      button.append(text);
    }
    button.onclick = () => show(index,true);
    return button;
  }));
  thumbs.scrollLeft = 0;
  show(0,false);
}
function retireVideo() {
  const video = stage.querySelector('video');
  if (video) video.pause();
}
function reveal(node,animated) {
  stage.replaceChildren(node);
  if (animated && !reducesMotion.matches && node.tagName !== 'VIDEO') node.animate([
    {opacity:0,transform:'translate3d(0,9px,0) scale(.91)'},
    {opacity:1,transform:'translate3d(0,0,0) scale(1)'},
  ],{duration:680,easing:'cubic-bezier(.19,1,.22,1)'});
}
function revealImage(image) {
  stage.replaceChildren(image);
  if (reducesMotion.matches) return;
  image.animate([{transform:'scale(.23)'},{transform:'scale(1)'}],
    {duration:670,easing:'cubic-bezier(.18,.76,.22,1)'});
}
async function show(index,animated) {
  if (index < 0 || index >= items.length) return;
  current = index;
  const sequence = ++request;
  const item = items[index];
  retireVideo();
  $('#counter').textContent = String(index+1).padStart(2,'0') + ' // ' + String(items.length).padStart(2,'0');
  $('#item-title').textContent = item.title;
  previous.disabled = index===0;
  next.disabled = index===items.length-1;
  [...thumbs.children].forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));
  const selected = thumbs.children[index];
  const bound = thumbs.getBoundingClientRect();
  const rect = selected.getBoundingClientRect();
  if (rect.left < bound.left || rect.right > bound.right) thumbs.scrollTo({
    left:thumbs.scrollLeft + rect.left - bound.left - (bound.width-rect.width)/2,
    behavior:reducesMotion.matches?'instant':'smooth',
  });
  if (item.kind === 'image') {
    const image = new Image();
    image.className = 'stage-media gallery-image';
    image.alt = item.title;
    image.src = item.src;
    try { await image.decode(); } catch {
      if (sequence === request) {
        const message = document.createElement('p');
        message.textContent = '图片暂时无法打开';
        reveal(message,false);
      }
      return;
    }
    if (sequence === request) revealImage(image);
    return;
  }
  if (item.kind === 'video') {
    const video = document.createElement('video');
    video.className = 'stage-media';
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label',item.title);
    video.poster = item.poster;
    video.src = item.src;
    video.addEventListener('error',()=>{if(sequence===request) showDocument(item,'打开视频原文件');},{once:true});
    reveal(video,animated);
    return;
  }
  showDocument(item,'下载原始演示文稿');
}
function showDocument(item,label) {
  const box = document.createElement('div');
  box.className = 'document-view';
  const title = document.createElement('p');
  title.textContent = item.title;
  const link = document.createElement('a');
  link.className = 'enter';
  link.href = item.src;
  link.download = '';
  link.textContent = label;
  box.append(title,link);
  reveal(box,false);
}
previous.onclick = () => show(current-1,true);
next.onclick = () => show(current+1,true);
$('#work').addEventListener('keydown', event => {
  if (event.target.closest('video') || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  show(current+(event.key==='ArrowRight'?1:-1),true);
});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)retireVideo();},{threshold:.15}).observe(stage);

