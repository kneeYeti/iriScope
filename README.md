# Iriscope

*See the world through other eyes.*

Iriscope is an interactive, browser-based vision simulator that explores how different vision conditions affect the perception of everyday images.

The project began with my own experience of myopia and an interest in understanding how differently people perceive the same surroundings. It combines vision science, mathematical modelling and client-side image processing to make these differences easier to visualise.

[**Explore Iriscope**](https://kneeyeti.github.io/iriScope/homepage/)

[![Iriscope homepage with the wordmark, five pearlescent condition bubbles and quick vision facts](assets/screenshots/homepage-v1.1.webp)](assets/screenshots/homepage-v1.1.webp)

## Features
Upload your own image or choose one of three sample scenes. Compare the original and simulated views side by side in a responsive workspace. Advanced optical controls are available for the refractive models. Per-condition settings are preserved as you switch views within a session; refreshing starts a new session. The illustrated guides explain each condition and its everyday effects.

| Vision condition | Simulation |
| --- | --- |
| [Myopia](https://kneeyeti.github.io/iriScope/conditions/myopia.html) | Distance-dependent optical blur |
| [Hypermetropia](https://kneeyeti.github.io/iriScope/conditions/hypermetropia.html) | Refractive defocus and accommodation |
| [Astigmatism](https://kneeyeti.github.io/iriScope/conditions/astigmatism.html) | Directional blur with adjustable cylinder and axis |
| [Cataract](https://kneeyeti.github.io/iriScope/conditions/cataract.html) | Light scattering, halos and reduced colour transmission |
| [Colour vision deficiency](https://kneeyeti.github.io/iriScope/conditions/colour-blindness.html) | Protan, Deutan and Tritan simulations |

[![Original red and green walking routes beside the Deutan simulation, where the route colours converge](assets/screenshots/simulator-v1.1.webp)](assets/screenshots/simulator-v1.1.webp)

### Animated image comparison

[![A train moves through both Myopia previews, with the simulated view blurred](assets/screenshots/myopia-animated-comparison.gif)](assets/screenshots/myopia-animated-comparison.gif)

An original animated GIF plays in both views while Myopia blurs the simulated view. Optical filters that render the animated image preserve playback; Canvas-based effects may sample a single frame.

[Replay the GIF](assets/screenshots/myopia-animated-comparison.gif)

## Simulation methodology
For myopia and hypermetropia, signed refractive power and object vergence set the focusing demand in dioptres. Accommodation is bounded; the magnitude of the residual defocus sets the width of a Gaussian approximation. Astigmatism uses an isolated minus-cylinder model at optical infinity, with blur oriented perpendicular to the cylinder axis.

The colour engine applies published Machado matrices for variable Protan and Deutan severity and a Brettel-derived sRGB transform for fixed full-strength Tritan. Cataract processing combines narrow blur, broader scattering and reduced channel transmission in linear light. Its coefficients are illustrative, not calibrated to clinical measurements.

## Architecture and implementation
Iriscope runs on GitHub Pages as static HTML, CSS and JavaScript. A shared router handles navigation and keeps session state in memory. Separate simulation engines drive CSS blur for spherical defocus, SVG directional filtering for astigmatism, and the Canvas API for colour and scatter previews. A dedicated Web Worker computes the Cataract effect.

## Testing and validation
The v1.1 release was evaluated through automated testing, independent numerical reference comparisons, browser compatibility checks and hosted release verification.

- 53 passing automated tests.
- Independent numerical validation of the simulation models.
- 16 exact fitted-preview matches between the accepted release and hosted application.
- All 20 ordered condition transitions verified.
- All 50 hosted runtime files matched against the accepted release.
- Selected workflows tested in Edge, Chrome and Firefox.

These checks validate the software implementation, not its clinical accuracy. The automated test suite is maintained separately from the public deployment repository.

## Running locally
Use Git and Python 3. No build or package installation is needed.

```sh
git clone https://github.com/kneeYeti/iriScope.git
cd iriScope
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/homepage/](http://127.0.0.1:8000/homepage/). Direct `file://` access is unsupported because browser restrictions can block route fetching or the Cataract worker.

## Privacy and security
Images are processed in the browser. Uploads are checked by content and limited to 25 MiB, 24 million pixels and 8,192 pixels per side. Rejected uploads preserve the previous image and settings. The app releases temporary object URLs and workers when no longer needed. Hosted checks observed no upload contents or filenames sent over the network; normal page and Google Fonts requests still occur.

## Known limitations
Iriscope is educational, not a vision test or diagnostic tool. It uses fixed optical and display assumptions and applies one simulated distance to the whole image. Canvas effects can sample a single frame from animated input. Browser and accessibility checks were scoped and do not establish full WCAG conformance. If Gallery selection fails on the tested Samsung Galaxy A12, use Files or File Manager.

## References and credits
- [Cholewiak, Love and Banks (2018)](https://pubmed.ncbi.nlm.nih.gov/30193343/) on defocus, and [van den Berg (2017)](https://pubmed.ncbi.nlm.nih.gov/28271538/) on ocular straylight.
- [Machado, Oliveira and Fernandes (2009)](https://pubmed.ncbi.nlm.nih.gov/19834201/) and their [published matrices](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html); [Brettel, Vienot and Mollon (1997)](https://vision.psychol.cam.ac.uk/jdmollon/papers/Dichromatsimulation.pdf), with sRGB coefficients from [Nicolas Burrus / libDaltonLens](https://github.com/DaltonLens/libDaltonLens/blob/1a01fc1bf8d8dd419af8343b80b05e98ba50a75d/libDaltonLens.c#L137-L150), released upstream under the [Unlicense](https://raw.githubusercontent.com/DaltonLens/libDaltonLens/1a01fc1bf8d8dd419af8343b80b05e98ba50a75d/LICENSE).
- [Inter](https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt) and [Playfair Display](https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/OFL.txt) are served by Google Fonts under SIL OFL 1.1. The comparison uses an original fictional wayfinding chart.
