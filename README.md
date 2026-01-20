# ERCOT Merchant BESS Optimization Simulator

A research-grounded, executive-focused educational tool that teaches how real battery energy storage system (BESS) optimizers make trading and dispatch decisions in ERCOT markets.

**Target Audience:** Senior executives (CEO/CFO/Strategy)
**Goal:** Build intuition and understanding of "why" decisions are made, not just "what" decisions
**Assumption:** 100% merchant operations (no tolling contracts)

## What Executives Will Learn

After 5 minutes with this simulator, executives will be able to explain:

1. **Forecast → decision → bid → dispatch → P&L** (the closed loop)
2. Why the optimizer sometimes chooses **virtuals** over cycling the battery
3. Why it sometimes **holds SOC** for scarcity instead of taking today's spread
4. Why **ancillary services** can dominate energy on a risk-adjusted basis
5. How **forecast confidence** changes behavior (aggressive vs defensive)
6. How **cycle budget / degradation** is the true "cost of capital" for dispatch
7. What changes under **ERCOT RTC+B** (co-optimization of energy + AS)

## Key Features

### ERCOT-Specific Context

- **Day-Ahead (DA) vs Real-Time (RT)** energy markets
- **DA Virtuals** (INC/DEC): financial positions that settle against RT without battery cycling
- **Ancillary Services**: Regulation Up/Down, RRS, ECRS, Non-Spin
- **RTC+B Regime**: Real-time co-optimization of energy + AS with continuous SOC feasibility

### The Core Decision Engine

The simulator evaluates four competing strategies every interval:

1. **Physical Energy Arbitrage** (Charge/Discharge)
2. **Ancillary Services** (Paid for speed/availability)
3. **DA Virtuals** (Financial positions, no cycling)
4. **Hold** (Preserve optionality for scarcity)

Each strategy is **risk-adjusted** for:
- Forecast confidence
- Battery constraints (SOC, power, cycles)
- Degradation costs
- Market conditions

### Interactive Components

#### Left Panel - Controls
- Market conditions (DA spread, RT volatility, AS prices, scarcity likelihood)
- Forecast confidence (low/medium/high) with band width
- Battery parameters (SOC, power, duration, efficiency, cycle budget)
- Risk controls (max cycles, virtual exposure, scarcity protection)
- RTC+B vs Pre-RTC+B toggle

#### Center Panel - Live Decision Engine
- Real-time best action display with animations
- Forecast chart with confidence bands and scarcity window
- Competing value bars showing all strategies
- Constraint gauges (SOC, cycles, AS headroom, virtual exposure)

#### Right Panel - "Why" Explanation
Always explains:
- What signal drove the decision
- What constraint mattered
- What risk was avoided
- What alternative was rejected and why

#### Bottom Section
- **8 Scenario Presets**: Click to load ERCOT-specific market scenarios
  - Solar Noon Crash
  - Evening Peak
  - Scarcity Alert
  - High Ancillary Day
  - Low Confidence Day
  - Virtuals Opportunity
  - Cycle Budget Tight
  - Regime Shift

- **"Break It" Mode**: Intentionally worsen outcomes to teach by failure
  - Ignore confidence
  - Always chase spread (over-cycle)
  - Never hold for scarcity

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
# Install dependencies
npm install
```

### Run the Development Server

```bash
npm run dev
```

Open your browser to the URL shown (typically `http://localhost:5173`)

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

## How to Use

### Quick Start

1. **Launch the app** and observe the default scenario
2. **Click a scenario preset** (e.g., "Solar Noon Crash") to see how the optimizer responds
3. **Watch the decision change** as you adjust sliders
4. **Read the "Why" panel** to understand the rationale

### Learning Path

#### Session 1: Understand the Four Strategies (5 minutes)
- Click each scenario preset
- Observe which strategy wins and why
- Note how confidence affects the decision

#### Session 2: Explore Confidence Impact (5 minutes)
- Start with "Virtuals Opportunity" scenario
- Toggle confidence from High → Medium → Low
- Watch virtuals lose favor as confidence drops
- See how "Hold" becomes attractive with low confidence

#### Session 3: Cycle Budget Discipline (5 minutes)
- Load "Cycle Budget Tight" scenario
- Observe how physical arbitrage gets penalized
- See virtuals and ancillaries become preferred
- This is the "degradation as cost of capital" concept

#### Session 4: Break It Mode (5 minutes)
- Enable "Always Chase Spread"
- Watch cycle budget deplete rapidly
- Enable "Ignore Confidence"
- See forecast error impact grow
- This teaches "how batteries get destroyed"

## Architecture

### Technology Stack

- **React 18** with TypeScript
- **Vite** for fast development
- **Framer Motion** for animations
- **Recharts** for charting
- Dark theme optimized for executive viewing

### Project Structure

```
src/
├── types/              # TypeScript type definitions
├── engine/             # Decision engine logic
│   └── decisionEngine.ts
├── generators/         # Price and forecast generators
│   ├── priceGenerator.ts
│   └── forecastGenerator.ts
├── components/
│   ├── panels/         # Main UI panels
│   ├── charts/         # Chart components
│   └── ui/             # Reusable UI components
└── utils/
    └── scenarioPresets.ts
```

### Key Design Principles

1. **No equations shown** - All explanations in plain English
2. **Executive-friendly** - Large fonts, clean dark UI, minimal text
3. **Immediate feedback** - Changes reflect instantly
4. **Visual learning** - Charts, gauges, and animations dominate
5. **Teach by comparison** - Always show competing alternatives

## Key Concepts Visualized

### Virtuals vs Physical Arbitrage

**Virtuals** monetize DA-RT basis without cycling:
- Zero degradation cost
- High confidence required
- Exposure limits apply
- Pure financial position

**Physical** captures spread through charge/discharge:
- Degradation cost matters
- Confidence still important
- Cycle budget consumed
- Actual energy throughput

### Ancillary Services Value

Ancillaries pay for **speed + availability**, not energy:
- Minimal throughput (0.1 cycle equivalent)
- Requires SOC headroom
- Less sensitive to forecast confidence
- Under RTC+B, co-optimized with energy

### The Hold Decision

Holding preserves **optionality**:
- High scarcity probability → hold for tail events
- Low confidence → avoid regret
- Tight cycle budget → preserve remaining inventory
- SOC is option value

## Educational Outcomes

After using this simulator, executives should understand:

1. **Forecast quality drives everything** - Low confidence makes the optimizer defensive
2. **Cycles are inventory** - Degradation is the cost of capital for physical dispatch
3. **Virtuals separate forecast value from battery throughput** - Can monetize predictions without cycling
4. **Ancillaries pay for different physics** - Speed/availability vs energy throughput
5. **Scarcity is the option value** - Sometimes the best trade is not trading
6. **RTC+B changes the game** - Co-optimization makes feasibility continuously binding

## Quality Bar

This simulator succeeds if an executive can explain in their own words:

✓ "Virtuals are a way to monetize forecastable DA-RT mispricing without cycling"
✓ "Confidence controls aggressiveness"
✓ "Cycles are inventory; SOC is optionality"
✓ "Ancillaries can dominate because they pay for speed with low throughput"
✓ "Scarcity is the option value that justifies holding SOC"
✓ "Under RTC+B, feasibility and SOC commitments become continuously binding"

## License

This is an educational tool for executive training. All ERCOT concepts are simplified for intuition-building.

## Vendor Neutrality

This simulator is research-grounded and vendor-neutral. It teaches optimizer logic without promoting any specific commercial platform.

---

**Built for executives who need to understand how merchant batteries make money in ERCOT.**
