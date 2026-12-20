# Mr.Frog's Portfolio

Personal portfolio of **Luong Phuc Khang — Unity Game Developer**.

[View Portfolio](https://luongphuckhanghiie.github.io/portfolio/)

## Selected projects

1. Capy Express: Animal Delivery — published on [Google Play](https://play.google.com/store/apps/details?id=com.iLLUMi90.CapyExpress)
2. Deck Dish Dash
3. Notigems
4. Wetland Defense
5. Cubic Magician
6. Cubic Warfield

## Website

HTML, CSS, JavaScript and Three.js. Includes an extruded Mr.Frog emblem inside a translucent low-poly planet, inertial rotation, six interactive satellites, and section navigation.

Gameplay videos are fixed YouTube embeds. Visitors can play them but cannot add or replace videos. The first five frames use 9:16; Cubic Warfield uses 16:9. Playback pauses when its project leaves the viewport. Remaining project descriptions, development timelines and technical contributions will be added after confirmation.

## Maintenance

- Project names, video links, text and the Android store link: `index.html`.
- Layout: `assets/journey.css`.
- Satellite popup names and 3D scene: `src/orbit-scene.js`.
- Original logo silhouette: `src/frog-shape.js`.
- Section effects: `src/project-journey.js`; navigation: `assets/section-pager.js`.
- Three.js 0.180.0 is bundled locally with its MIT license. After changing scene source, rebuild `assets/orbit-scene.js`:

```sh
npx --yes esbuild@0.25.10 ./src/orbit-scene.js --bundle --format=iife --minify --legal-comments=eof --outfile=assets/orbit-scene.js
```

Upload the contents of this directory to the GitHub Pages publishing root. There is no required build step for text or video-link changes. YouTube playback requires an internet connection and permission to embed the configured videos.


## Previewing YouTube videos locally

Opening `index.html` directly with `file://` does not provide the HTTP referrer YouTube requires and may cause error 153. The portfolio shows an online-viewing notice in this mode. To test the actual embeds, open the GitHub Pages URL or serve the directory over HTTP, for example `python -m http.server 8765`, then visit `http://localhost:8765/`. All project videos are placed before their text in the layout.


## Confirmed development scope

Capy Express: two-person team, developer responsible for core architecture and main application flow and approximately 60% of coding; completed and published. Deck Dish Dash and Notigems: two-person teams, primary developer responsible for all programming; completed. Wetland Defense: two-person team, Developer with main implementation contributions to pet skills and VFX, refined collaboratively with another developer; in development. The creator estimates roughly 20–30% coding contribution but has not confirmed a precise figure, so no coding percentage is shown publicly. Cubic Magician and Cubic Warfield: solo personal projects in development; contribution descriptions avoid exclusive ownership claims. Cubic Warfield is a combat/equipment prototype with an unfinished planned endless-survival loop.


All six projects target Android. Current short descriptions reflect the creator’s supplied gameplay themes: Capy Express (puzzle, idle progression, lobby decoration), Deck Dish Dash (restaurant-themed puzzle), Notigems (timed puzzle), Wetland Defense (squad building, combat and pet raising). Source review identifies Cubic Magician as turn-based grid tactics and Cubic Warfield as a top-down robot combat prototype targeting endless survival. No development dates have been inferred.

Capy Express now has a source-reviewed gameplay description and expandable technical overview. Technical notes describe project systems; the confirmed personal contribution remains core architecture/application flow and approximately 60% coding. The local source review does not establish parity with the current Google Play build.

Deck Dish Dash and Notigems now have source-reviewed gameplay summaries, four-point technical overviews, and simplified runtime flows. Deck Dish Dash is described as card-based cooking/time management; Notigems as timed gem sorting. Existing confirmed roles/statuses and balanced disclosure positioning remain unchanged.

All three reviewed projects use the shared label Gameplay flow and plain-language player-action steps. Detailed engineering notes remain in Technical overview.

Wetland Defense now has a source-reviewed description: 3D creature collection, squad auto-battles and pond-colony development. Its Technical overview covers combat support, AI/abilities, pet care and colony persistence. Planned NewDirection features and networked PvP claims are excluded.

Wetland Defense attribution corrected: Developer, main implementation contributions to pet skills and VFX, with collaborative refinement. Its technical section now emphasizes this contribution; AI, colony and persistence are project context. Source inspection establishes integration/importance, not a personal code percentage or ownership of every shared framework.

Attribution wording avoids exclusive ownership: Wetland Defense skills/VFX received later changes from another developer (the creator’s mentor). No exact 90% share is claimed.

All six showcases now have source-reviewed technical notes and a shared Gameplay flow label. Cubic Warfield’s flow is explicitly planned, not complete: increasingly strong surrounding enemies, defeat, resources, upgrades and harder endless arenas. No Unity runtime validation has been performed during portfolio editing.
