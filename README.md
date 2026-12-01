# PES 2013 Browser Port Lab

Phase 1: browser capability checks, local ZIP/APK central-directory inspection, and a minimal actual WASM arithmetic test. No PES gameplay is implemented. The CPGZ wrapper must be unpacked first.

## Verified APK evidence
`assets/pes/pes2013_limpo.exe`, `lib/arm64-v8a/libpes2013.so` (107382672 bytes, ELF64 AArch64). DT_NEEDED: libdxvk_d3d9.so, libvulkan.so, libmediandk.so, libandroid.so, liblog.so, libOpenSLES.so, libGLESv2.so, libEGL.so, libdl.so, libm.so, libc.so. Bundled notice describes a custom Android runtime and separate game data. Native code cannot be directly loaded as WASM.

## Next gates
1. Obtain authorized runtime/recompiler source and game data; identify entry points and ABI.
2. Build a small translated x86 execution fixture and compare CPU/memory semantics.
3. Implement and test Win32 and D3D9 compatibility against independent fixtures.
4. Boot original engine only after gates pass. No game binaries or assets distributed here.

Run locally: `python3 -m http.server 8000`. Static Vercel deployment uses vercel.json. Browser isolation requires the configured headers.

## Phase 2
PE32 loader maps the original x86 image and enumerates imported DLL functions. The bounded JavaScript interpreter handles a small subset of integer instructions, stack operations and conditional branches, and explicitly stops on unsupported instructions or external Win32 calls. It is not a complete emulator or a WASM recompiler.
The supplied executable's image base is 0x400000, entry 0x4d81bb and image size 0x189a000. The static import table contains 17 DLLs; graphics dependencies include d3d9.dll and d3dx9_30.dll. Android's ELF library uses a different ABI and cannot replace those imports in the browser.
Select the local APK (ZIP) or extracted EXE in the browser. No copyrighted binaries are hosted or transmitted.
