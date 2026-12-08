/* The performer's own torso and the hand paths that keep clear of it, shared by every form lesson's motion. */
import {clamp,add,sub,scale,norm} from './motion-math.js';
/* The performer's own torso (the jacket), as measured on the shipped avatar mesh in the body frame (pelvis origin, x to
   the side, z forward): half-width, front and back at each height from the hips to the shoulders (tests check this
   against the mesh). A hand target inside it, widened by the hand's own thickness, is moved straight out from the body's
   center line to its surface, with a smooth edge: a fist rests on the hip instead of in it, and a hand crossing the body
   travels round the front of it, not through it. Hands outside are unchanged. */
export const TORSO=Object.freeze([
 {y:-.12,a:.196,f:.120,b:.154},{y:-.08,a:.200,f:.145,b:.158},{y:-.04,a:.207,f:.151,b:.164},{y:0,a:.205,f:.154,b:.160},{y:.04,a:.191,f:.158,b:.144},
 {y:.08,a:.180,f:.161,b:.122},{y:.12,a:.170,f:.163,b:.100},{y:.16,a:.163,f:.165,b:.088},{y:.20,a:.168,f:.168,b:.090},{y:.24,a:.180,f:.172,b:.097},
 {y:.28,a:.188,f:.174,b:.106},{y:.32,a:.195,f:.176,b:.115},{y:.36,a:.195,f:.172,b:.122},{y:.40,a:.195,f:.156,b:.125},{y:.44,a:.185,f:.125,b:.124},{y:.48,a:.130,f:.102,b:.123}
]);
export const HAND_CLEAR=.06;   // m: half the fist's thickness and a little air
export const CHAMBER=[.245,.05,-.02];   // a fist chambered at the hip rests on the side of the waist (belt height), not in it
// Smooth (Catmull-Rom) between the measured slices, leveling off at both ends, so a path scaled by the torso has no corners.
export function torsoAt(y){
 const T=TORSO,n=T.length;if(y<=T[0].y)return T[0];if(y>=T[n-1].y)return T[n-1];
 let i=0;while(T[i+1].y<y)i++;const u=(y-T[i].y)/(T[i+1].y-T[i].y),P=j=>T[j<0?-j:j>n-1?2*(n-1)-j:j];
 const cr=k=>{const p0=P(i-1)[k],p1=T[i][k],p2=T[i+1][k],p3=P(i+2)[k];return .5*(2*p1+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);};
 return {a:cr('a'),f:cr('f'),b:cr('b')};
}
export function clearOfTorso(hand){
 const [x,y,z]=hand,lo=TORSO[0].y-.06,hi=TORSO[TORSO.length-1].y+.06;if(y<=lo||y>=hi)return hand;
 const edge=Math.min(1,(y-lo)/.06,(hi-y)/.06),fade=edge*edge*(3-2*edge),s=torsoAt(y),A=s.a+HAND_CLEAR,F=s.f+HAND_CLEAR,B=s.b+HAND_CLEAR;
 // Along the line from a point 25 cm behind the back (outside the body, so the line is always well defined): it enters
 // the widened torso at the back and leaves at the front or side. A hand between the two is taken to where it leaves,
 // so a hand crossing the body goes round the front of it; a hand outside is unchanged.
 const oz=-B-.25,dx=x,dz=z-oz,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,roots=[];
 for(const [Z,front] of [[F,true],[B,false]]){const qa=(ux/A)**2+(uz/Z)**2,qb=2*oz*uz/Z**2,qc=(oz/Z)**2-1,disc=qb*qb-4*qa*qc;if(disc<0)continue;
  for(const r of [(-qb-Math.sqrt(disc))/(2*qa),(-qb+Math.sqrt(disc))/(2*qa)]){const zz=oz+r*uz;if(r>0&&(front?zz>=0:zz<0))roots.push(r);}}
 if(roots.length<2)return hand;
 const lin=Math.min(...roots),lout=Math.max(...roots),sp=(L-lin)/(lout-lin);   // 0 where it enters, 1 where it leaves
 const w=.25;if(sp<=0||sp>=1+w)return hand;
 const out=sp<=1-w?1:1+(sp-1+w)**2/(4*w),Lnew=L+((lin+out*(lout-lin))-L)*fade;
 return [ux*Lnew,y,oz+uz*Lnew];
}
/* The hand's own length counts too: the middle of the fist (9 cm on along the arm) is taken clear first, then the wrist. */
export function handClear(hand,shoulder){
 const along=norm(sub(hand,shoulder)),middle=add(hand,scale(along,.09)),moved=add(hand,sub(clearOfTorso(middle),middle));
 return clearOfTorso(moved);
}
/* A hand moving between two places near the body travels round the torso, not through it: the angle round the body's
   center line (0 straight ahead, never through the back), the height and the distance out from the widened torso
   surface blend separately. Moves that reach away from the body keep the arc round the shoulder. */
export function torsoRadius(phi,y){const s=torsoAt(y),c=Math.cos(phi),k=clamp((c+.3)/.6,0,1),front=k*k*(3-2*k),A=s.a+HAND_CLEAR,Z=s.b+(s.f-s.b)*front+HAND_CLEAR;return 1/Math.hypot(Math.sin(phi)/A,c/Z);}   // front and back depth blend across the sides
export function aroundTorso(a,b,u,anyHeight=false){
 const cyl=p=>{const phi=Math.atan2(p[0],p[2]);return {phi,y:p[1],n:Math.hypot(p[0],p[2])/torsoRadius(phi,p[1])};},A=cyl(a),B=cyl(b),top=anyHeight?TORSO[TORSO.length-1].y+.06:.40;
 // Only moves that stay between the hips and the chest: a hand rising into the shoulders keeps the shoulder's arc
 // (unless that arc would cut through the body: then up to the top of the jacket).
 if(Math.min(A.n,B.n)>1.6||Math.min(A.n,B.n)<.05||a[1]<TORSO[0].y-.1||b[1]<TORSO[0].y-.1||a[1]>top||b[1]>top||Math.abs(A.phi)>1.75||Math.abs(B.phi)>1.75)return null;   // (and ends in front of or beside the body, not behind it)
 const phi=A.phi+(B.phi-A.phi)*u,y=A.y+(B.y-A.y)*u,n=A.n+(B.n-A.n)*u,r=n*torsoRadius(phi,y);
 return [Math.sin(phi)*r,y,Math.cos(phi)*r];
}
/* Whether a hand path (u from 0 to 1) would take the hand inside the widened torso on the way. */
export function pathCutsTorso(path){
 for(let k=1;k<10;k++){const p=path(k/10),y=p[1];if(y<TORSO[0].y||y>TORSO[TORSO.length-1].y)continue;
  if(Math.hypot(p[0],p[2])<torsoRadius(Math.atan2(p[0],p[2]),y))return true;}
 return false;
}
