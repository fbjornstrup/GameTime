// The small picture every ready-made lot of Under the Hammer has: a guitar for the guitar, a fish for the tuna.
// It stands beside the question on the lot's card and lies faintly behind it. `lotArt` in `src/auction.mjs` says
// which lot has which.
import {
  Alien, Baseball, Basketball, Bathtub, Bed, Bird, Boat, Bone, Brandy, Bread, Browser, Car, CircleDashed, Cow, Crown, Cylinder,
  DeviceMobile, Diamond, Dress, FilmSlate, Fire, Fish, Flame, Footprints, ForkKnife, FrameCorners, GameController, Grains, Guitar,
  Handbag, HighHeel, Hoodie, HouseLine, Image, Note, Notebook, PaintBrush, Palette, Pants, PersonSimpleSwim, PianoKeys, Pill,
  Planet, Rabbit, Robot, Rocket, Scissors, SoccerBall, Stethoscope, Sticker, Toilet, ToiletPaper, VideoCamera, VinylRecord,
  Volleyball, Watch,
} from "@phosphor-icons/react";
import { lotArt, lotKey } from "./auction.mjs";

const icons = {
  alien: Alien, baseball: Baseball, basketball: Basketball, bath: Bathtub, bed: Bed, bird: Bird, boat: Boat, bone: Bone,
  bread: Bread, briefs: Pants, car: Car, console: GameController, cow: Cow, crown: Crown, doctor: Stethoscope, dress: Dress,
  film: FilmSlate, fire: Fire, fish: Fish, flame: Flame, football: SoccerBall, footprints: Footprints, frame: FrameCorners,
  gem: Diamond, grains: Grains, guitar: Guitar, handbag: Handbag, heel: HighHeel, image: Image, jumper: Hoodie, lunch: ForkKnife,
  note: Note, notebook: Notebook, nothing: CircleDashed, paint: PaintBrush, palette: Palette, phone: DeviceMobile,
  piano: PianoKeys, pill: Pill, planet: Planet, rabbit: Rabbit, record: VinylRecord, robot: Robot, rocket: Rocket,
  scissors: Scissors, sticker: Sticker, swim: PersonSimpleSwim, tin: Cylinder, tissue: ToiletPaper, toilet: Toilet,
  town: HouseLine, video: VideoCamera, volleyball: Volleyball, watch: Watch, web: Browser, whisky: Brandy,
};

// The picture of a lot of ours, or nothing for a lot of the host's and for one this build has no picture for.
export function lotIcon(lot) {
  return lot.own ? null : icons[lotArt[lotKey(lot)]] ?? null;
}
