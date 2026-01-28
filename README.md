# SystemDynamics-YouthHomelessness-HF4Y

Supplementary materials for: **"Breaking the Cycle of Chronic Neglect: A Pattern-Oriented System Dynamics Analysis of Youth Homelessness Trajectories and Housing First for Youth (HF4Y) Interventions"**

## What this repository provides (public)

| File | Description |
|------|-------------|
| `model/model_equations.txt` | Full model equations in text format |
| `model/variables_dictionary.csv` | Variable name, definition, unit, initial value |
| `model/run_settings.md` | Time horizon, dt, solver, seed settings |
| `parameters/parameters.csv` | Parameter table used for simulations |
| `results/figure_matching_table.md` | Paper figures/tables ↔ repo outputs map |
| `docs/reproducibility_checklist.md` | Step-by-step reproduction guide |

## What is not public (and why)

Some materials (e.g., raw interview logs, platform-specific behavioral data) are **not** publicly released due to:
- Platform Terms of Service restrictions
- Participant privacy and sensitivity constraints
- Institutional ethics board requirements

**Requests for restricted materials** require ethics documentation and will be handled by the corresponding author.

## How to reproduce the main results

1. Open the model equations (`model/model_equations.txt`) in your SD environment (Vensim/Stella/Python-PySD).
2. Load parameter values from `parameters/parameters.csv`.
3. Apply simulation settings described in `model/run_settings.md`.
4. Generate outputs corresponding to the paper figures/tables (see `results/figure_matching_table.md`).

## Software compatibility

- **Vensim DSS/PLE** (equation-based implementation)
- **Stella Architect** (equation-based implementation)
- **Python + PySD** (for programmatic replication)

## Citation

If you use this repository, please cite it as specified in `CITATION.cff`.

## License

MIT License - see the [LICENSE](LICENSE) file for details.

## Contact

For questions or restricted data requests, contact the corresponding author:
- **Mingi Cho** - [corresponding author email]
