/* Taegeuk Il Jang's twenty poses, moved by the same engine as every other form lesson (form-motion.js): the same stances,
   steps, techniques and kicks. The lesson keeps its own page, pose names and counts (js/lessons/taegeuk-1-data.js): each front
   kick and the punch after it are two poses, and the two low blocks that are followed at once by a punch are one pose with both. */
import {POSES} from '../lessons/taegeuk-1-data.js';
import {createFormMotion} from './form-motion.js';
const step=(n,turn,heading,stance,lead,actions,more={})=>({n,turn,heading,stance,lead,footAction:'step-'+lead,actions:actions.map(([type,side])=>({type,side})),...more});
const motion=createFormMotion({
 id:'taegeuk-1',tradition:'wt',movementCount:18,firstWait:1.5,wait:.7,closingWait:.7,closingTime:3.6,strike:1.1,closes:true,
 return:{step:'left',turn:180},
 sequence:[
  step(1,90,90,'walking','left',[['low-block','left']]),
  step(2,0,90,'walking','right',[['middle-punch','right']]),
  step(3,-180,-90,'walking','right',[['low-block','right']]),
  step(4,0,-90,'walking','left',[['middle-punch','left']]),
  step(5,90,0,'front','left',[['low-block','left'],['middle-punch','right']],{combo:true,seconds:5.7}),
  step(7,-90,-90,'walking','right',[['inside-block','left']]),
  step(8,0,-90,'walking','left',[['middle-punch','right']]),
  step(9,180,90,'walking','left',[['inside-block','right']]),
  step(10,0,90,'walking','right',[['middle-punch','left']]),
  step(11,-90,0,'front','right',[['low-block','right'],['middle-punch','left']],{combo:true,seconds:5.7}),
  step(13,90,90,'walking','left',[['high-block','left']]),
  step(14,0,90,'walking','right',[['front-kick','right'],['middle-punch','right']],{footAction:'land-right'}),
  step(15,-180,-90,'walking','right',[['high-block','right']]),
  step(16,0,-90,'walking','left',[['front-kick','left'],['middle-punch','left']],{footAction:'land-left'}),
  step(17,-90,180,'front','left',[['low-block','left']]),
  step(18,0,180,'front','right',[['middle-punch','right']],{kihap:true}),
 ].map(e=>({seconds:4.1,...e})),
});
if(motion.CHAPTERS.length!==POSES.length)throw new Error('Taegeuk 1 has one pose for each of its names');
export const CHAPTERS=Object.freeze(motion.CHAPTERS.map(c=>Object.freeze(c))),DURATION=motion.DURATION;
export const {indexAtTime,poseAtTime,poseAtIndex,referencePlans,narrationSampler,movementSampler}=motion;
