let chinese = navigator.language.startsWith('zh')
const copy = {
  ask:['One swap.', '换一次，'], ten:['Clear ten?', '消十颗？'],
  eyebrow:['LINE5 ORBS   /   PLAY A PUZZLE', 'LINE5 ORBS   /   在线试玩'],
  how:['Tap two orbs to swap them. Complete two lines of five matching colors in one move.', '点两颗球交换位置，让两排同时连成同色五连。'],
  lang:['中文','English'], support:['Support','支持'],privacy:['Privacy','隐私'],
  store:['Get Line5 Orbs free','免费下载 Line5 Orbs'],
  note:['12 puzzles and Daily Orbit on iPhone and iPad.', 'iPhone 和 iPad 版有 12 道谜题和每日星轨。'],
  download:['Play more on the App Store','去 App Store 下载更多关卡'],
  daily:['Solve one puzzle in the app to unlock Daily Orbit. Clear 15 orbs in two swaps.', '在游戏里解开任意一关，解锁每日星轨。试试两次交换消掉 15 颗球。'],
  scanHint:['Scan with your iPhone.', '用 iPhone 扫码下载。'],
  friend:['Challenge a friend','考考朋友'], hint:['Hint','提示'], again:['Play again','再玩一次'],
  start:['Which two orbs are in the wrong rows?', '哪两颗球站错了排？'],
  pick:['Now tap a different color.', '再点一颗不同颜色的球。'],
  blocked:['No path. Try two neighbors.', '路被挡住了。试试相邻的两颗球。'],
  miss:['Try again. Look for one odd color in each row.', '再试一次。找找两排里各自的异色球。'],
  half:['Five cleared! Can you get both rows?', '消掉了五颗！怎样才能两排一起消？'],
  clue:['Swap the moon and the star in the gold squares.', '交换金框中的月亮和星星。'],
  win:['10 cleared · Two lines in one swap!', '一次交换消掉十颗，双线点亮！'],
  copied:['Puzzle link copied', '题目链接已复制'],
  invite:['Can you clear ten orbs in one swap?', '只交换一次，你能消掉十颗球吗？']
}
const t = key => copy[key][Number(chinese)]
const faces = Object.fromEntries(Object.entries(gems).map(([k,v])=>[k,v.toDataURL()]))
const labels = {R:['red star','红星'],B:['blue moon','蓝月'],G:['green leaf','绿叶'],Y:['yellow sun','黄太阳']}
let selected=null, state='start', busy=false, showHint=false
const cells = Array.from(initial,(k,i)=>{
  const b=document.createElement('button')
  b.className='cell'
  b.onclick=()=>tap(i)
  if(k==='.') b.setAttribute('aria-hidden','true')
  else {
    const img=document.createElement('img')
    img.src=faces[k];img.alt='';img.draggable=false;b.append(img)
  }
  $('board').append(b)
  return b
})
function render(){
  document.documentElement.lang=chinese?'zh-Hans':'en'
  for(const key of Object.keys(copy)) if($(key)) $(key).textContent=t(key)
  const win=state==='win'
  if(win) {
    $('note').textContent=t('daily')
    $('store').textContent=t('download')
  }
  if($('scan').offsetWidth && $('scan').naturalWidth) $('note').textContent=t('scanHint')+' '+$('note').textContent
  $('result').classList.toggle('won',win)
  $('result').textContent=t(state)
  $('tip').textContent=t(win?'again':'hint')
  for(const [i,b] of cells.entries()){
    const k=initial[i]
    b.disabled=k==='.'||win
    if(k==='.')continue
    b.setAttribute('aria-label','ABCDEFGH'[i%8]+(1+(i>>3))+' '+labels[k][Number(chinese)])
    b.setAttribute('aria-pressed',i===selected)
    b.classList.toggle('pick',selected===i)
    b.classList.toggle('clue',showHint&&(i===19||i===27))
    const clear=win && ((i>=17&&i<=21)||(i>=25&&i<=29))
    b.classList.toggle('cleared',clear)
    b.firstChild.hidden=clear
  }
}
async function tap(i){
  if(busy||state==='win')return
  const a=selected
  if(a===null||initial[a]===initial[i]){
    selected=a===i?null:i
    state=selected===null?'start':'pick'
    return render()
  }
  const path=route(initial,a,i)
  selected=null
  if(!path){state='blocked';return render()}
  const after=[...initial]
  after[i]=initial[a];after[a]=initial[i]
  const clear=lines(after)
  showHint=false;busy=true
  $('tip').disabled=true
  if(!calm){
    const travel=steps=>{
      const start=cells[steps[0]]
      return start.firstChild.animate(steps.map(j=>({
        transform:'translate('+(cells[j].offsetLeft-start.offsetLeft)+'px,'+(cells[j].offsetTop-start.offsetTop)+'px)'
      })),{duration:Math.min(650,220+steps.length*38),easing:'ease-in-out',fill:'forwards'})
    }
    const flights=[travel(path),travel([...path].reverse())]
    await Promise.all(flights.map(anim=>anim.finished))
    if(clear.size===10)await Promise.all([...clear].map(j=>cells[j].animate([
      {filter:'brightness(1)'},{filter:'brightness(2.2)',scale:1.14},{opacity:0,scale:0.15}
    ],{duration:420,delay:Math.abs(j%8-3)*62,fill:'forwards'}).finished))
    for(const b of cells)for(const anim of b.getAnimations({subtree:true}))anim.cancel()
  }
  state=clear.size===10?'win':clear.size?'half':'miss'
  busy=false;$('tip').disabled=false;render()
}
$('lang').onclick=()=>{chinese=!chinese;render()}
$('tip').onclick=()=>{
  selected=null;showHint=state!=='win';state=showHint?'clue':'start';render()
}
$('friend').onclick=async()=>{
  const url='https://david-liu-g.github.io/line5-orbs/?via=friend'
  try{
    if(navigator.share)await navigator.share({title:'Line5 Orbs',text:t('invite'),url})
    else {await navigator.clipboard.writeText(url);$('result').textContent=t('copied')}
  }catch(e){if(e.name!=='AbortError')window.prompt(t('invite'),url)}
}
const source=new URLSearchParams(location.search).get('via')
const campaign=new Map([['friend','Line5Friends'],['video','Line5Video'],['instagram','Line5IGTry']]).get(source)
const link=new URL($('store').href)
if(campaign) link.searchParams.set('ct',campaign)
$('store').href=link.href
$('scan').onload=render
$('scan').onerror=()=>{ $('scan').style.display='none'; render() }
matchMedia('(min-width:980px) and (hover:hover) and (pointer:fine)').addEventListener('change',render)
window.addEventListener('resize',backdrop)
backdrop();shimmer(0);render()
