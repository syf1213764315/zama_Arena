const $=id=>document.getElementById(id), dlg=document.querySelector('dialog')
const names=['Berry Bunny','Star Cat'], defaults=()=>[50,30,20]
const encrypt='Encrypt move', settle='Verify and settle', join='Connect wallet and join', rejoin='Join room'
let hp,m,r,over,online,side,account,busy=false
function popup(t,b,label='Got it'){
 $('title').textContent=t;$('body').textContent=b;$('ok').textContent=label;dlg.showModal()
}
$('ok').onclick=()=>dlg.close()
$('rules').onclick=()=>popup('Meadow duel rules','Each player has 200 HP. Each round you both split 100 energy at the same time. Moving one slider fills the other two from what is left.\n\nAttack, plus the charge bonus from last round, minus their defense this round, is the damage. Damage cannot go below 0. Charge applies only next round, at 1.5×, rounded down.\n\nWhen a player reaches 0 HP, or after 7 rounds, the higher remaining HP wins. Equal HP is a draw.\n\nUse two different Sepolia wallets and the same room name. After joining, refresh. Both players lock in an encrypted move, then either one verifies and settles. Zama FHE computes on ciphertext and reveals only the damage.')
$('rows').innerHTML=['💥 Attack','🛡️ Defense','⚡ Charge'].map((s,i)=>'<label style="--bg:'+['#ffe6e7','#e0f1ff','#fff1c7'][i]+';--c:'+['#dc5576','#478ccb','#d39926'][i]+'">'+s+'<output></output><input aria-label="'+s+'" type="range"></label>').join('')
const inputs=[...document.querySelectorAll('#rows input')]
inputs.forEach((el,i)=>el.oninput=()=>{
 const j=i===2?1:2,k=3-i-j
 m[i]=+el.value;m[j]=Math.max(0,100-m[i]-m[k]);m[k]=100-m[i]-m[j];paint()
})
function paint(){
 inputs.forEach((el,i)=>{el.value=m[i];el.previousElementSibling.value=m[i]})
 $('tip').textContent=r===7?'Last round. Charge will not carry over.':'⚡ Next attack +'+Math.floor(m[2]*1.5)+' · 100 / 100 spent'
}

const room=$('room'),go=$('go'),scene=document.querySelector('article')

function draw(){
 $('hud').innerHTML=names.map((n,i)=>'<div>'+n+'<i>♥ '+hp[i]+'</i><meter max="200" value="'+hp[i]+'"></meter></div>').join('')+'<em>'+Math.min(r,7)+' / 7</em>'
 paint()
}
function reset(){
 inputs.forEach(el=>el.disabled=false);online=null;over=false;room.value='';hp=[200,200];m=defaults();r=1
 room.disabled=false
 $('hits').replaceChildren()
 $('log').textContent=account?'Wallet stays connected. Enter a new room name.':'Use the same room name. The first player to join is Berry Bunny.'
 $('turn').textContent=account?'Ethereum Sepolia · '+account.slice(0,6)+'…'+account.slice(-4):'Ethereum Sepolia · Waiting to connect'
 $('status').textContent='🌸 Spring meadow'
 go.textContent=account?rejoin:join
 draw()
}
function clash(d){
 $('hits').innerHTML=d.map((v,i)=>'<b style="left:'+(i?70:19)+'%">−'+v+'</b>').join('')
 scene.classList.remove('clash');void scene.offsetWidth;scene.classList.add('clash')
 const line=document.createElement('div')
 line.textContent='Round '+(r-1)+'  '+names[0]+' −'+d[0]+' HP · '+names[1]+' −'+d[1]+' HP'
 $('log').prepend(line);$('log').scrollTop=0
}
$('reset').onclick=reset
go.onclick=async()=>{
 if(over)return reset()
 const old=$('status').textContent,action=go.textContent
 room.disabled=go.disabled=$('reset').disabled=true
 inputs.forEach(el=>el.disabled=true)
 scene.classList.add('busy')
 $('status').textContent=action===encrypt?'🔐 Zama · Encrypting move…':action===settle?'✨ Verifying decryption proof…':'Waiting for the wallet or network…'
 try{
 if(!room.value.trim())throw Error('Enter the room name you both agreed on.')
 if(!online)online=await (await import('./chain.js')).connect(room.value.trim())
 const s=await online.step([...m])

 const prev=hp,prior=r
 hp=s.hp;r=s.round;side=s.side
 if(r!==prior)m=defaults()
 over=r>7||hp.includes(0)
 draw()
 account=s.user
 $('turn').textContent=names[side]+' · '+s.user.slice(0,6)+'…'+s.user.slice(-4)
 $('status').textContent=over?(hp[0]===hp[1]?'Draw!':'🏆 '+names[+(hp[1]>hp[0])]+' wins!'):room.value.trim()+' · '+names[side]
 go.textContent=over?'Play another room':s.action
 if(prior+1===r)clash(prev.map((v,i)=>v-hp[i]))
 else if(action===join||action===rejoin)$('log').textContent='Joined the room. After both moves are in, either player can verify and settle.'
 if(over)popup($('status').textContent,'Final HP  '+hp.join(' : '),'View result')
 }catch(e){
 $('status').textContent=old
 if(action===join||action===rejoin)online=null
 popup('Chain action did not finish',String(e.reason||e.shortMessage||e.message).slice(0,240))
 }finally{
 scene.classList.remove('busy')
 room.disabled=!!online
 go.disabled=$('reset').disabled=false
 inputs.forEach(el=>el.disabled=!!online&&go.textContent!==encrypt)
 }
}
for(const event of ['accountsChanged','chainChanged'])window.ethereum?.on?.(event,()=>location.reload())
reset()
