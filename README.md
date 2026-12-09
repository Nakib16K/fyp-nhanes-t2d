# Predicting Diabetes using Anthropometric, Lifestyle and Demographic Data

BSc Computer Science final year project, Brunel University London. Author: Abdullah Al Nakib.

## Overview

The project compares logistic regression, random forest, XGBoost and LightGBM using NHANES 2013–2018. A React dashboard shows evaluation results, model scores and SHAP explanations through a FastAPI backend.

The models estimate whether a participant met the study’s definition of diabetes at the time of the survey. That definition uses HbA1c and answers to medication questions. The app uses non-invasive inputs. Use synthetic examples in the educational demo. See [how the demo handles inputs](docs/HOSTING_ARCHITECTURE.md#input-handling) and the [limits of the research](docs/DISSERTATION_NOTES.md#limitations-carried-forward).

## What changed after submission

The April 2026 dashboard and API ran locally. The November 2026 work gave each model a decision threshold selected on validation data, applied the response codes from each NHANES variable’s codebook and kept each run’s models and results together. The AWS release tested on 18 November 2026 included local logistic regression explanations. Later source changes also check which saved runs the API can load and how the dashboard displays missing metrics. See the [architecture comparison](docs/HOSTING_ARCHITECTURE.md) and [development history](docs/POST_SUBMISSION_DEVELOPMENT.md).

## Project structure

| Directory | Contents |
|---|---|
| `frontend/` | React dashboard and frontend tests |
| `api/` | FastAPI routes and model loading |
| `src/` | Data preparation, training and evaluation |
| `deploy/` | Lambda adapter, viewer access template and container dependency inputs |
| `tests/` | Python regression tests |
| `notebooks/` | Original exploratory analysis code and figures |
| `docs/` | Research notes, setup details and hosting records |

## Run locally

Use Python 3.12. The frontend was tested on Windows with Node 24.22.2 and npm 11.19.1. Run these commands from `frontend/`.

```powershell
npm ci --ignore-scripts
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

The dashboard connects to `http://localhost:8000` by default. Set `VITE_API_URL` to another API address at build time. This setting is visible in the browser.

For predictions, set up a Python virtual environment and add the [model files and explanation reference](docs/REPRODUCIBILITY.md#model-files-for-the-api). Run these commands from the repository root.

```powershell
python -m pip install -r requirements.txt
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000 --workers 1
```

The repository excludes trained models, respondent data and credentials. API startup requires the complete run. For research training, use `main.py` with the settings in that file. It downloads data and writes a separate experiment.

## Run tests

From the repository root:

```powershell
python -m pip install -r requirements-test.txt
python -m pytest tests/ -q
```

From `frontend/` after installing dependencies:

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

The tests use synthetic fixtures and mock model loading. The frontend suite checks request handling, state and rendered text. The project records browser and cloud checks separately. See [test setup and reproducibility](docs/REPRODUCIBILITY.md#local-tests).

## Further reading

- [Dissertation notes](docs/DISSERTATION_NOTES.md) compare the April 2026 results with the November 2026 experiments and explain which limitations still apply.
- [Development history](docs/POST_SUBMISSION_DEVELOPMENT.md) records the changes after submission and the tests each release passed.
- [The local explanations guide](docs/LOCAL_EXPLANATIONS.md) describes the model output that SHAP explains and the reference used for logistic regression.
- [Application architecture](docs/HOSTING_ARCHITECTURE.md) shows the original local app, the AWS request path and the shutdown controls.
- [Reproducibility](docs/REPRODUCIBILITY.md) lists the files and environments needed to run the tests, load the models or repeat an experiment.

## Licence

The [ISC licence](LICENSE) covers the author's source code and original repository documentation, as declared in the April 2026 package metadata. The dissertation, university branding, model files and datasets fall outside its scope. Third-party components retain their own licences. Keep the [frontend notices](docs/THIRD_PARTY_NOTICES.md) with the frontend bundle. Before distributing a container or binary, check the upstream licence terms and any requirement to provide source code.
