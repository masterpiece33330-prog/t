# Reproducibility Checklist

A step-by-step guide to reproduce the main results from this study.

## Prerequisites

### Software (choose one)
- [ ] Vensim DSS or Vensim PLE (free for academic use)
- [ ] Stella Architect
- [ ] Python 3.8+ with PySD library (`pip install pysd`)

### Required Files from This Repository
- [ ] `model/model_equations.txt` - Model specification
- [ ] `model/variables_dictionary.csv` - Variable definitions
- [ ] `model/run_settings.md` - Simulation settings
- [ ] `parameters/parameters.csv` - Parameter values

---

## Step 1: Set Up the Model

### Option A: Vensim
1. Open Vensim
2. Create new model (File → New Model)
3. Transcribe equations from `model/model_equations.txt`
4. Verify variable units match `variables_dictionary.csv`

### Option B: Stella
1. Open Stella Architect
2. Build stock-flow structure from equations
3. Enter equation text in each element

### Option C: PySD (Python)
```python
# If .mdl file available:
import pysd
model = pysd.read_vensim('model.mdl')

# Or build programmatically from equations
```

---

## Step 2: Configure Simulation Settings

From `model/run_settings.md`:

| Setting | Value |
|---------|-------|
| Initial Time | 0 |
| Final Time | 60 |
| Time Step (dt) | 0.25 |
| Integration | Euler |

---

## Step 3: Load Parameters

Import values from `parameters/parameters.csv`:

**Critical parameters to verify:**
- Initial_Allostatic_Load = 45
- Initial_Social_Capital = 30
- Initial_Housing_Stability = 20
- Initial_System_Trust = 25
- HF4Y_Intensity = 70 (when active)

---

## Step 4: Run Baseline Scenario

```
HF4Y_Active = 0
```

1. Set intervention to OFF
2. Run simulation for 60 months
3. Export time series for all stocks
4. Save as `baseline_results.csv`

---

## Step 5: Run Intervention Scenario

```
HF4Y_Active = 1
Intervention_Start_Time = 12
```

1. Set intervention to ON at Month 12
2. Run simulation for 60 months
3. Export time series for all stocks
4. Save as `intervention_results.csv`

---

## Step 6: Generate Figures

### Figure 3: Allostatic Load Comparison
```python
import pandas as pd
import matplotlib.pyplot as plt

baseline = pd.read_csv('baseline_results.csv')
intervention = pd.read_csv('intervention_results.csv')

plt.plot(baseline['Time'], baseline['Allostatic_Load'], label='Baseline')
plt.plot(intervention['Time'], intervention['Allostatic_Load'], label='HF4Y')
plt.xlabel('Month')
plt.ylabel('Allostatic Load')
plt.legend()
plt.savefig('figure3.png')
```

---

## Step 7: Verify Results

Expected approximate values at Month 60:

| Variable | Baseline | With HF4Y | Change |
|----------|----------|-----------|--------|
| Allostatic Load | ~65-75 | ~35-45 | -40% to -50% |
| Housing Stability | ~15-25 | ~60-70 | +150% to +200% |
| Social Capital | ~20-30 | ~45-55 | +80% to +100% |

*Note: Exact values depend on software numerical precision*

---

## Troubleshooting

### Common Issues

1. **Stocks go negative or exceed 100**
   - Check MIN/MAX functions are implemented
   - Verify time step is small enough (0.25 or less)

2. **Results don't match paper**
   - Verify all parameters match `parameters.csv`
   - Check integration method (Euler vs RK4)
   - Ensure intervention timing is correct (Month 12)

3. **Software compatibility**
   - Lookup tables may need reformatting between platforms
   - IF-THEN-ELSE syntax varies by software

---

## Contact

If you cannot reproduce results after following this checklist, contact the corresponding author with:
- Software and version used
- Screenshot of model structure
- Parameter values used
- Output that differs from expected
