# Iriscope

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white)
![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)

Iriscope is a browser-based simulator for exploring how different vision conditions can change the appearance of a familiar scene.

**Live site:** [Try Iriscope on GitHub Pages](https://kneeyeti.github.io/iriScope/homepage/).

## Features

- Drop in an image or choose one of three sample scenes: phone reading, laptop view, or street distance.
- Compare the original and simulated views side by side as you adjust the controls. Both previews use the same scale and keep the full image in frame.
- Open any condition's illustrated guide for everyday examples and references, then return to the same image and settings.

## Conditions

| Condition | What the simulator shows |
| --- | --- |
| Myopia (nearsightedness) | Distant details blur more than nearby ones. Change the viewing distance or dioptre setting to compare. |
| Hypermetropia (farsightedness) | Nearby details blur more than distant ones. It uses the same controls as myopia, with the opposite distance response. |
| Cataract | Increasing cloudiness softens detail and washes out contrast, with haze and glare over the scene. |
| Astigmatism | Directional blur and faint doubled edges are most noticeable on text, fine lines, and other high-contrast details. |
| Colour blindness | Protanopia, deuteranopia, and tritanopia presets show how some colours can become harder to tell apart. |

The effects are educational approximations, not a vision test or a diagnostic tool.

## How it works

- One simulator page uses shared JavaScript configuration to select the controls and presets for each condition.
- CSS filters handle distance-weighted blur and colour shifts. Cataract adds haze and glare overlays, while astigmatism uses an SVG filter for directional blur and offset copies of edges.
- Uploaded images stay in the browser as temporary object URLs. A small History API router keeps images and settings in memory while you browse the site. Refreshing the page clears that session.

## Preview

**Homepage**

<a href="assets/screenshots/homepage-desktop.webp"><img src="assets/screenshots/homepage-desktop.webp" alt="Iriscope homepage with five condition bubbles and vision trivia" width="680"></a>

**Simulator demo**

<a href="assets/screenshots/simulator-preview.gif"><img src="assets/screenshots/simulator-preview.gif" alt="Animated preview of the original and simulated views in the Iriscope simulator" width="680"></a>

## Run locally

From the project root, start a static server:

```sh
python -m http.server 8000
```

Open [the homepage](http://localhost:8000/homepage/index.html). No build step or package installation is required.
