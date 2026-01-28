# Simulation Run Settings

## Time Settings

| Parameter | Value | Notes |
|-----------|-------|-------|
| **INITIAL TIME** | 0 | Start of simulation (Month 0) |
| **FINAL TIME** | 60 | End of simulation (Month 60 = 5 years) |
| **TIME STEP (dt)** | 0.25 | Monthly quarters for stability |
| **SAVEPER** | 1 | Save results every 1 month |

## Solver Settings

| Parameter | Value | Notes |
|-----------|-------|-------|
| **Integration Method** | Euler | Standard for SD models |
| **Alternative** | RK4 | For sensitivity checks |

## Random Seed (if stochastic elements used)

| Parameter | Value |
|-----------|-------|
| **Base Seed** | 42 |
| **Monte Carlo Runs** | 200 |

## Scenario Configurations

### Baseline (No Intervention)
```
HF4Y_Active = 0
HF4Y_Intensity = 0
```

### HF4Y Intervention Scenario
```
HF4Y_Active = 1
HF4Y_Intensity = 70 (moderate-high)
Intervention_Start_Time = 12 (Month 12)
```

### Sensitivity Analysis Ranges
See `parameters/parameters.csv` for parameter ranges used in sensitivity analysis.

## Software-Specific Notes

### Vensim
- Use `.vpm` file for parameter changes
- Enable "SyntheSim" for interactive testing

### Stella
- Set "DT" in Model Settings
- Use "Sensitivity Specs" for batch runs

### PySD (Python)
```python
import pysd
model = pysd.read_vensim('model.mdl')
model.run(initial_condition='current',
          final_time=60,
          time_step=0.25)
```

## Validation Checks

Before running full analysis:
1. Verify all stocks remain within valid ranges (0-100)
2. Check mass balance for conservation laws
3. Confirm steady-state behavior with zero interventions
