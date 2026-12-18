let chinese = navigator.language.startsWith('zh')
const copy = {
  ask:['One swap.', '换一次，'], ten:['Clear ten?', '消十颗？'],
  eyebrow:['LINE5 ORBS   /   PLAY A PUZZLE', 'LINE5 ORBS   /   在线试玩'],
  how:['Tap two orbs to swap them. Complete two lines of five matching colors in one move.', '点两颗球交换位置，让两排同时连成同色五连。'],
  lang:['中文','English'], support:['Support','支持'],privacy:['Privacy','隐私'],
  quick:['Get app','下载'], store:['Get Line5 Orbs free','免费下载 Line5 Orbs'],
  note:['12 puzzles and Daily Orbit. No ads on iPhone or iPad.', 'iPhone 和 iPad 版有 12 道谜题和每日星轨，全程无广告。'],
  download:['Get all 12 puzzles free','免费下载，挑战全部 12 关'],
  daily:['Try 15 orbs here. Get the app for a new puzzle every day.', '再试试消 15 颗。下载游戏，过第一关就能解锁每日新题。'],
  bonus:['Try 15 →','挑战 15 颗 →'],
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

// Match the iOS DailyBoard generator. A link keeps its original day even across time zones.
function orbitFor(value){
  if(!/^20[0-9]{6}$/.test(value))return null
  const day=Number(value),year=Math.floor(day/10000),month=Math.floor(day/100)%100,date=day%100
  const check=new Date(Date.UTC(year,month-1,date))
  if(check.getUTCFullYear()!==year||check.getUTCMonth()+1!==month||check.getUTCDate()!==date)return null
  let seed=day
  function pick(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return (seed>>>8)%n
  }
  const palette=[...'RBGYPO'],hues=[],slots=[],grid=Array(64).fill('.')
  const vertical=pick(2)===1,diagonal=day%2===0
  for(const [k,lane] of [0,3,6].entries()){
    const row=lane+pick(2),first=1+pick(2)
    const hole=(pick(5)+(diagonal?row+first:0))%5
    const hue=palette.splice(pick(palette.length),1)[0]
    hues.push(hue)
    for(let j=0;j<5;j++){
      let r=vertical?first+j:row,c=vertical?row:first+j
      if(diagonal){
        r=[0,first,3][k]+j
        c=[3,first,0][k]+j
        if(!vertical)c=7-c
      }
      const i=r*8+c
      grid[i]=hue
      if(j===hole)slots.push(i)
    }
  }
  slots.forEach((i,k)=>grid[i]=hues[(k+1)%3])
  return {day,grid:grid.join(''),slots}
}
const params=new URLSearchParams(location.search)
const source=params.get('via')
const orbit=orbitFor(params.get('orbit'))
const opening=orbit?.grid??initial
if(orbit)Object.assign(copy,{
  ask:['Two swaps.', '换两次，'],ten:['Clear 15?', '消 15 颗？'],
  eyebrow:['LINE5 ORBS   /   DAILY ORBIT','LINE5 ORBS   /   每日星轨'],
  how:['Swap two orbs to clear one line of five. Then finish the other two lines together.', '先交换两颗球，连成同色五连。第二次交换要同时消掉剩下两条线。'],
  start:['Which orb is out of place in each line?', '每条线都有一颗异色球，找到了吗？'],
  miss:['Try again. Swap two orbs that don’t match their lines.', '重试一次。找两条线，交换各自的异色球。'],
  last:['5 of 15 cleared · One swap left!', '消掉 5 颗，还剩 10 颗。最后一次交换！'],
  retry:['Try both swaps again. Start with two odd colors.', '两步用完了。重新开始，先找两颗异色球。'],
  clue:['Swap the two orbs outlined in gold.', '交换两个金框里的球。'],
  win:['15 cleared · You solved it in two swaps!', '两次交换，15 颗全部消除！'],
  daily:['Play a new Daily Orbit each day. Solve one puzzle in the app to unlock it.', '每天都有一道新题。在游戏里通过任意一关，即可解锁每日星轨。'],
  download:['Get Line5 Orbs free','免费下载 Line5 Orbs'],
  invite:['Can you clear these 15 orbs in two swaps?', '这 15 颗星球，交换两次你能清盘吗？']
})
const t = key => copy[key][Number(chinese)]
const faces = Object.fromEntries(Object.entries(gems).map(([k,v])=>[k,v.toDataURL()]))
const labels = {R:['red star','红星'],B:['blue moon','蓝月'],G:['green leaf','绿叶'],Y:['yellow sun','黄太阳'],
                P:['purple diamond','紫钻'],O:['orange flame','橙色火焰']}
let grid=[...opening],selected=null,state='start',busy=false,showHint=false,step=0
const cells = Array.from(opening,(k,i)=>{
  const b=document.createElement('button')
  b.className='cell'
  b.onclick=()=>tap(i)
  if(k==='.') b.setAttribute('aria-hidden','true')
  else {
    const img=document.createElement('img')
    img.alt='';img.draggable=false;b.append(img)
  }
  $('board').append(b)
  return b
})
function render(){
  document.documentElement.lang=chinese?'zh-Hans':'en'
  document.title='Line5 Orbs · '+t('ask')+' '+t('ten')
  for(const key of Object.keys(copy)) if($(key)) $(key).textContent=t(key)
  const win=state==='win'
  if($('bonus'))$('bonus').hidden=!!orbit||!win
  if(win){
    $('note').textContent=t('daily')
    $('store').textContent=t('download')
  }
  if($('scan').offsetWidth && $('scan').naturalWidth) $('note').textContent=t('scanHint')+' '+$('note').textContent
  $('result').classList.toggle('won',win||state==='last')
  $('result').textContent=t(state)
  $('tip').textContent=t(win?'again':'hint')
  const clues=orbit?orbit.slots.filter(i=>grid[i]!=='.').slice(0,2):[19,27]
  for(const [i,b] of cells.entries()){
    const k=grid[i]
    b.disabled=k==='.'||win
    if(opening[i]==='.')continue
    const clear=k==='.'
    b.setAttribute('aria-label','ABCDEFGH'[i%8]+(1+(i>>3))+' '+(clear?(chinese?'已消除':'cleared'):labels[k][Number(chinese)]))
    b.setAttribute('aria-pressed',i===selected)
    b.classList.toggle('pick',selected===i)
    b.classList.toggle('clue',showHint&&clues.includes(i))
    b.classList.toggle('cleared',clear)
    b.firstChild.hidden=clear
    if(!clear&&b.firstChild.src!==faces[k])b.firstChild.src=faces[k]
  }
}
function attempt(before,a,i){
  const path=route(before,a,i)
  if(!path)return null
  const after=[...before]
  after[i]=before[a];after[a]=before[i]
  const clear=lines(after)
  for(const j of clear)after[j]='.'
  return {after,path,clear}
}
async function animateMove(path,clear){
  const running=[]
  const travel=steps=>{
    const start=cells[steps[0]]
    return start.firstChild.animate(steps.map(j=>({
      transform:'translate('+(cells[j].offsetLeft-start.offsetLeft)+'px,'+(cells[j].offsetTop-start.offsetTop)+'px)'
    })),{duration:Math.min(650,220+steps.length*38),easing:'ease-in-out',fill:'forwards'})
  }
  try{
    running.push(travel(path),travel([...path].reverse()))
    await Promise.all(running.map(anim=>anim.finished))
    for(const j of clear)running.push(cells[j].animate([
      {filter:'brightness(1)'},{filter:'brightness(2.2)',scale:1.14},{opacity:0,scale:0.15}
    ],{duration:420,delay:Math.abs(j%8-3)*62,fill:'forwards'}))
    await Promise.all(running.map(anim=>anim.finished))
  }catch(e){
    if(e.name!=='AbortError')throw e
  }finally{
    running.forEach(anim=>anim.cancel())
  }
}
function reset(){
  selected=null;showHint=false;grid=[...opening];step=0;state='start'
}
async function tap(i){
  if(busy||state==='win'||grid[i]==='.')return
  const a=selected
  if(a===null||grid[a]===grid[i]){
    selected=a===i?null:i
    state=selected===null?(step?'last':'start'):'pick'
    return render()
  }
  const move=attempt(grid,a,i)
  selected=null
  if(!move){state='blocked';return render()}
  const {after,path,clear}=move
  const next=orbit&&step===0&&clear.size===5
  const win=clear.size===10&&(!orbit||step===1)
  showHint=false;busy=true
  $('tip').disabled=true
  try{
    if(!calm&&typeof Element.prototype.animate==='function')await animateMove(path,next||win?clear:[])
    if(next||win){
      grid=after;step++;state=win?'win':'last'
    }else{
      const reason=orbit?(step?'retry':'miss'):(clear.size?'half':'miss')
      reset();state=reason
    }
  }finally{
    busy=false;$('tip').disabled=false;render()
  }
}
$('lang').onclick=()=>{chinese=!chinese;render()}
$('tip').onclick=()=>{
  if(state==='win')reset()
  else{selected=null;showHint=true;state='clue'}
  render()
}
const base='https://david-liu-g.github.io/line5-orbs/'
const inviteURL=base+'?via=friend'+(orbit?'&orbit='+orbit.day:'')
$('friend').onclick=async()=>{
  try{
    if(navigator.share)await navigator.share({title:'Line5 Orbs',text:t('invite'),url:inviteURL})
    else {await navigator.clipboard.writeText(inviteURL);$('result').textContent=t('copied')}
  }catch(e){if(e.name!=='AbortError')window.prompt(t('invite'),inviteURL)}
}
const campaign=new Map([['friend','Line5Friends'],['video','Line5Video'],['instagram','Line5IGTry']]).get(source)
const link=new URL($('store').href)
if(campaign)link.searchParams.set('ct',campaign)
$('store').href=link.href
if($('quick'))$('quick').href=link.href
if($('bonus'))$('bonus').href='?orbit=20261215'+(campaign?'&via='+source:'')
$('scan').onload=render
$('scan').onerror=()=>{ $('scan').style.display='none';render() }
matchMedia('(min-width:980px) and (hover:hover) and (pointer:fine)').addEventListener('change',render)
window.addEventListener('resize',backdrop)
backdrop();shimmer(0);render()
