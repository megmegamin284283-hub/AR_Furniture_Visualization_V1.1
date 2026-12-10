# AR Furniture Visualization System

A browser-based marker-tracked AR chair demo using A-Frame and AR.js.

## Included test assets
- `models/chair.glb`: simple sample chair model.
- `markers/marker01.patt`: matching pattern data for the included marker image.
- `markers/marker-image.png`: print this marker for the first test.

Print `marker-image.png` at 100% scale. Keep the complete black square and white margin visible; do not crop or stretch it. In Scale calibration, enter the measured width of the black outer square in centimetres (default is 20 cm only if it was actually printed at 20 cm).

## Run locally
Camera access requires HTTPS or localhost. Do not open `index.html` by double-clicking it (`file://`).

From this folder, run:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in Chrome or Edge and allow camera access. For a phone test, upload the project to GitHub Pages and open its HTTPS URL on the phone. Use the rear camera.

## Correct test sequence
1. Open the site and go to **Marker & files**. Confirm the model and pattern files show Ready.
2. Go to **Scale calibration** and enter the actual printed black-square width.
3. Go to **AR Viewer**, press **Start camera**, and wait until the camera status says Active.
4. Hold the printed marker flat, fully visible, in good even lighting. Keep the phone about 20–50 cm away to start; move slowly closer/farther if needed.
5. When recognized, the status should change to **Marker detected · chair visible** and the chair should appear on the marker.
6. Press **Stop camera** before leaving the viewer.

## Replace with the group's final assets
Place the group's final files at:
- `models/chair.glb`
- `markers/marker01.patt`

The `.patt` must be generated from the exact marker image that is printed. If the design changes, generate a new `.patt` from that final image; never mix a PATT from one design with another image.

## Scale notes
- Enter the measured real chair dimensions and the dimensions of the exported model in the same units (cm).
- The calculator recommends a single uniform multiplier (mean of the three dimension ratios), preserving proportions.
- If the model proportions are wrong, uniform scaling cannot fix them; correct them in 3ds Max.
- The marker `size` is the measured width of the black outer square, converted to metres.
- Validate scale experimentally with a known reference. Marker-based AR is not a full room-scale spatial mapping system.

## Troubleshooting
- If the start overlay remains, check that camera permission was granted and the site is running on HTTPS or localhost.
- If the camera is active but the marker is not detected, confirm the printed image exactly matches `markers/marker01.patt`, print without cropping or distortion, and check lighting/focus.
- If the chair does not load, check the browser console and confirm `chair.glb` is a valid GLB file.
- The project uses external CDN libraries and therefore needs internet access.
- Camera behavior varies by browser/device. Test on the actual phone that will be used for the university demonstration.

The included assets are for initial functional testing. A successful test on one device is not proof that all phones will behave identically; record the phone/browser and repeat the test on the group's final printed marker and chair model.
