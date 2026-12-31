# Hub soundtrack

**Quiet Village 1** — **HoliznaCC0**, album *Gamer Soundtrack: Quiet Towns*, duration 3:33 (2023).

Official CC0 listing: https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-1/

License: https://creativecommons.org/publicdomain/zero/1.0/

`quiet-village-1.mp3` is the project owner's supplied selected MP3. It is included byte-for-byte, with no alterations or substitutes. Media inspection: MPEG Layer III, stereo 48 kHz, 320 kbps, duration 213.960 seconds, 8,559,565 bytes; source filename and duration match the selected track. The file has no ID3 title or artist field, so the exact recording identity is supported by the owner's selection and filename/duration, not an independent audio fingerprint comparison with FMA.

SHA-256: `f0d70f0960fba21e6eaec7a3a15d7f57582d296d4635bbbee9557a99ca6aa654`.

The CC0 listing and album description are the licensing source. Do not copy streaming audio, purchase without permission, or substitute another work. `node build.cjs` embeds this file into the autonomous HTML and references the same-origin asset in the static website entry point. The game has no streaming music URLs.

## Ash Archive (v11)
Original electronic soundtrack composed for the separate action level; 148 BPM, 48 bars, 77.84 s. It plays only in the expedition; existing persisted music mute/volume applies. No network request for standalone audio. The exact selected MP3 is `ash-archive.mp3` (SHA-256 `f6c6539b465755248915f4eb865281891ea4df84ae99e32ad7e33baf46bbdcb8`). Original synthesis source: `tools/compose_ash_archive.py` (requires NumPy/SciPy; run script to render WAV next to it, then use FFmpeg for encoder output, do not commit intermediate WAV).

## Black Relay (v12, current action soundtrack)
Replaces the v11 Ash Archive track. Original 140 BPM dark warehouse electro-techno instrumental composed for ECHO, duration approximately 109.74 seconds. No third-party recordings or samples. Exact `black-relay.mp3` SHA-256 `a7782b82c9904c40c930023e23a4a07099c53bc4ea143fe7a4e5e9cfefe14f6f`. Synthesis source: `tools/compose_black_relay.py`. The hub recording is byte-identical to earlier versions.
