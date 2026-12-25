# Dumont · Engineering Atlas

**An interactive atlas of electric machines from the inside: 19 projects (six motors, three drones, a fixed-wing
plane, a robot car, an RC boat, an electric motorcycle, a hammer drill and five on electric cars) drawn in rotating
isometric 3D, with assembled, exploded, cutaway and layered views. Swapping a part re-runs the physical model and the simulation. A
single HTML page, no server, no dependencies.**

[![CI](https://github.com/vitor2054moraes-sys/dumont/actions/workflows/ci.yml/badge.svg)](https://github.com/vitor2054moraes-sys/dumont/actions/workflows/ci.yml)
![Plain JavaScript](https://img.shields.io/badge/JavaScript-plain%2C%20no%20framework-F7DF1E?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-none-2E7D32)

🇧🇷 [Leia em português](README.md) · The interface and the code are in Portuguese.

![Induction motor, exploded view: fan, end shields, finned frame, squirrel-cage rotor, terminal box and starter panel pulled apart; beside it, rated speed, torque, current and efficiency](docs/imagens/desenho-explodido.png)

## What it covers

| Section | What it shows |
|---|---|
| **3D drawing** | Isometric projection you rotate with the mouse or arrow keys. Five views: assembled, exploded (each part moves the way it comes apart), teardown (one part per step with its own card, in an order inferred from the drawing), cutaway (half shell through the shaft plane) and layers (mechanical, power, electronics, styling). Click a part for its data sheet. The **Planta** button turns the drawing into a blueprint, with see-through housings and the parts inside them in view. |
| **Parts** | Specs and equivalents for every part. A swap recalculates everything and warns when the combination does not work. |
| **Wiring** | Wire and signal diagram plus a from/to table with pin, type and cable. |
| **Dynamics** | Time-domain simulation by step-by-step integration, with controls (throttle, load, inertia). |
| **PCB** | Circuit boards exported from KiCad, in 2D and 3D layers, with the DRC report. |
| **Code** | Each project's firmware. |
| **Consertar** (repair) | A photo and a description of the fault → likely causes and what to do, with a safety check that blocks dangerous actions. Reading the photo and writing the diagnosis use Claude and only work inside claude.ai; elsewhere the section searches the Atlas excerpts. |
| **Treino** (training) | Up to ten questions about the open machine: recognize the part from its drawing, what it does, what it is made of, and what is or is not safe to do with it. Mistakes come back at the end, and the result can be copied as text to hand in. Nothing is stored or sent |

Five depth levels, from overview to formulas (Engineering level) and specialist notes.

The page opens on a presentation: the induction motor assembles itself, comes apart as you scroll and goes through
the Layers and Cut views; the F450 battery swap shows the model's numbers, and four sentences go through the safety
check live. "Abrir o atlas" (or a machine's name) leads to the usual page. On the first visit, after it, a 10-step
guide (in Portuguese) walks through each part of the page; the "Guia" button at the top opens it again.

| Layers | Dynamics | Wiring |
|---|---|---|
| ![Electric motorcycle by layers](docs/imagens/camadas.png) | ![Traction PMSM: speed and shaft power over time, with field weakening above base speed](docs/imagens/dinamica.png) | ![Induction motor wiring diagram and cable table](docs/imagens/ligacoes.png) |

## The 19 projects

- **Motors:** toy brushed DC, three-phase squirrel-cage induction (1.5 kW, IEC 90L frame), synchronous reluctance,
  traction PMSM (≈100 kW peak, 400 V), BLDC, and wound-field DC (48 V traction).
- **Drones:** ESP32 micro drone, 5" FPV, GPS quadcopter (F450) and fixed wing.
- **Vehicles:** 4WD robot car, deep-V RC boat and a 72 V electric motorcycle with a hub motor.
- **Tools:** corded hammer drill (650 W, universal motor, 127 or 220 V).
- **Electric cars:** 55 kW compact car, LFP traction battery (358 V, 37.6 kWh), e-axle with a 7.94:1 reducer and
  differential, 7.4 kW wall charger with the house circuit, and a converted Volkswagen Beetle.

## Under the hood

- **No framework, no bundler.** Source lives in `src/`, one file per concern ([docs/estrutura.md](docs/estrutura.md)).
  `ferramentas/montar.py` stitches it into `index.html`, the file you open.
- **SVG generated in the browser.** Parametric geometry (cylinders, ribs, arcs, prisms) projected on every rotation,
  with per-part depth sorting (painter's algorithm) and view-specific items such as the cutaway half shell and the
  magnets on the rotor face.
- **Simplified physical models, formulas on display.** Induction: per-phase equivalent circuit with deep-bar effect
  and saturation. Reluctance and PMSM: dq-axis synchronous machine with current and voltage limits and field
  weakening. DC and BLDC: armature equation with the source's internal resistance. Drill: series
  (universal) motor on AC with saturation, gearbox and hammer ratchet. Drones, car, boat and motorcycle: thrust, drag
  and consumption. Electric cars: launch with a grip limit, energy use, battery voltage under load and heat, gear tooth
  forces and voltage drop in the house wiring.
- **End-to-end test with nothing to install.** `ferramentas/testar.py` opens the page in headless Edge and walks every
  machine, the 5 views (teardown step by step), the blueprint look, 4 camera angles, every section, the 5 depth levels and all 478 part swaps. Any exception,
  invalid number or invalid simulation value is a failure. CI runs the same test on Windows.
- **JSON contracts for the repair pipeline.** Each stage (identification, decomposition, diagnosis, recommendation,
  safety check) has a schema, a 0–1 confidence and a source (manual, RAG, vision, Atlas or inferred, and inferred says
  how). A deterministic adapter builds each machine's assembly graph from its data and exploded view, and the test
  checks all 19 graphs with a home-grown validator ([docs/contratos.md](docs/contratos.md), Portuguese).
- **Serverless search index.** BM25 + a hashing vector (words and character trigrams) + a workshop thesaurus, running
  in the page, with a retrieval evaluation (recall@5 and MRR) on drone and drill questions; the test fails if accuracy
  drops ([docs/indice.md](docs/indice.md), Portuguese).
- **Nothing from the model gets in unchecked.** In the repair section, Claude's answer only becomes a contract after
  the validator (the Python one, ported to the page) and a deterministic safety check the model cannot switch off. The
  photo is re-encoded without EXIF and never stored; a rate limiter holds back repeated requests
  ([docs/consertar.md](docs/consertar.md), Portuguese).

## Running it

Open `index.html` in a browser. To work on the code (Python 3 and Edge; the pypdf in `requirements.txt` only to read PDF manuals):

```
python ferramentas/montar.py     # builds index.html from src/ (--verificar only checks it is up to date)
python ferramentas/testar.py     # tests every machine in headless Edge (--grafos saves the assembly graphs)
python ferramentas/contratos.py  # checks the pipeline contracts and examples
python ferramentas/testar.py --so-indice  # only the search index and its evaluation (fast)
python ferramentas/testar.py --so-conserto  # only the repair section: contracts, safety and a simulated Claude (fast)
python ferramentas/pdf_texto.py x.pdf --brand M --model X  # PDF manual → text (needs pypdf: requirements.txt)
python ferramentas/atalho.py     # creates a Windows desktop shortcut (Edge in its own window)
```

## Limits

- Numbers are typical catalog values and the models are simplified: good for understanding and comparing, not a
  substitute for each part's data sheet.
- Drawings are illustrative, not to manufacturing scale.

## Next

Vision from a photo is in place: in the Consertar section, a photo of a faulty part or tool leads to the atlas's
equivalent project, with likely causes and what to do, and the safety check blocks dangerous actions
([docs/consertar.md](docs/consertar.md)). The last phase of the plan is still to come: tuning the identification with
real photos, noting what it got right and wrong ([docs/visao-e-rag.md](docs/visao-e-rag.md), section 7, Portuguese).

## About

A personal project built with AI assistance (Claude) as a pair programmer. It started as a single page on claude.ai
and was split into files, with its own build and test tools. Requirements and decisions are the author's. The
isometric drawing kit is adapted from [Anatomy](https://github.com/wheresryan22/anatomy) under the MIT license; the
notice is in [TERCEIROS.md](TERCEIROS.md). The teardown view and the blueprint look use ideas, no code, from the
[teardown](https://github.com/elvarofficial/teardown) and [blueprint](https://github.com/Denys01/Blueprint) skills, both MIT.

## License

MIT ([LICENSE](LICENSE)). The adapted Anatomy kit keeps its own MIT license, with the notice in
[TERCEIROS.md](TERCEIROS.md).
The open-documentation excerpts in the search index keep their original licenses: CC BY-SA 3.0 (ArduPilot) and
CC BY 4.0 (PX4), with the attribution in each excerpt and in [TERCEIROS.md](TERCEIROS.md).
The presentation typefaces, Overpass and Overpass Mono, are under the SIL Open Font License 1.1 (licenses in `recursos/letras/`).
