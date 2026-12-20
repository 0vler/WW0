// ================= vehicles =================
// Every player drives a vehicle. Today that is always a tank; boats and planes get their own entry here later.
// A vehicle kind says how big it is, how fast it moves and turns, which level it is on, how it drives and how it looks.
// Game code asks vk(t) instead of reading the tank numbers in TUNE directly, so a new kind only needs a new entry.
const VEHICLES={
  tank:{n:'Tank',
    radius:()=>TUNE.radius,// collision circle
    speed:()=>TUNE.speed,turn:()=>TUNE.turn,accel:()=>TUNE.accel,turret:()=>TUNE.turretTurn,
    layer:0,// 0 = low (ground and water), 1 = high (the air). Only things on the same level touch each other.
    drive(t,I,dt){if(!aimOn())tankDrive(t,I,dt);else freeDrive(t,I,dt)},
    draw(g,t){drawTankBody(g,t)}}
};
const vk=t=>VEHICLES[t&&t.vk]||VEHICLES.tank;
