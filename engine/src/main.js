import { boot } from './boot.js';
import { SCENES } from '@deck/scenes/index.js';
import { TRANSITIONS } from './transitions/index.js';
import { createAudio } from './audio/audio.js';
const beats = {}, beds = {}; for (const s of SCENES) { beats[s.id] = s.beats.length; beds[s.id] = s.bed || s.id; }
boot({ scenes: SCENES, transitions: TRANSITIONS, audio: createAudio({ beats, beds }) });
