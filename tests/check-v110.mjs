import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {ALL_EXHIBITS} from '../exhibits.js';
import {createTutorialSequence} from '../puzzle.js';
const root=new URL('../',import.meta.url),source=readFileSync(new URL('level0.js',root),'utf8');
const segment=(from,to)=>source.slice(source.indexOf(from)+from.length,source.indexOf(to));
const goals=JSON.parse(JSON.stringify(Function('return '+segment('export const LEARNING_GOALS=',';\nexport const TABLE_MODELS'))()));
assert.deepEqual(goals.map(g=>g.lines.length),[3,4,4,4,4,4]);
assert.deepEqual(goals.map(g=>g.title),['1 · Erde und Himmelsobjekte','2 · Planetarium (Erde, Sonne, Mond)','3 · Planeten (Sonnensystem)','4 · Mondlandung (Apollo-Programm)','5 · Eroberung des Mars','6 · ISS, Satelliten und Raumsonden']);
const tables=Function('return '+segment('export const TABLE_MODELS=',';\nexport const BENNU_FILE'))();
assert.deepEqual(tables,[[],[],[],['./assets/models/apollo/saturn_v_-_nasa.glb','./assets/models/apollo/Apollo Lunar Module.glb'],['./assets/mars/mars-2020-perseverance-rover.glb','./assets/mars/Ingenuity Mars Helicopter.glb'],['./assets/iss/International Space Station (ISS) (B).glb','./assets/models/Hubble Space Telescope (B).glb']]);
for(const path of tables.flat()){assert(ALL_EXHIBITS.some(e=>e.file===path&&e.detailNode==null));assert.equal(readFileSync(new URL(path,root)).readUInt32LE(0),0x46546c67);}
for(const m of source.matchAll(/['"](\.\/(?:assets|textures)\/[^'"\n]+)['"]/g)){if(m[1]==='./assets/komet.jpg')continue;let dir=root;for(const part of m[1].slice(2).split('/')){assert(readdirSync(dir).includes(part),m[1]);dir=new URL(encodeURIComponent(part)+'/',dir);}}
const stl=readFileSync(new URL('assets/models/Asteroid 101955 Bennu.stl',root));assert(stl.readUInt32LE(80)>0);assert.equal(stl.length,84+50*stl.readUInt32LE(80));
assert(source.includes('ROOM_HALF=10'));assert(source.includes('i<6;i++'));assert(!source.includes('addExhibit('));assert(source.includes('STLLoader'));assert(source.includes('fitModel(ex,{scene:mesh})'));assert(source.includes('size:.45,miniature:true'));assert(source.includes('Kometenbild fehlt: assets/komet.jpg'));
const sequence=createTutorialSequence(7,6);assert(!sequence.visit(0).added);for(let i=0;i<7;i++)assert(sequence.advance(i));for(let i=0;i<6;i++)assert.deepEqual(sequence.visit(i),{added:true,complete:i===5});assert(!sequence.visit(5).added);
console.log('PASS V1.10: sechs Themen/Tische, 23 Lernziele, sechs GLBs, Bennu-STL, Texturpfade, Kometen-Fallback, Tutorial- und Tafel-Sperre.');
