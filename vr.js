// VALENCE — walking and pointing in a VR headset (Meta Quest and other WebXR headsets).
//
// In a headset A-Frame hands the camera over to the headset, so the keyboard-and-touch walking used on a screen
// can't move you. Instead the visitor stands on an invisible "rig" (the #rig entity in index.html) and this
// component slides the rig around:
//   LEFT thumbstick   walk in the direction you are looking (push forward / back / sideways)
//   RIGHT thumbstick  turn in steps (flick left or right)
//   TRIGGER           click what the controller's beam points at (open a label, press READ MORE, ...)
// The same walls and doorways apply as on a screen (ROOM.clampToWalkable in room.js), so nobody walks through stone.
// Nothing here runs outside a headset: on a screen the rig stays still at the room's origin.
AFRAME.registerComponent('vr-locomotion', {
  schema: {
    speed: { default: 2.0 },        // walking speed, metres per second
    snapDegrees: { default: 30 },   // how far one flick of the right stick turns you
    margin: { default: 0.6 },       // how close to a wall your head may come (a little closer than on a screen is fine)
  },

  init: function () {
    const THREE = AFRAME.THREE;
    this.scene = this.el.sceneEl;
    this.viewer = document.getElementById('viewer');
    this.last = { x: 0, z: 0, yaw: 0 };         // where the on-screen visitor stood, so the headset starts in the same spot
    this.head = new THREE.Vector3();
    this.fwd = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
    this.turnLatched = false;
    this.hands = [...document.querySelectorAll('[data-vr-hand]')];

    const setHands = on => this.hands.forEach(h => {
      h.object3D.visible = on;
      h.setAttribute('raycaster', 'enabled', on);
    });
    setHands(false);

    this.scene.addEventListener('enter-vr', () => {
      const L = this.last, o = this.el.object3D;
      o.position.set(L.x, 0, L.z);              // the headset measures height from the real floor, so the rig stands on the floor
      o.rotation.set(0, L.yaw, 0);
      this.inVR = true; this.turnLatched = false;
      setHands(true);
    });
    this.scene.addEventListener('exit-vr', () => {
      this.inVR = false;
      setHands(false);
      const x = this.head.x, z = this.head.z, o = this.el.object3D, v = this.viewer;
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
      // A-Frame puts the camera back where it was before the headset went on; move it to where the visitor ended up.
      setTimeout(() => { if (v && this.head.lengthSq()) { v.object3D.position.x = x; v.object3D.position.z = z; } }, 60);
    });
  },

  tick: function (time, dt) {
    const scene = this.scene, ROOM = window.VALENCE_ROOM;
    const vrNow = scene.is('vr-mode') && scene.renderer && scene.renderer.xr && scene.renderer.xr.isPresenting;
    if (!vrNow) {                                // on a screen: just remember where the visitor stands
      const p = this.viewer.object3D.position;
      this.last.x = p.x; this.last.z = p.z; this.last.yaw = this.viewer.object3D.rotation.y;
      return;
    }
    if (!scene.camera) return;
    const o = this.el.object3D, cam = scene.camera, step = Math.min(dt || 16, 60) / 1000;

    // 1. Read the thumbsticks.
    let moveX = 0, moveY = 0, turn = 0;
    const session = scene.renderer.xr.getSession && scene.renderer.xr.getSession();
    if (session) {
      for (const src of session.inputSources) {
        const gp = src.gamepad; if (!gp) continue;
        const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0];
        if (src.handedness === 'right') turn = ax[0];
        else { moveX = ax[0]; moveY = ax[1]; }   // left hand (or an unlabelled single controller) walks
      }
    }
    const dead = 0.2;
    if (Math.abs(moveX) < dead) moveX = 0;
    if (Math.abs(moveY) < dead) moveY = 0;

    // 2. Snap turn: one flick = one step, then the stick must return to the middle.
    if (Math.abs(turn) > 0.7 && !this.turnLatched) {
      this.turnLatched = true;
      cam.getWorldPosition(this.head);
      const before = this.head.clone();
      o.rotation.y += (turn > 0 ? -1 : 1) * this.data.snapDegrees * Math.PI / 180;
      o.updateMatrixWorld(true); cam.updateMatrixWorld(true);
      cam.getWorldPosition(this.head);          // turn around your own head, not around the rig's centre
      o.position.x += before.x - this.head.x; o.position.z += before.z - this.head.z;
    } else if (Math.abs(turn) < 0.3) this.turnLatched = false;

    // 3. Walk, relative to where the head is facing.
    if (moveX || moveY) {
      cam.getWorldDirection(this.fwd); this.fwd.y = 0;
      if (this.fwd.lengthSq() > 1e-6) {
        this.fwd.normalize();
        const k = this.data.speed * step;
        // forward = (fx, fz); right = (-fz, fx); stick up is negative
        o.position.x += (this.fwd.x * -moveY + -this.fwd.z * moveX) * k;
        o.position.z += (this.fwd.z * -moveY +  this.fwd.x * moveX) * k;
      }
    }

    // 4. Keep the head inside the walls (this also stops you leaning or stepping through one).
    o.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    cam.getWorldPosition(this.head);
    if (ROOM && ROOM.clampToWalkable) {
      this.tmp.copy(this.head);
      ROOM.clampToWalkable(this.tmp, this.data.margin);
      o.position.x += this.tmp.x - this.head.x; o.position.z += this.tmp.z - this.head.z;
      this.head.x = this.tmp.x; this.head.z = this.tmp.z;
    }
  },
});
