import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {ALL_EXHIBITS} from '../exhibits.js';
const required= [
  "assets/iss/International Space Station (ISS) (B).glb",
  "assets/iss/cassini-huygens-a.glb",
  "assets/models/Hubble Space Telescope (B).glb",
  "assets/models/Cloud-Aerosol Lidar and Infrared Pathfinder Satellite (CALIPSO).glb",
  "assets/models/Advanced Crew Escape Suit.glb",
  "assets/models/apollo/saturn_v_-_nasa.glb",
  "assets/models/apollo/Apollo Lunar Module.glb",
  "assets/mars/mars-2020-perseverance-rover.glb",
  "assets/mars/nasa-opportunity-rover.glb",
  "assets/mars/mars-exploration-rover-spirit-and-opportunity.glb",
  "assets/mars/mars-sojourner-rover-model.glb",
  "assets/mars/Ingenuity Mars Helicopter.glb",
  "assets/mars/24881_Mars_1_6792.glb",
  "assets/mars/24878_Phobos_1_1000.glb",
  "assets/mars/24879_Deimos_1_1000.glb"
];
for(const path of required){assert(ALL_EXHIBITS.some(e=>e.file==='./'+path),path);let dir=new URL('../',import.meta.url);for(const segment of path.split('/')){assert(readdirSync(dir).includes(segment),path);dir=new URL(encodeURIComponent(segment)+'/',dir);}const url=new URL(path,'https://example.test/planetarium/');assert.equal(decodeURIComponent(url.pathname),'/planetarium/'+path);}
const loader=readFileSync(new URL('../model-loader.js',import.meta.url),'utf8');assert(loader.includes('meta.miniature?Math.max(s.x,s.y,s.z)'));assert(loader.indexOf('setDecoderPath(DRACO_PATH)')<loader.indexOf('setDRACOLoader(decoder)'));assert(loader.includes('new URL(file,document.baseURI)'));
const mini=readFileSync(new URL('../level0.js',import.meta.url),'utf8');assert(mini.includes('size:.45,miniature:true'));assert(mini.includes('pivot.position.set(x,TOP,0)')&&mini.includes('TOP=.8'));assert(!/issFallback|function rover\(|function rocket\(/.test(mini));
console.log('PASS V1.09: verbindliche Dateinamen, URL-Kodierung, gemeinsame Draco-Konfiguration, Miniaturmass und Tischhöhe.');
