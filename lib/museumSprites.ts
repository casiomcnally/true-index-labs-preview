type C = CanvasRenderingContext2D;

export const SPRITE_NAMES = [
  "rocket", "moon", "star", "sun",
  "whale", "dolphin", "octopus", "turtle", "fish", "seahorse", "crab", "starfish",
  "dino", "sprout_buddy", "butterfly", "bee", "ladybug", "frog", "flower", "bunny", "bear",
  "book", "grass_tuft",
] as const;
export type SpriteName = typeof SPRITE_NAMES[number];
export type Sprites = Partial<Record<SpriteName, HTMLImageElement>>;
export type ExhibitEffect = { hall: string; start: number; x: number; y: number };

let loading: Promise<Sprites> | null = null;
export function preloadMuseumSprites(): Promise<Sprites> {
  if (!loading) {
    loading = Promise.all(SPRITE_NAMES.map(name => new Promise<[SpriteName, HTMLImageElement | null]>(resolve => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (img.decode) img.decode().then(() => resolve([name, img]), () => resolve([name, img]));
        else resolve([name, img]);
      };
      img.onerror = () => resolve([name, null]);
      img.src = "/museum-sprites/" + name + ".webp";
    }))).then(entries => {
      const result: Sprites = {};
      for (const [name, img] of entries) if (img) result[name] = img;
      if (Object.keys(result).length !== SPRITE_NAMES.length) loading = null;
      return result;
    });
  }
  return loading;
}

const TAU = Math.PI * 2;
function circle(c: C, x: number, y: number, r: number, fill?: string, stroke?: string) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.3; c.stroke(); }
}
function ellipse(c: C, x: number, y: number, rx: number, ry: number, fill?: string, stroke?: string) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.3; c.stroke(); }
}
function tank(c: C) {
  c.beginPath();
  c.moveTo(1010, 270);
  c.bezierCurveTo(1000, 190, 1110, 184, 1160, 190);
  c.bezierCurveTo(1260, 184, 1280, 230, 1268, 292);
  c.bezierCurveTo(1266, 366, 1190, 374, 1120, 368);
  c.bezierCurveTo(1028, 374, 1000, 338, 1010, 270);
  c.closePath();
}
function glow(c: C, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(" + color + "," + alpha + ")");
  g.addColorStop(1, "rgba(" + color + ",0)");
  c.fillStyle = g; c.fillRect(x-r, y-r, r*2, r*2);
}

export function drawExhibitFootprints(c: C) {
  c.save();
  c.setLineDash([5, 5]); c.strokeStyle = "rgba(186,230,253,.5)"; c.lineWidth = 1;
  c.beginPath(); c.arc(300, 278, 100, 0, TAU); c.stroke();
  tank(c); c.stroke();
  c.strokeRect(188, 530, 208, 130);
  c.strokeRect(984, 516, 300, 180);
  c.restore();
}

