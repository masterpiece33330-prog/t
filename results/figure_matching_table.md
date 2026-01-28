# Paper ↔ Repository Output Map

This document links manuscript figures and tables to their corresponding repository files and data sources.

## Main Text Figures

| Paper Element | Description | Repository Source | How to Reproduce |
|---------------|-------------|-------------------|------------------|
| **Figure 1** | Causal Loop Diagram (R1-R3, B1-B2) | `model/model_equations.txt` (Section 2-3) | Diagram drawn from loop definitions |
| **Figure 2** | Stock-Flow Structure | `model/model_equations.txt` (Section 1) | Stock/flow relationships |
| **Figure 3** | Allostatic Load Trajectory (Baseline vs HF4Y) | Run simulation with settings in `model/run_settings.md` | Compare HF4Y_Active=0 vs HF4Y_Active=1 |
| **Figure 4** | Social Capital Dynamics | Run simulation, extract Social_Capital(t) | Plot over 60-month horizon |
| **Figure 5** | Housing Stability Comparison | Run both scenarios | Extract Housing_Stability(t) |
| **Figure 6** | System Trust Evolution | Run both scenarios | Extract System_Trust(t) |

## Main Text Tables

| Paper Element | Description | Repository Source |
|---------------|-------------|-------------------|
| **Table 1** | Model Variables Summary | `model/variables_dictionary.csv` |
| **Table 2** | Key Parameter Values | `parameters/parameters.csv` |
| **Table 3** | Scenario Comparison Results | Simulation outputs (5-year endpoints) |

## Supplementary Materials

| Paper Element | Description | Repository Source |
|---------------|-------------|-------------------|
| **Table S1** | Full Parameter Table with Ranges | `parameters/parameters.csv` (all columns) |
| **Table S2** | Sensitivity Analysis Results | Run Monte Carlo with parameter ranges |
| **Figure S1** | Sensitivity Tornado Diagram | Parameter sensitivity rankings |
| **Figure S2** | Phase Plot (Allostatic Load vs Social Capital) | Extract paired time series |

## Reproduction Steps

### To reproduce Figure 3 (Allostatic Load Trajectories):

1. Load model equations into Vensim/Stella/PySD
2. Set parameters from `parameters/parameters.csv`
3. Run Baseline: `HF4Y_Active = 0`, simulate 60 months
4. Run Intervention: `HF4Y_Active = 1`, `Intervention_Start = 12`
5. Export `Allostatic_Load` time series from both runs
6. Plot both trajectories on same axes

### To reproduce Table 3 (Scenario Comparison):

1. Run both scenarios as above
2. Extract endpoint values at Month 60
3. Calculate percent change: `(Intervention - Baseline) / Baseline * 100`

## Notes

- All simulations use settings specified in `model/run_settings.md`
- Random seed = 42 for reproducibility of any stochastic elements
- Monte Carlo sensitivity uses N = 200 runs with Latin Hypercube sampling
