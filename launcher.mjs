export function chooseRuntime(ua){return /(?:Chrome|Chromium|Edg)\//.test(ua)&&!/Android|Mobile|iPhone|iPad|CriOS/i.test(ua)?'SingleThreadedJit':'SingleThreaded'}
export async function prepareLaunch({fetcher=fetch,ua=navigator.userAgent,wasm=typeof WebAssembly!=='undefined',origin=location.origin}={}){
 if(!wasm)throw Error('Thiết bị không hỗ trợ WebAssembly.');
 let response=await fetcher('/game-manifest.json',{cache:'no-store'});
 if(!response.ok)throw Error('Chưa có cấu hình game hợp lệ.');
 const manifest=await response.json();
 if(manifest.status!=='ready'||manifest.verified!==true)throw Error('Chưa thể chơi PES 2013: thiếu gói game đầy đủ đã được cấp quyền và kiểm chứng. Bạn không cần cấu hình CPU hay Windows.');
 if(typeof manifest.archive!=='string'||!/^\/games\/[A-Za-z0-9_-]+\.zip$/.test(manifest.archive)||!/^[A-Za-z0-9_-]+\.exe$/i.test(manifest.executable))throw Error('Cấu hình game không hợp lệ.');
 const exists=await fetcher(manifest.archive,{method:'HEAD',cache:'no-store'});if(!exists.ok||!/zip|octet-stream/i.test(exists.headers.get('content-type')||''))throw Error('Không tìm thấy gói game.');
 const u=new URL('/runtime/'+chooseRuntime(ua)+'/boxedwine.html',origin);u.searchParams.set('rootBase','/runtime/');u.searchParams.set('root','boxedwine.zip');u.searchParams.set('appBase','/games/');u.searchParams.set('app',manifest.archive.split('/').pop());u.searchParams.set('p',manifest.executable);u.searchParams.set('auto','true');return u.href;
}
