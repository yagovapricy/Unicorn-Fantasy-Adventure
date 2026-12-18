# Audio Asset Architecture & Optional External Music Guide

## Current Implementation (Zero-404 Guaranteed)
All 50 page music tracks (5 selectable genres × 10 pages) and all gameplay sound effects currently run on a **100% procedural Web Audio Polyphonic Synthesizer (`src/audio/MusicEngine.ts`)**. This guarantees instant playback with zero 404 console errors, smooth gain crossfades, and strict browser autoplay compliance.

## Optional External Audio Directory Structure
If you wish to replace or supplement synthesized tracks with licensed `.mp3` or `.ogg` stems, place them in `public/audio/<pageId>/<category>.mp3`:

```text
public/
  audio/
    menu/
      magical-fantasy.mp3
      adventure.mp3
      epic-cinematic.mp3
      chill-dreamy.mp3
      dark-mystery.mp3
    selection/ ...
    customization/ ...
    worlds/ ...
    gameplay/ ...
    missions/ ...
    powerups/ ...
    achievements/ ...
    progression/ ...
    settings/ ...
```

### Recommended Royalty-Free Licensing Sources
- **Incompetech (Kevin MacLeod)** — CC BY 4.0 (attribution)
- **OpenGameArt.org** — CC0 / CC BY 3.0 fantasy & orchestral loops
- **Freesound.org** — CC0 ambient pads & sound effects
