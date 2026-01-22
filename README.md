# ERCOT Merchant BESS Optimization Simulator

A research-grounded, executive-focused educational tool that teaches how real battery energy storage system (BESS) optimizers make trading and dispatch decisions in ERCOT markets.

**Target Audience:** Senior executives (CEO/CFO/Strategy)
**Goal:** Build intuition and understanding of "why" decisions are made, not just "what" decisions
**Assumption:** 100% merchant operations (no tolling contracts)

## What Executives Will Learn

After 5 minutes with this simulator, executives will be able to explain:

1. **Forecast → decision → bid → dispatch → P&L** (the closed loop)
2. Why the optimizer sometimes chooses **DA↔RT financial positions** over cycling the battery
3. Why it sometimes **holds SOC** for scarcity instead of taking today's spread
4. Why **ancillary services** can dominate energy on a risk-adjusted basis
5. How **forecast confidence** changes behavior (aggressive vs defensive)
6. How **cycle budget / degradation** is the true "cost of capital" for dispatch
7. What changes under **ERCOT RTC+B** (co-optimization of energy + AS)
8. How **risk profiles and ladder rungs** shape decision-making from conservative to aggressive

## Key Features

### ERCOT-Specific Context

- **Day-Ahead (DA) vs Real-Time (RT)** energy markets
- **DA↔RT Financial Positions**: Buy-DA-Settle-RT or Sell-DA-Settle-RT positions that settle against RT without battery cycling
- **Ancillary Services**: Regulation Up/Down, RRS, ECRS, Non-Spin
- **RTC+B Regime**: Real-time co-optimization of energy + AS with continuous SOC feasibility

### Historical Data Mode

- **Real ERCOT CSV data** loads automatically from `public/data/`
- **Playback controls**: Play/pause through actual market intervals
- **Adjustable speed**: 1x, 2x, 4x playback
- **Date range selection**: Focus on specific periods of interest

### Risk Ladder (6 Rungs)

Teaches how to earn more by taking more risk:

| Rung | Strategy | Risk Level |
|------|----------|------------|
| 1 | Defensive / Preserve Optionality | Low |
| 2 | AS Availability Harvester | Low-Medium |
| 3 | Selective Energy Arbitrage | Medium |
| 4 | DA↔RT Mispricing / Virtuals Overlay | Medium-High |
| 5 | Scarcity-Tail Positioning | High |
| 6 | Aggressive Merchant / Multi-Lever | Very High |

### Risk Profiles (5 Types)

Different personalities for your optimizer:

| Profile | Objective | Makes Money When... |
|---------|-----------|---------------------|
| **Conservative** | Steady returns, minimal surprises | Calm markets, consistent spreads |
| **Balanced** | Best risk-adjusted returns | Normal volatility |
| **Aggressive** | Maximum profit | High spreads, correct forecasts |
| **Opportunistic** | Exploit mispricings | Forecast is better than market |
| **Defensive** | Capital preservation | Volatile/uncertain markets |

### Profile Comparison (Backtest)

- Run all 5 profiles against the same historical data
- Compare P&L, drawdown, and cycle usage
- See which profile would have won in specific market conditions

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

#### Scenario Bar (Top of Page)
The first interaction point—select a scenario to see the optimizer respond:

- **8 Scenarios**, each backed by a **real date** from the ERCOT historical CSV
- Click a scenario card to expand and see:
  - **SELECTIONS**: What market conditions are set (DA spread, volatility, etc.)
  - **ACTIONS**: What the optimizer will do and why
  - **RESULTS**: Expected outcome and risk notes
- **Reset button**: Restore all settings to defaults
- Selecting a scenario automatically:
  - Sets market conditions and forecast config
  - Applies the recommended risk profile and ladder rung
  - Jumps historical playback to the matched date window

**Available Scenarios:**
| Scenario | Expected Action | Real Date Matched |
|----------|-----------------|-------------------|
| Solar Noon Crash | Charge | Auto-matched from CSV |
| Evening Peak | Discharge | Auto-matched from CSV |
| Scarcity Alert | Hold | Auto-matched from CSV |
| High Ancillary Day | Ancillary | Auto-matched from CSV |
| Low Confidence Day | Hold | Auto-matched from CSV |
| Virtuals Opportunity | Virtual | Auto-matched from CSV |
| Cycle Budget Tight | Virtual | Auto-matched from CSV |
| Regime Shift | Ancillary | Auto-matched from CSV |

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

1. **Launch the app** — the Scenario Bar is at the top
2. **Click a scenario** (e.g., "Solar Noon Crash") to expand it
3. **Review SELECTIONS/ACTIONS/RESULTS** then click "Apply Scenario"
4. **Watch the optimizer respond** — it jumps to the real historical date
5. **Read the "Why" panel** (right side) to understand the rationale
6. **Click "Reset to Defaults"** to start fresh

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

## Executive Demo Script (15 minutes)

This is a structured walkthrough for presenting to senior executives.

### Opening (2 minutes)

> "This simulator teaches how battery optimizers think. Every decision balances four competing strategies—and I'll show you why that matters for our merchant revenue."