export function drawMuseumSprites(c: C, sprites: Sprites, time: number, now: number, effects: ExhibitEffect[], reduced: boolean, mobile: boolean) {
  const t = reduced ? 0 : time;
  const sprite = (name: SpriteName, x: number, y: number, size: number, rotation = 0, alpha = 1, sx = 1, sy = 1) => {
    const img = sprites[name];
    if (!img) return;
    const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    c.save(); c.translate(x, y); c.rotate(rotation); c.scale(sx, sy);
    c.globalAlpha *= alpha;
    c.drawImage(img, -w/2, -h/2, w, h);
    c.restore();
  };
  const active = (hall: string) => reduced ? undefined : effects.find(e => e.hall === hall && now - e.start >= 0 && now - e.start < 2.4);
  c.save();

  // Hall A: illustrated planetarium.
  circle(c, 300, 278, 106, "rgba(4,27,57,.88)", "#BAE6FD");
  circle(c, 300, 278, 99, undefined, "rgba(186,230,253,.35)");
  ellipse(c, 300, 280, 88, 72, undefined, "rgba(125,211,252,.28)");
  ellipse(c, 300, 280, 60, 48, undefined, "rgba(125,211,252,.20)");
  const stars = [[246, 302, 22], [348, 218, 25], [365, 310, 19], [300, 355, 17], [222, 258, 14], [303, 194, 14]];
  stars.forEach(([x,y,size],i) => {
    sprite("star", x, y, size, Math.sin(t*.7+i)*.08, .65+.35*(.5+.5*Math.sin(t*1.6+i*1.8)));
  });
  const breath = .5 + .5*Math.sin(t*1.1);
  glow(c, 296, 278, 48+breath*8, "253,224,130", .24+breath*.18);
  sprite("sun", 296, 278, 62+breath*3);
  glow(c, 244, 226, 35+breath*5, "186,230,253", .16+breath*.12);
  sprite("moon", 244, 226+Math.sin(t*.6)*2, 49);
  const rocket = (time: number): [number,number] => [300+Math.cos(time*.38-.4)*70, 278+Math.sin(time*.38-.4)*57];
  for (let i=6;i>=1;i--) {
    const p=rocket(t-i*.16);
    sprite("star",p[0],p[1]+18,9-i*.65,0,(1-i/8)*.75);
  }
  const rp=rocket(t);
  sprite("rocket",rp[0],rp[1],49,-Math.sin(t*.38-.4)*.38+.35);

  // Hall B: separate swimming lanes with gentle parallax.
  c.save(); tank(c);
  const water=c.createLinearGradient(0,188,0,372);
  water.addColorStop(0,"#0D5278"); water.addColorStop(1,"#083656");
  c.fillStyle=water;c.fill();c.strokeStyle="#BAE6FD";c.lineWidth=2;c.stroke();c.clip();
  for(let i=0;i<(mobile?7:12);i++){
    const u=(t*.1+i/12)%1;
    circle(c,1025+(i*43)%225+Math.sin(t+i)*3,360-u*165,1.4+(i%3)*.7,undefined,"rgba(186,230,253,.38)");
  }
  sprite("whale",1100+Math.sin(t*.22)*30,226+Math.sin(t*.5)*3,65,Math.sin(t*.4)*.025,.92);
  sprite("dolphin",1208+Math.sin(t*.42+1)*22,235+Math.cos(t*.7)*4,48,Math.sin(t*.6)*.04);
  sprite("fish",1038+Math.sin(t*.65)*12,280+Math.sin(t*1.4)*4,35);
  sprite("turtle",1120+Math.sin(t*.36+2)*25,286+Math.sin(t*1.1)*4,55,Math.sin(t*.8)*.035);
  sprite("octopus",1200+Math.sin(t*.3)*12,294+Math.cos(t)*3,49);
  sprite("seahorse",1245+Math.sin(t*.5)*5,337-5+Math.sin(t*1.3)*4,38);
  sprite("starfish",1044,337+Math.sin(t*.8)*1.5,30);
  sprite("crab",1130+Math.sin(t*.8)*38,344+Math.abs(Math.sin(t*3))*-1.5,35);
  sprite("fish",1190+Math.sin(t*.7+3)*10,343+Math.sin(t*1.2)*2,25);
  const bubble=active("b");
  if(bubble){
    const age=now-bubble.start;
    for(let i=0;i<14;i++){
      const local=age-i*.035;
      if(local<0)continue;
      const x=bubble.x+Math.sin(i*2.4+local*2)*(5+i%4*3);
      const y=bubble.y-local*(35+i%5*9);
      circle(c,x,y,2+i%4,undefined,"rgba(224,242,254,"+Math.max(0,.8-local/2.4*.8)+")");
    }
  }
  c.restore();

  // Hall C: dinosaur on a raised museum plinth.
  for(const side of [-1,1]){
    const sx=292+side*126,sy=512;
    const g=c.createLinearGradient(sx,sy,292,650);
    g.addColorStop(0,"rgba(254,240,180,.20)");g.addColorStop(1,"rgba(254,240,180,.015)");
    c.beginPath();c.moveTo(sx-5,sy);c.lineTo(sx+5,sy);c.lineTo(292+85,650);c.lineTo(292-85,650);c.closePath();
    c.fillStyle=g;c.fill();
  }
  ellipse(c,292,658,108,23,"#0B3155","#BAE6FD");
  ellipse(c,292,649,108,23,"#16466D","#BAE6FD");
  const stomp=active("c");
  let hop=0;
  if(stomp){
    const age=now-stomp.start;
    if(age<.55) hop=Math.sin(age/.55*Math.PI)*13;
    if(age>.35){
      const u=(age-.35)/1.5;
      if(u<1){
        for(let i=0;i<10;i++){
          const side=i%2?1:-1;
          const dx=side*(25+u*(35+i*4));
          const dy=650+(i%3)*3-Math.sin(u*Math.PI)*5;
          circle(c,292+dx,dy,3+u*7,"rgba(226,232,240,"+(.38*(1-u))+")");
        }
      }
    }
  }
  const breathe=1+Math.sin(t*1.6)*.018;
  // Anchor the dinosaur at its feet so breathing and bobbing stay on the plinth.
  c.save();
  c.translate(292,648-hop+Math.sin(t*1.8)*1.5);
  c.rotate(Math.sin(t*1.3)*.018);
  sprite("dino",0,-65,132,0,1,1,breathe);
  c.restore();

  // Hall D: illustrated discovery garden and reading nook.
  c.beginPath();
  c.moveTo(984,548);
  c.bezierCurveTo(1000,502,1100,510,1140,516);
  c.bezierCurveTo(1240,500,1288,530,1286,590);
  c.bezierCurveTo(1296,680,1240,704,1150,698);
  c.bezierCurveTo(1030,710,976,684,980,620);
  c.closePath();
  c.fillStyle="rgba(9,65,77,.94)";c.fill();
  c.setLineDash([7,5]);c.strokeStyle="rgba(167,243,208,.8)";c.lineWidth=1.5;c.stroke();c.setLineDash([]);

  sprite("grass_tuft",1005,680,36);
  sprite("grass_tuft",1264,680,36);
  sprite("flower",1018,565,57,Math.sin(t*1.2)*.07);
  sprite("flower",1260,555,43,Math.sin(t*1.1+1)*.07);
  sprite("sprout_buddy",1135,596-Math.abs(Math.sin(t*1.8))*5,88,Math.sin(t*2.1)*.075);
  sprite("bunny",1018,635+Math.sin(t*1.5)*1.5,55);
  sprite("bear",1250,620+Math.sin(t*1.4+1)*1.5,55);
  sprite("ladybug",1075+Math.sin(t*.5)*5,675,29);
  const frog=active("d");
  let frogHop=0;
  if(frog && now-frog.start<.7) frogHop=Math.sin((now-frog.start)/.7*Math.PI)*22;
  sprite("frog",1138,676-frogHop,43);
  sprite("book",1200,681,32,-.08);
  sprite("butterfly",1090+Math.sin(t*.8)*55,535+Math.sin(t*1.6)*13,34,Math.sin(t*2)*.08);
  sprite("bee",1200+Math.sin(t*.7+1)*35,535+Math.sin(t*1.4+1)*12,29,Math.sin(t*2+1)*.08);
  c.restore();
}
