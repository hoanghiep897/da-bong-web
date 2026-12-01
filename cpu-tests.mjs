import {loadPE,tracePE} from './pe.mjs';
export function fixture(code){
 const b=new ArrayBuffer(1024),v=new DataView(b),a=new Uint8Array(b);
 const w=(p,x)=>v.setUint16(p,x,true),d=(p,x)=>v.setUint32(p,x,true);
 w(0,0x5a4d);d(60,128);d(128,0x4550);w(132,0x14c);w(134,1);w(148,224);
 const o=152;w(o,0x10b);d(o+16,4096);d(o+28,0x400000);d(o+56,8192);d(o+60,512);d(o+92,16);
 const s=o+224;a.set(new TextEncoder().encode('.text'),s);d(s+8,512);d(s+12,4096);d(s+16,512);d(s+20,512);d(s+36,0x60000020);a.set(code,512);return b;
}
export function runTests(){
 const cases=[
 ['MOV / ADD / PUSH / POP',[0xb8,40,0,0,0,0x83,0xc0,2,0x50,0x59,0xcc],r=>r.registers[0]===42&&r.registers[1]===42&&r.reason.includes('Unsupported opcode')],
 ['XOR / conditional jump',[0x31,0xc0,0x74,5,0xb8,9,0,0,0,0xb9,42,0,0,0,0xcc],r=>r.registers[0]===0&&r.registers[1]===42],
 ['CALL / RET',[0xe8,1,0,0,0,0xcc,0xb8,42,0,0,0,0xc3],r=>r.registers[0]===42&&r.reason.includes('00401005')],
 ['Instruction budget',[0xeb,0xfe],r=>r.log.length===128&&r.reason==='Instruction budget reached'],
 ['Unknown opcode',[0xcc],r=>r.log.length===0&&r.reason.includes('Unsupported opcode')]
 ];
 let results=cases.map(([name,code,check])=>{try{return {name,pass:check(tracePE(loadPE(fixture(code))))}}catch(e){return {name,pass:false,error:e.message}}});
 try{loadPE(new ArrayBuffer(4));results.push({name:'Reject truncated PE',pass:false})}catch{results.push({name:'Reject truncated PE',pass:true})}
 return results;
}
