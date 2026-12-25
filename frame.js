import {clock,period,timeLeft} from './game.js'
export function bright(hex){
  const rgb=hex.slice(1).match(/../g).map(n=>parseInt(n,16))
  const lift=Math.max(0,135-(rgb[0]*.3+rgb[1]*.55+rgb[2]*.15))
  return '#'+rgb.map(n=>Math.min(255,Math.round(n+lift)).toString(16).padStart(2,'0')).join('')
}
export function frame(g,now=Date.now()){
  const r=g.rules, big=!r.fouls && !r.turnovers
  const football=r.sport==='football'
  const timed=!r.target
  const winner=g.teams[0].score===g.teams[1].score?'TIE':'FINAL'
  const teams=g.teams.map((t,i)=>{
    const stats=[]
    if(r.fouls) stats.push('F'+t.fouls)
    if(r.turnovers) stats.push('GV'+t.turnovers)
    if(r.timeouts && !big) stats.push('T'+t.left)
    const name=t.name.toUpperCase().normalize('NFD').replace(/[^A-Z0-9 -]/g,'').trim().slice(0,9)
    return {name:name||(i?'AWAY':'HOME'),color:bright(t.color),score:String(t.score),stats:stats.join(' '),ball:i===g.possession}
  })
  const center=g.final?winner:timed?clock(timeLeft(g,now)):String(r.target)
  const top=g.final?'GAME':timed?period(g):big && r.timeouts?'TO':'FIRST TO'
  const detail=football?g.down+['','ST','ND','RD','TH'][g.down]+' & '+(g.yards||'G'):
    r.target?'WIN BY '+r.winBy:g.end && timeLeft(g,now)?'LIVE':timeLeft(g,now)?'PAUSED':'END'
  const bottom=g.final?'GAME OVER':detail
  return {teams,big,top,center,bottom,times:big&&r.timeouts?g.teams.map(t=>String(t.left)):[]}
}
