# E-Paper Display: 3D web kit

| File | What it is |
|---|---|
| `epaper-device.glb` | The 3D model (glTF binary, ~0.9 MB). Works with three.js, `<model-viewer>`, Babylon.js, Blender, Spline, etc. |
| `index.html` | A working three.js example: orbit and zoom, **x-ray slider with part labels**, visitors upload their own picture, optional e-ink conversion. |

## Run the example
Browsers block loading a `.glb` from `file://`, so serve the folder:

```
python3 -m http.server 8000      # then open http://localhost:8000
```

## Model details
- **Units:** metres. The device is 72 × 99.64 × 0.95 mm (7 mm border) (GDEH037E01, 0.85 mm, on a 0.1 mm flex PCB), centred on the origin, and the screen faces **+Z**.
- **Named parts:** `EPaperDevice` (root), `Internals` (circuit), `Screen`, `DisplayModule`, `BodyFront` (PVC fill), `FlexBack` (flex PCB with white coverlay), `Contact1`–`Contact6`, `Pin1Marker`, `FrontMark`.
- **Materials:** `ScreenMaterial`, `PVC`, `Coverlay`, `DisplayGlass`, `ContactGold`.
- **Screen:** 480 × 720 px (2:3 portrait) on a 51.6 × 77.04 mm area.
- **Back contacts (top border):** GND, VCC, RX, TX, UPDI, GPIO.

## X-ray / circuit
The model contains the concept circuit inside a group named `Internals`: flex PCB (2 layers), the panel's 32-pin ribbon folded under the panel, every panel pin routed to its part from the
GoodDisplay reference circuit (C1–C18, C21, C22, R1, R9, booster L1/Q1/R2/D1–D3), NFC coil (a copper trace on the flex),
ATtiny1616, ST25DV, LDO and buffer capacitors. Parts keep their reference designators as mesh names.
It is hidden behind the opaque PVC. `setXray(0…1)` in the example fades the materials `PVC`, `PVCMark`, `Coverlay`, `DisplayGlass` and `ScreenMaterial`
and shows `Internals`. Label positions are in the `LABELS` array (metres, model space).

## Changing what is on the screen
In the example, call `setScreenImage(...)` with an `<img>`, a `<canvas>` or a URL.
It cover-crops the image to 480 × 720 and, when "E-ink look" is on, dithers it to the six Spectra 6 inks.

If you write your own code, swap the screen texture like this:

```js
const screen = gltf.scene.getObjectByName("Screen");
const tex = new THREE.CanvasTexture(canvas);   // or TextureLoader
tex.colorSpace = THREE.SRGBColorSpace;         // keep colours right
// leave tex.flipY at its default (true) for this model
screen.material.map = tex;
screen.material.needsUpdate = true;
```

## Notes
- Picture uploads never leave the visitor's browser. Nothing is sent to a server.
- Panel dimensions come from the GDEH037E01 datasheet (outline 58 × 85.64 × 0.85 mm, active area 51.6 × 77.04 mm).
- Change the stand angle or camera in `index.html`: see `lean`, `device.rotation` and `camera.position`.
