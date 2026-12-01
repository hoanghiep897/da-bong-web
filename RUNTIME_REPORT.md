# Runtime validation — 2026-12-01
- Phase 3 CPU fixtures executed in Vercel Sandbox (Node 24.22.3): 6/6 PASS.
- Official BoxedWine 26R1.0 Web archive downloaded and inspected: bundled release notes explicitly say no WebGL conversion of OpenGL/Direct3D in that release. Rejected for PES.
- Upstream master build 150 (commit 0fa70a84992fb5bf638f05eaf889e0b465282d90) downloaded. Build index reports SUCCESS; contains ST and ST JIT WASM. Latest upstream WineD3D WebGL changes are promising, but PES compatibility is unverified.
- Pinned Wine 11 web filesystem revision 48 downloaded; unzip integrity test passed. Build script verifies both archive SHA256 values.
- No PES binaries or assets are hosted. The uploaded APK contains a PE executable, but not full match data; a legally usable PC game folder is required. The Windows runtime is not an Android APK runner.
- New runtime launcher stages upstream WASM and Wine filesystem at build time, and selects local folder storage on supported browsers. JIT does not work on Safari per upstream documentation.
- Actual PES launch, D3D9 rendering, audio, FPS and full match: NOT TESTED / NOT COMPLETE. Sandbox expired before end-to-end browser test.
- Source for the distributed upstream components: https://github.com/danoon2/Boxedwine/tree/0fa70a84992fb5bf638f05eaf889e0b465282d90 and its tools/buildWine build scripts; upstream artifact index https://boxedwine.org/builds/#master.