1. Point to the **Decision Display** in the center
2. Explain: "The optimizer is always choosing between: physical arbitrage, ancillary services, financial positions, or holding SOC for scarcity"

### Act 1: The Risk Ladder (3 minutes)

> "First, let's understand the risk ladder. This shows how we can earn more by taking more risk—but each rung has trade-offs."

1. Click through **Rungs 1-6** on the Risk Ladder
2. For each rung, point out:
   - What strategies become available
   - What risk increases
   - What the "heat level" indicator shows

**Key insight:** "Rung 1 is defensive—mostly hold and AS. Rung 6 is aggressive—everything is in play. Most operators live at Rung 3-4."

### Act 2: Risk Profiles (3 minutes)

> "Now, within any rung, we can adjust our personality—how we weight different risks."

1. Cycle through the **5 Risk Profiles**: Conservative → Aggressive
2. Watch how the same market conditions produce different decisions
3. Point to the **Rationale Panel** to show how haircuts change

**Key insight:** "A conservative profile might skip a $500 trade because of confidence haircuts. An aggressive profile takes it. Same data, different decisions."

### Act 3: Historical Playback (4 minutes)

> "Let's see this in action with real ERCOT data."

1. Enable **Historical Mode** (checkbox in header)
2. Press **Play** on the playback controls
3. Watch decisions change as real prices flow through
4. Pause at an interesting moment and explain the decision

**Key insight:** "Notice how the optimizer holds for scarcity here? It's seeing high RT prices ahead and preserving optionality."

### Act 4: Profile Comparison (3 minutes)

> "Finally, let's backtest—which profile would have won?"

1. Click **Compare Profiles** button
2. Run the backtest
3. Show the results table:
   - Which profile had the best P&L?
   - Which had the lowest drawdown?
   - How did cycle usage differ?

**Key insight:** "Conservative won in Q2 when volatility spiked. Aggressive won in Q3 when spreads were predictable. This is why profile selection matters."

### Closing

> "The takeaway: Batteries make money four ways. The optimizer's job is to pick the best one each interval, adjusted for risk. Risk profiles and ladder rungs let us tune how aggressive or defensive we want to be."

**Questions to prompt:**
- "What happens if our forecast is wrong?"
- "Why would we ever hold instead of trading?"
- "How does RTC+B change this?"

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
├── types/                    # TypeScript type definitions
├── engine/
│   ├── decisionEngine.ts     # Core decision logic
│   └── extendedDecisionEngine.ts  # Profile/ladder integration
├── generators/
│   ├── priceGenerator.ts     # Synthetic price generation
│   └── forecastGenerator.ts  # Forecast with confidence bands
├── components/
│   ├── panels/
│   │   ├── ControlPanel.tsx
│   │   ├── DecisionDisplay.tsx
│   │   ├── RationalePanel.tsx
│   │   ├── ScenarioBar.tsx          # Top-of-page scenario selector
│   │   ├── ScenarioPresets.tsx
│   │   ├── BreakItControls.tsx
│   │   ├── RiskLadder.tsx           # 6-rung ladder UI
│   │   ├── RiskProfileSelector.tsx  # Profile buttons
│   │   ├── RiskProfileCard.tsx      # Profile summary
│   │   ├── ProfileComparison.tsx    # Backtest modal
│   │   ├── HistoricalDataStatus.tsx # CSV load status
│   │   └── PlaybackControls.tsx     # Play/pause/seek
│   └── charts/
│       ├── ForecastChart.tsx
│       ├── ValueBars.tsx
│       ├── ConstraintGauges.tsx
│       ├── PnLAttribution.tsx
│       └── RiskReturnVisual.tsx     # Risk↔return education
└── utils/
    ├── scenarioPresets.ts           # 8 scenarios with SELECTIONS/ACTIONS/RESULTS
    ├── scenarioWindowFinder.ts      # Matches scenarios to real CSV dates
    ├── riskLadder.ts                # Ladder configuration
    ├── riskProfiles.ts              # Profile definitions
    └── historicalDataLoader.ts      # CSV parsing

public/
└── data/
    └── ercot-historical.csv  # Historical ERCOT data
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

✓ "DA↔RT financial positions monetize forecastable mispricing without cycling"
✓ "Confidence controls aggressiveness—low confidence means defensive posture"
✓ "Cycles are inventory; SOC is optionality"
✓ "Ancillaries can dominate because they pay for speed with low throughput"
✓ "Scarcity is the option value that justifies holding SOC"
✓ "Under RTC+B, feasibility and SOC commitments become continuously binding"
✓ "The risk ladder shows how to earn more by accepting more risk"
✓ "Risk profiles are the optimizer's personality—conservative vs aggressive"
✓ "Profile selection should match market conditions and risk tolerance"

## License

This is an educational tool for executive training. All ERCOT concepts are simplified for intuition-building.

## Vendor Neutrality

This simulator is research-grounded and vendor-neutral. It teaches optimizer logic without promoting any specific commercial platform.

---

**Built for executives who need to understand how merchant batteries make money in ERCOT.**
