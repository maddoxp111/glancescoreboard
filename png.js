import png from 'pngjs'

// 5x7 columns, low bit at top. Nearest-neighbor scaling keeps every edge on an LED.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-: &'
const glyphs=[
 '7e0909097e','7f49494936','3e41414122','7f4141221c','7f49494941','7f09090901',
 '3e4149497a','7f0808087f','00417f4100','2040413f01','7f08142241','7f40404040',
 '7f020c027f','7f0408107f','3e4141413e','7f09090906','3e4151215e','7f09192946',
 '2649494932','01017f0101','3f4040403f','1f2040201f','7f2018207f','6314081463',
 '0304780403','6151494543','3e4141413e','00427f4000','6249515146','2249494936',
 '1814127f10','2745454539','3e49494932','0101710907','3649494936','264949493e',
 '0808080808','0000360000','0000000000','3649552250'
].map(hex=>Buffer.from(hex,'hex'))
export function panel(b){
  const img=new png.PNG({width:192,height:32})
  img.data.fill(0)
  for(let i=3;i<img.data.length;i+=4)img.data[i]=255
  function rect(x,y,w,h,color){
    const rgb=Buffer.from(color.slice(1),'hex')
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++) rgb.copy(img.data,4*(j*192+i))
  }
  function print(s,cx,y,w,h,color='#ffffff'){
    const gap=w>6?2:1
    const x=cx-Math.floor(((w+gap)*s.length-gap)/2)
    for(let i=0;i<s.length;i++){
      const glyph=glyphs[alphabet.indexOf(s[i])]
      if(!glyph)continue
      for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++){
        const col=Math.round(dx*4/(w-1)),row=Math.round(dy*6/(h-1))
        if(glyph[col]&(1<<row))rect(x+i*(w+gap)+dx,y+dy,1,1,color)
      }
    }
  }
  for(const x of [64,127])rect(x,2,1,28,'#26343f')
  const muted='#bdd0dd'
  b.teams.forEach((t,i)=>{
    const x=i?156:36
    print(t.name,x,0,5,7,t.color)
    print(t.score,x,8,b.big?15:10,b.big?24:16)
    if(t.stats)print(t.stats,x,25,t.stats.length>9?4:5,7,muted)
    if(t.ball)rect(x+(i?26:-29),15,3,4,t.color)
    if(b.times.length)print('T'+b.times[i],i?117:75,0,5,7,muted)
  })
  print(b.top,96,0,b.times.length&&b.top.length>3?3:5,7)
  print(b.center,96,8,9,16,'#ffbd39')
  print(b.bottom,96,25,5,7,muted)
  return png.PNG.sync.write(img,{colorType:2})
}
