import * as T from 'three'
import {pi,tau,group,disc,wire,ring,block,jewel,screw,extrude,paint,shade,batch,
  silver,steel,gold,bevel,bronze,dark,black,bridge,navy,milk,red} from './metal.js'

function arcText(c,text,r,center,step){
  c.save();c.rotate(center-(text.length-1)*step/2)
  for(const ch of text){c.fillText(ch,0,-r);c.rotate(step)}
  c.restore()
}
function chapter(g){
  paint(g,6.1,6.1,.42,c=>{
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffedcd';c.font='500 .134px "IBM Plex Mono"'
    for(let i=0;i<60;i++){
      c.fillStyle=i%5?'#b9b8a4':'#f1cb85'
      c.fillRect(i%5?-.008:-.025,-2.962,i%5?.016:.05,i%5?.076:.157)
      if(i%5===0){
        c.fillStyle='#fff4d8'
        c.save();c.translate(0,-2.672);c.rotate(-i*tau/60)
        c.fillText(String(i/5||12),0,0);c.restore()
      }
      c.rotate(tau/60)
    }
  },0,0,2048)
}
function plate(g,d,mat,z=.06){
  const shape=new T.Shape()
  shape.moveTo(...d[0])
  for(const point of d.slice(1)) shape.bezierCurveTo(...point)
  shape.closePath()
  extrude(g,shape,z-.05,.055,steel,.025)
  extrude(g,shape,z+.025,.018,mat,.006)
}
function housing(g){
  // Separate case layers give the bezel and movement a deep, open profile.
  const metal=group(g)
  for(const x of [-1,1]) for(const y of [-1,1]){
    const lug=group(metal,x*1.63,y*2.88,-.25)
    lug.rotation.z=-x*y*.15
    block(lug,.45,1.31,.54,steel,0,0,0,.115)
    block(lug,.345,1.18,.27,silver,0,0,.174,.095)
    block(lug,.05,.9,.03,bridge,-x*.134,0,.306)
  }
  for(const y of [-1,1]){
    const pin=group(metal,0,y*3.326,-.27);pin.rotation.y=pi/2
    disc(pin,.046,0,3.55,steel)
  }
  disc(metal,3.22,-.28,.6,dark)
  ring(metal,3.22,2.96,-.41,.63,steel,.04)
  ring(metal,3.18,2.98,.24,.135,silver,.045)
  wire(metal,3.2,.31,.033,steel)
  wire(metal,3.13,.398,.024,silver)
  wire(metal,3.02,.405,.027,black)
  ring(metal,2.986,2.524,.13,.255,dark,.009)
  wire(metal,2.978,.401,.013,bevel)
  wire(metal,2.55,.392,.019,gold)
  wire(metal,2.506,.359,.032,steel)
  disc(metal,2.52,-.082,.16,black)
  for(let i=0;i<32;i++)wire(metal,.10+i*.075,.002,.003,bridge)
  for(let i=0;i<12;i++){
    const t=i*tau/12
    screw(metal,2.37*Math.cos(t),2.37*Math.sin(t),.075,.064)
  }
  plate(metal,[[-.39,2.34],[.29,2.54,1.46,2.04,1.94,1.37],[2.12,1.09,1.78,.78,1.47,.86],
    [.76,1.08,.61,.53,.26,.67],[-.27,.85,.19,1.58,-.39,2.34]],bridge,.135)
  plate(metal,[[-2.31,.14],[-2.74,-.84,-1.37,-2.72,.38,-2.365],[1.14,-2.24,1.11,-1.59,.66,-1.55],
    [.16,-1.55,.04,-2.27,-1.3,-1.98],[-2.1,-1.79,-2.25,-.68,-2.08,-.32],[-2,-.12,-2.16,.22,-2.31,.14]],bridge)
  screw(metal,.094,2.11,.195); screw(metal,1.67,1.17,.195)
  jewel(metal,.39,.975,.195,.079); jewel(metal,.66,-1.894,.13)
  screw(metal,-.14,-2.16,.13)
  for(const [x,y,r] of [[-.19,-1.41,.21],[1.04,.47,.128],[.94,1.83,.14],[-1.88,-.06,.095],[-.34,.66,.082]]){
    disc(metal,r,.06,.12,bronze,x,y)
    wire(metal,r*.88,.123,.009,bevel,x,y);screw(metal,x,y,.13,r*.55)
  }
  batch(metal)
  chapter(g)
  paint(g,1.58,.65,.195,c=>{
    c.textAlign='center';c.fillStyle='#ffe1a3';c.font='.244px "Instrument Serif"'
    c.fillText('Clockwork',0,-.01);c.font='.093px "IBM Plex Mono"'
    c.fillText('C A L.   0 1',0,.151)
  },.87,1.445,640).rotation.z=-.42
  paint(g,5.1,5.1,.138,c=>{
    c.fillStyle='#ded9be'; c.font='.09px "IBM Plex Mono"'; c.textAlign='center'
    arcText(c,'S E V E N T E E N   J E W E L S',-2.284,0,-.024)
  })
  const crown=group(g,3.434,0,-.047);crown.rotation.y=pi/2
  disc(crown,.215,-.16,.44,steel)
  disc(crown,.35,.08,.28,gold)
  for(let i=0;i<36;i++){
    const a=group(crown);a.rotation.z=i*tau/36
    block(a,.05,.053,.283,silver,0,.349,.08)
  }
  wire(crown,.304,.228,.027,gold)
  disc(crown,.30,.228,.026,steel)
  batch(crown)
  return crown
}

