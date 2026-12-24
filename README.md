# Native Texas Yard Planner

A free tool for planning a yard with native plants. It runs in a web browser, and you don't need an account.

Draw your yard, see where the sun falls, and get a planting that suits each bed's light, soil and size. The plant list starts with North Texas.

- **[Yard Bed Map](https://luckeytree.github.io/sky-sun-reader/yard-map.html)**, for planning. Best on a laptop.
- **[Sky Sun Reader](https://luckeytree.github.io/sky-sun-reader/)**, for measuring sun with your phone.

## Help out

You don't have to write code. The most useful help right now is:

- **Suggest a plant** that grows wild where you live.
- **Fix a fact** that's wrong, with a link to a source.
- **Review plants** for your region. We're looking for our first reviewers. See [how reviews work](docs/reviewing.md).

To suggest or fix something, make a free GitHub account, open the **Issues** tab at the top of this page, press **New issue**, and pick **Suggest a plant** or **Fix a fact**. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

## Run it on your computer

This part is for people who want to change the code. You need [Node.js](https://nodejs.org), [Python](https://www.python.org) 3.10 or later, and a web browser.

```
cd viewer
npm install
cd ..
python scripts/build_site.py
python -m http.server 8000 --directory site
```

Then open <http://localhost:8000/yard-map.html>.

Plant photos aren't in this repository, because each one has its own license. Pages show our drawings until you add photos. The credits and links are in `web/plant-photos.js` and `web/weeds.js`.

## Where things are

| Folder | What's in it |
|---|---|
| `web/` | The pages, the plant records, and the rules for sun, soil, rain and suggestions |
| `viewer/` | The 3D view, built with three.js |
| `scripts/` | The build, the checks and the tests |
| `research/` | The facts behind the plant records and garden advice, with their sources |

To use your own name and web address, change `web/brand.json` and build again.

## What to know first

Sun hours are estimates from what you draw. They haven't been checked against real sunlight yet. The plant records were put together with help from AI, and each one lists its sources. No botanist or second reader has checked them yet. The rain picture is a rough one too, and nobody should regrade near a house because of it.

## Using this work

You can use, change and share our code, drawings and writing, even in something you sell. Two licenses say how:

- **Code and plant drawings:** [MIT License](LICENSE). Keep the license file with any copy.
- **Plant facts and garden advice:** [Creative Commons Attribution 4.0](LICENSE-CC-BY-4.0.txt). Credit "Native Texas Yard Planner contributors", link to this project and to the license, and say if you changed anything. This covers how we wrote them, wherever they appear, including in `research/` and `web/`.

These aren't ours, and each has its own terms:

- **Plant photos** belong to their photographers. The license for each is in `web/plant-photos.js` or `web/weeds.js`.
- **Map, soil, weather and height data** comes live from public services.
- **The laser survey reader** in `web/laz/` is [laz-perf](https://github.com/hobuinc/laz-perf) by Hobu, Inc., under the [Apache License 2.0](web/laz/LICENSE.txt).
