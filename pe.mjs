// Minimal, bounded PE32 loader and x86 interpreter. No native execution or host API calls.
const hex=n=>"0x"+(n>>>0).toString(16).padStart(8,"0");
export function loadPE(buffer){
 const f=new DataView(buffer), need=(p,n)=>{if(!Number.isSafeInteger(p)||p<0||p+n>f.byteLength)throw Error("Truncated PE");};
 const u16=p=>(need(p,2),f.getUint16(p,true)),u32=p=>(need(p,4),f.getUint32(p,true));
 if(u16(0)!==0x5a4d)throw Error("Not MZ");const p=u32(60);
 if(u32(p)!==0x4550||u16(p+4)!==0x14c)throw Error("Only x86 PE32 supported");
 const count=u16(p+6),opt=p+24,len=u16(p+20);if(len<112||u16(opt)!==0x10b||count>96)throw Error("Invalid optional header");
 const base=u32(opt+28),entry=u32(opt+16),size=u32(opt+56),headers=u32(opt+60);
 if(size<4096||size>128*1024*1024||entry>=size||headers>size||base+size>0xffffffff)throw Error("Invalid image bounds");
 need(0,headers);const mem=new Uint8Array(size);mem.set(new Uint8Array(buffer,0,headers));const sections=[];
 for(let i=0;i<count;i++){const s=opt+len+i*40;need(s,40);const name=new TextDecoder().decode(new Uint8Array(buffer,s,8)).split("\0")[0],va=u32(s+12),raw=u32(s+16),off=u32(s+20),vs=u32(s+8),flags=u32(s+36);
 if(va+Math.max(raw,vs)>size)throw Error("Section outside image");if(raw){need(off,raw);mem.set(new Uint8Array(buffer,off,raw),va)}sections.push({name,va,raw,vs,flags});}
 const m=new DataView(mem.buffer),imports=new Map();const read=(a)=>{if(a<0||a+4>size)throw Error("Invalid RVA");return m.getUint32(a,true)};
 const str=(a)=>{if(a<0||a>=size)throw Error("Invalid string RVA");let s="";for(let i=a;i<Math.min(size,a+1024);i++){if(!mem[i])return s;s+=String.fromCharCode(mem[i])}throw Error("Unterminated string")};
 const dir=u32(opt+104),ds=u32(opt+108);if(dir){if(dir+ds>size)throw Error("Invalid import directory");
 for(let d=dir;d+20<=dir+ds;d+=20){const orig=read(d),name=read(d+12),iat=read(d+16);if(!name&&!iat&&!orig)break;if(!iat||!name)throw Error("Invalid import descriptor");const dll=str(name);
 for(let i=0;i<8192;i++){let t=read((orig||iat)+4*i);if(!t)break;if(iat+4*i+4>size)throw Error("Invalid IAT");imports.set(base+iat+4*i,dll+"!"+((t&0x80000000)?"#"+(t&65535):str(t+2)));}}}
 return {base,entry:base+entry,mem,sections,imports};
}
export function tracePE(image,limit=128){
 const {base,mem,imports}=image,view=new DataView(mem.buffer),stack=new Uint8Array(65536),sv=new DataView(stack.buffer),sb=0x70000000,r=new Uint32Array(8);r[4]=sb+stack.length;let pc=image.entry,z=false,log=[],reason="Instruction budget reached";
 const region=(a,n)=>{a>>>=0;if(a>=base&&a+n<=base+mem.length)return [view,a-base];if(a>=sb&&a+n<=sb+stack.length)return [sv,a-sb];throw Error("Unmapped address "+hex(a))};
 const read=(a)=>{const [v,o]=region(a,4);return v.getUint32(o,true)},write=(a,x)=>{const [v,o]=region(a,4);v.setUint32(o,x,true)};
 const byte=()=>{const a=pc++;if(!image.sections.some(s=>(s.flags&0x20000000)&&a>=base+s.va&&a<base+s.va+Math.max(s.raw,s.vs)))throw Error("Non-executable address "+hex(a));return mem[a-base]};
 const imm=()=> (byte()|byte()<<8|byte()<<16|byte()<<24)>>>0, i8=()=>byte()<<24>>24;
 const push=x=>{r[4]-=4;write(r[4],x)},pop=()=>{const x=read(r[4]);r[4]+=4;return x};
 const operand=()=>{let b=byte(),mod=b>>6,reg=b>>3&7,rm=b&7;if(mod===3)return {reg,get:()=>r[rm],set:x=>r[rm]=x};let a;if(rm===4){let s=byte(),idx=s>>3&7,br=s&7;a=(idx===4?0:r[idx]<<(s>>6))+(br===5&&mod===0?imm():r[br]);}else a=rm===5&&mod===0?imm():r[rm];if(mod===1)a+=i8();if(mod===2)a+=imm();a>>>=0;return {reg,address:a,get:()=>read(a),set:x=>write(a,x)}};
 for(let i=0;i<Math.min(limit,1000);i++){const start=pc;try{let op=byte(),name="";
 if(op===0xe8){let d=imm();push(pc);pc=(pc+d)>>>0;name="CALL "+hex(pc)}
 else if(op===0xe9||op===0xeb){let d=op===0xe9?imm():i8();pc=(pc+d)>>>0;name="JMP "+hex(pc)}
 else if(op===0x74||op===0x75){let d=i8();if(z===(op===0x74))pc=(pc+d)>>>0;name="Jcc"}
 else if(op>=0x50&&op<=0x57){push(r[op-0x50]);name="PUSH reg"}
 else if(op>=0x58&&op<=0x5f){r[op-0x58]=pop();name="POP reg"}
 else if(op>=0xb8&&op<=0xbf){r[op-0xb8]=imm();name="MOV reg, imm"}
 else if(op===0x68||op===0x6a){push(op===0x68?imm():i8());name="PUSH imm"}
 else if(op===0xa1){r[0]=read(imm());name="MOV EAX, [addr]"}
 else if(op===0xa3){write(imm(),r[0]);name="MOV [addr], EAX"}
 else if(op===0x8b||op===0x89||op===0x8d||op===0x3b||op===0x85||op===0x33){let a=operand();if(op===0x8b)r[a.reg]=a.get();else if(op===0x89)a.set(r[a.reg]);else if(op===0x8d){if(a.address===undefined)throw Error("Invalid LEA");r[a.reg]=a.address}else if(op===0x3b)z=r[a.reg]===a.get();else if(op===0x85)z=(r[a.reg]&a.get())===0;else {r[a.reg]^=a.get();z=r[a.reg]===0}name=({139:"MOV",137:"MOV",141:"LEA",59:"CMP",133:"TEST",51:"XOR"})[op]}
 else if(op===0x83){let a=operand(),v=i8(),x=a.get();if(a.reg===0)x+=v;else if(a.reg===4)x&=v;else if(a.reg===5)x-=v;else if(a.reg===7){z=(x>>>0)===(v>>>0);x=null}else throw Error("Unsupported group 83");if(x!==null){a.set(x);z=(x>>>0)===0}name="ALU imm8"}
 else if(op===0xf7){let a=operand();if(a.reg!==2)throw Error("Unsupported F7");a.set(~a.get());name="NOT"}
 else if(op===0xff){let a=operand();if(a.reg!==2)throw Error("Unsupported FF");if(imports.has(a.address)){reason="Unimplemented Win32 import: "+imports.get(a.address);log.push(hex(start)+"  CALL "+imports.get(a.address));break}throw Error("Unsupported indirect call")}
 else if(op===0xc3){pc=pop();name="RET"}
 else if(op===0x31){let a=operand();let x=(a.get()^r[a.reg])>>>0;a.set(x);z=x===0;name="XOR r/m, reg"}
 else if(op===0xc7){let a=operand();if(a.reg!==0)throw Error("Unsupported C7");a.set(imm());name="MOV r/m, imm"}
 else if(op===0xc9){r[4]=r[5];r[5]=pop();name="LEAVE"}
 else if(op===0x0f){let ext=byte();if(ext!==0x84&&ext!==0x85)throw Error("Unsupported 0F opcode "+hex(ext));let d=imm();if(z===(ext===0x84))pc=(pc+d)>>>0;name="Jcc near"}
 else if(op===0x90)name="NOP";else throw Error("Unsupported opcode "+hex(op));
 log.push(hex(start)+"  "+name);
 }catch(e){reason=e.message+" at "+hex(start);break}}
 return {log,reason,registers:Array.from(r)};
}