function wheel(g,r,i,wasm,spokes,material){
  const face=new T.Shape()
  for(let j=0;j<wasm.cw_teeth(i)*5;j++){
    const x=wasm.cw_tooth(i,j,0), y=wasm.cw_tooth(i,j,1)
    if(j===0)face.moveTo(x,y);else face.lineTo(x,y)
  }
  face.closePath()
  const bore=new T.Path();bore.absarc(0,0,r-.11,0,tau,true);face.holes.push(bore)
  extrude(g,face,0,.061,material,.005)
  wire(g,r-.101,.064,.009,bevel)
  wire(g,r-.064,.062,.004,bronze)
  for(let j=0;j<spokes;j++){
    const spoke=group(g);spoke.rotation.z=j*tau/spokes
    block(spoke,r-.073,r*.113,.058,material,(r-.073)/2,0,.032)
  }
  disc(g,.136,.045,.089,material)
  wire(g,.125,.089,.009,bevel)
  jewel(g,0,0,.086,.073)
}
function barrel(g){
  disc(g,.767,.01,.062,bronze)
  disc(g,.695,.05,.037,gold)
  for(let i=0;i<18;i++)wire(g,.17+i*.029,.071,.003,bronze)
  for(let i=0;i<6;i++)screw(g,.63*Math.cos(tau*i/6),.63*Math.sin(tau*i/6),.078,.034)
  wire(g,.693,.076,.013,bevel)
  disc(g,.32,.073,.04,steel);wire(g,.30,.10,.018,silver)
  screw(g,0,0,.11,.155)
}
function balance(g){
  const mechanism=group(g,-1.15,-1.05,.137)
  disc(mechanism,.9,-.08,.025,dark)
  const spring=new T.Curve()
  spring.getPoint=t=>new T.Vector3((.13+.47*t)*Math.cos(22*pi*t),(.13+.47*t)*Math.sin(22*pi*t),0)
  mechanism.add(new T.Mesh(new T.TubeGeometry(spring,480,.009,4,false),steel))
  const rotor=group(mechanism,0,0,.064)
  ring(rotor,.865,.751,0,.075,gold)
  wire(rotor,.845,.083,.012,bevel)
  for(let j=0;j<3;j++){
    const a=group(rotor);a.rotation.z=tau*j/3
    block(a,.826,.082,.066,gold,.4,0,.035)
  }
  for(let i=0;i<12;i++) screw(rotor,.8*Math.cos(i*tau/12),.8*Math.sin(i*tau/12),.082,.035)
  batch(rotor)
  const cock=group(mechanism,0,0,.17)
  cock.rotation.z=-2.56
  block(cock,1.21,.273,.072,steel,.495,0,0,.035)
  block(cock,1.17,.216,.045,bridge,.495,0,.044)
  disc(cock,.19,.015,.1,silver); jewel(cock,0,0,.067,.117);screw(cock,.795,0,.068,.07)
  batch(cock)
  return rotor
}
function hands(g){
  const parts=[]
  for(let j=0;j<3;j++){
    const h=group(g,0,0,j*.06)
    const len=[1.49,2.24,2.48][j], width=[.111,.079,.018][j]
    const path=new T.Shape()
    path.moveTo(-width*.55,-.29);path.lineTo(-width,.38);path.lineTo(0,len)
    path.lineTo(width,.38);path.lineTo(width*.55,-.29);path.closePath()
    extrude(h,path,0,.026,j===2?red:gold,.009)
    if(j<2){
      block(h,width*.58,len*.52,.012,milk,0,len*.43,.031)
    }else{
      block(h,.033,.52,.021,red,0,-.38,.014)
      wire(h,.085,.029,.018,red,0,-.65)
    }
    disc(h,.13-j*.018,.021,.047,j===2?red:bevel)
    if(j===2)disc(h,.053,.05,.035,steel)
    batch(h); parts.push(h)
  }
  return parts
}
export function buildWatch(scene,wasm){
  const watch=group(scene)
  shade(watch,.08,-.23,-.632,3.99,.99)
  shade(watch,0,-.05,-.625,3.62,.92)
  const crown=housing(watch),rotor=balance(watch)
  const slots=[],pieces=[],shadows=[]
  let pointers
  for(let i=0;i<5;i++){
    const x=wasm.cw_x(i),y=wasm.cw_y(i),r=wasm.cw_radius(i)
    slots.push(new T.Vector3(x,y,i===4?.54:.205))
    const part=group(scene);pieces.push(part)
    if(i===4){ pointers=hands(part);break }
    disc(watch,r-.048,.014,.025,bridge,x,y)
    for(let k=0;k<6;k++)wire(watch,(r-.075)*(.42+.09*k),.029,.005,dark,x,y)
    wire(watch,r-.055,.043,.011,steel,x,y)
    wire(watch,r*.58,.039,.005,bridge,x,y)
    disc(watch,.185,.054,.08,steel,x,y)
    wire(watch,.138,.101,.015,bronze,x,y)
    disc(watch,.075,.132,.136,bevel,x,y)
    shadows.push(shade(watch,x+.02,y-.037,.104,r*1.24,.57))
    wheel(part,r,i,wasm,[6,5,6,4][i],i===2?silver:gold)
    if(i===0)barrel(part)
    batch(part)
  }
  return {watch,crown,rotor,slots,pieces,shadows,pointers}
}
