# ECHO credits

## Hub soundtrack

**Quiet Village 1** by **HoliznaCC0**, *Gamer Soundtrack: Quiet Towns* (2023), duration 3:33, instrumental.

- [Official Free Music Archive track and license](https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-1/)
- [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)

The project owner provided the selected MP3; it is included byte-for-byte as `echo/audio/quiet-village-1.mp3`. Its supplied filename and measured duration of 213.960 seconds match the selected track; it has no ID3 title/artist field. No other recording was added. The official FMA page displays the CC0 designation. See `echo/audio/README.md` for file verification and SHA-256.

## Game sound effects (v6)

**SpritePilot**, CC0 1.0: [Movement](https://spritepilot.com/free-game-assets/sound-effects/movement) (stone and wood footsteps), [Ambient](https://spritepilot.com/free-game-assets/sound-effects/ambient) (campfire), [Interface](https://spritepilot.com/free-game-assets/sound-effects/interface) (page turn, click, menu open/close). Official downloads are freely available. Individual stone and wood footfalls were trimmed from the WAV runs, short fades were applied and the clips encoded to Ogg Vorbis. The five other Ogg files are original downloads. See `echo/audio/sfx/README.md` for direct asset links and checksums. No additional music.

## Browser-local neural voice (v7)

No audio recordings, voice model weights or third-party JS/WASM binaries are bundled for the neural feature. When explicitly selected, the browser fetches pinned, openly available inference runtimes and model artifacts:

- **OpenAI Whisper**, multilingual Small (default, larger download) and Base (lighter): [upstream Small](https://huggingface.co/openai/whisper-small), [upstream Base](https://huggingface.co/openai/whisper-base), both Apache-2.0 on Hugging Face; [ONNX Small](https://huggingface.co/onnx-community/whisper-small/tree/36050c46d777d46dc4b5f43f6d90574fc38f8732) and [ONNX Base](https://huggingface.co/onnx-community/whisper-base/tree/27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c).
- [Hugging Face Transformers.js 3.8.1](https://github.com/huggingface/transformers.js), Apache-2.0; the published package is loaded from jsDelivr.
- **Piper Denis Russian voice**, [pinned model card](https://huggingface.co/diffusionstudio/piper-voices/blob/840e38a7e26d813bd6221b78cfbaefa3585b3f71/ru/ru_RU/denis/medium/MODEL_CARD): dataset CC0 from Nabu Casa/OHF Voice. [Piper voice repository](https://huggingface.co/diffusionstudio/piper-voices) declares MIT. No audio sample from the voice repository is bundled.
- [Mintplex Labs Piper TTS Web 1.0.5](https://github.com/Mintplex-Labs/piper-tts-web) (MIT), [Diffusion Studio Piper WASM 1.0.0](https://github.com/diffusion-studio/piper-wasm) (package MIT; phonemization by eSpeak NG), [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime) (MIT). Their public CDN distributions remain subject to upstream notices and licenses; no third-party binaries are redistributed by ECHO.
- Temporary integration test speech: [Google FLEURS Russian validation corpus](https://huggingface.co/datasets/google/fleurs) (CC BY 4.0); not included in the repository or deployed site.

## Faster recognition (v8)
Optional [multilingual Whisper Tiny](https://huggingface.co/openai/whisper-tiny) (Apache-2.0) is loaded from [the pinned ONNX conversion](https://huggingface.co/onnx-community/whisper-tiny/tree/ff4177021cc41f7db950912b73ea4fdf7d01d8e7) only if selected. Base and Small versions and all Piper/music/SFX licenses and assets are unchanged.

## v11: Пепельный архив / Ash Archive
Original ECHO level, room graphics, top-down heroine/monster sprites and electronic instrumental **Ash Archive** composed specifically for this project (148 BPM, 48 bars, 77.84 s). The music is synthesized from original patterns and includes no borrowed melodies, samples or recordings. Its composition source is `tools/compose_ash_archive.py`. Exact bundled MP3 SHA-256: `f6c6539b465755248915f4eb865281891ea4df84ae99e32ad7e33baf46bbdcb8`.
Original nonmusical synthesized slash/dash/impact effects (`archive-*.ogg`) added to the existing CC0 effects collection. No Hotline Miami music, images, characters, maps or other game assets were used.

## v12 — redesigned action levels / Black Relay
The original v11 soundtrack Ash Archive was superseded by **Black Relay**, an original instrumental composed specifically for ECHO (140 BPM, 109.74 s, dark electronic club/techno rhythm). No downloaded samples, copied melodies or protected recordings. The old MP3 and composition script are no longer in the v12 package; previous versions retain their original track. Exact new MP3 SHA-256: `a7782b82c9904c40c930023e23a4a07099c53bc4ea143fe7a4e5e9cfefe14f6f`; original synthesis source `tools/compose_black_relay.py`.
Original action sprites and props created for ECHO as transparent generated artwork: `echo/art/action_*.webp` (12 props, 5 actor sprites). Original room designs and renderer: `echo/action-layout.js`. No Hotline Miami artwork, layouts, soundtrack, or third-party game resources used. Existing hub music and existing sound effects are unchanged.

## v13 — directional heroine and expedition continuity
Original approved Strannitsa side and rear character art from ECHO's hub is reused byte-identically as `echo/art/action_hero.webp` and `echo/art/action_hero_up.webp`. New front directional sprite `echo/art/action_hero_down.webp` was generated using the project owner's approved character concept reference, matching the dark plum jacket, beige hood, cargo trousers, headphones around neck, satchel and red-haired bun. No reference sheet is included in the repository. Sword and effects are separate code-drawn layers; body sprites never rotate. Black Relay and all existing audio are unchanged.

## v19 — original contact effects
Three new short, dry blade-contact variations, `echo/audio/sfx/archive-contact-1.ogg`, `archive-contact-2.ogg` and `archive-contact-3.ogg`, are original nonmusical procedural ECHO audio. Low falling impact, filtered-noise transient, short inharmonic metallic resonances; no samples or recordings. Deterministic generator source: `tools/compose_archive_contacts.py`. The existing separate `archive-slash.ogg` remains the whiff/swing cue.

## v20 — reworked original contact effects
All three `archive-contact-*.ogg` contact variations have been replaced with newly synthesized, original nonmusical monster-impact foley: a heavy short body thump, dense damped filtered noise, irregular dry slice transient and quick decay. No metallic ringing, recorded material, samples or third-party audio. Reproduce with the updated deterministic `tools/compose_archive_contacts.py`; the separate original `archive-slash.ogg` whiff cue is unchanged.

**Iron Vespers** — original ECHO second-floor instrumental, 154 BPM, 56 bars, approximately 87.27 seconds; synthesized industrial/electro percussion, bass and harmonic patterns without borrowed melodies, samples or recordings. First-floor Black Relay and the hub recording remain byte-identical. Original generator: `tools/compose_second_floor.py`; exact `echo/audio/second-floor.mp3` SHA-256 `4c24c65ddbc8f7906115d6ed09fea719a3f54001627223a65bbfb793f4736894`.

## v21 — Собор резонанса
Original ECHO first-person WebGL arena layouts, procedural geometry, low-poly monster, fantasy weapon/hand and effect meshes (`echo/fps-layout.js`, `echo/fps-render.js`, `echo/fps-art.js`), and original nonmusical synthesised foley (`echo/audio/sfx/fps-*.ogg`, reproducible source `tools/compose_fps_effects.py`). No third-party game assets, maps, code, recordings or music are used. Previously composed original Iron Vespers is reused without modification in the new expedition. Hub and Ash Archive audio/art remain unchanged.

## v21.1 — Choir Breaker
Original instrumental industrial metal score for the Cathedral, generated for ECHO with OpenAI Sound. 80 s, MP3, 192 kb/s. Replaces Iron Vespers in the Cathedral only.
