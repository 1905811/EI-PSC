Absolutely. You have a good point to start the frontend because the backend already gives us a clear data model and API direction.

One important constraint from where we left off: **you don't want to install Node.js because of the disk-space issue**, so I would **not start with React/Vite yet**. We can build the frontend using **HTML + CSS + JavaScript served directly by FastAPI**, while keeping the structure modular enough that it can later be migrated to React if you want.

### 1. What I would build

I would structure the overall application like this:

```text
                    ┌──────────────────────┐
                    │        USER          │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    WEB INTERFACE     │
                    │                      │
                    │  Upload PDF          │
                    │  View paper          │
                    │  View materials      │
                    │  View evidence       │
                    │  View device         │
                    │  View performance    │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │     FASTAPI API      │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼─────────────────┐
              │                │                 │
              ▼                ▼                 ▼
       ┌────────────┐   ┌─────────────┐   ┌─────────────┐
       │ PDF Parser │   │   Process   │   │  Database   │
       │            │   │   Engine    │   │             │
       └────────────┘   └──────┬──────┘   └─────────────┘
                               │
             ┌─────────────────┼─────────────────┐
             ▼        ▼        ▼        ▼        ▼
          PubChem  Crossref  ORCID    HSE     OSHA
```

The **frontend's job is not to perform the extraction**. Its job is to give the user a clean way to:

1. Upload a paper.
2. Start the analysis.
3. See what the backend extracted.
4. Inspect the evidence supporting each extracted item.
5. Correct/edit extracted information.
6. Search/filter the resulting BOM.
7. Eventually access the additional EHS, LCA, device and performance information.

---

# 2. I recommend starting with this frontend

Rather than trying to build every page immediately, I'd build the MVP in stages.

### Stage 1 — Core interface

```text
frontend/
│
├── static/
│   ├── css/
│   │   └── style.css
│   │
│   ├── js/
│   │   ├── app.js
│   │   ├── upload.js
│   │   └── results.js
│   │
│   └── images/
│
└── templates/
    ├── index.html
    ├── results.html
    └── paper.html
```

And eventually:

```text
frontend/
│
├── static/
│   ├── css/
│   │   ├── style.css
│   │   ├── upload.css
│   │   └── results.css
│   │
│   └── js/
│       ├── app.js
│       ├── upload.js
│       ├── results.js
│       ├── materials.js
│       └── evidence.js
│
└── templates/
    ├── base.html
    ├── index.html
    ├── results.html
    ├── materials.html
    ├── evidence.html
    ├── device.html
    ├── performance.html
    └── settings.html
```

This is deliberately simple and requires **no Node/npm installation**.

---

# 3. The first screen

I'd make the initial page something like:

```text
┌─────────────────────────────────────────────────────────────┐
│  PEROVSKITE MATERIALS EXTRACTOR                             │
│  Scientific Paper → Structured Bill of Materials            │
├───────────────┬─────────────────────────────────────────────┤
│               │                                             │
│  Dashboard    │              Analyse a Paper               │
│               │                                             │
│  Upload       │     ┌─────────────────────────────────┐     │
│               │     │                                 │     │
│  Papers       │     │        Drop PDF here            │     │
│               │     │                                 │     │
│  Materials    │     │             or                  │     │
│               │     │       [ Browse files ]          │     │
│  Evidence     │     │                                 │     │
│               │     └─────────────────────────────────┘     │
│  Device       │                                             │
│               │     Supported format: PDF                   │
│  Performance  │                                             │
│               │                                             │
│  Settings     │     ┌─────────────────────────────────┐     │
│               │     │ Paper analysis                   │     │
│               │     │                                  │     │
│               │     │ ○ Extract materials              │     │
│               │     │ ○ Identify devices               │     │
│               │     │ ○ Extract experimental details   │     │
│               │     │                                  │     │
│               │     │              [ Analyse ]          │     │
│               │     └─────────────────────────────────┘     │
│               │                                             │
└───────────────┴─────────────────────────────────────────────┘
```

The key thing is that **the user shouldn't need to know anything about the backend**.

They upload:

> `example_perovskite_paper.pdf`

and click:

> **Analyse Paper**

The frontend then calls your FastAPI endpoint.

---

# 4. Then we need a results dashboard

This is where your data models become particularly useful.

For example:

```text
┌─────────────────────────────────────────────────────────────┐
│ Paper: Example Perovskite Solar Cell                        │
│ DOI: 10.xxxx/xxxxx                                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ANALYSIS SUMMARY                                           │
│                                                             │
│  Materials       17       Devices       2                   │
│  Experiments     8        Measurements  31                  │
│  Evidence        46       Layers        7                   │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  BILL OF MATERIALS                                          │
│                                                             │
│  Material       Role             Amount       Evidence      │
│  ─────────────────────────────────────────────────────────  │
│  PbI₂           Precursor        1.0 mmol     ✓ Page 4      │
│  MAI            Precursor        1.0 mmol     ✓ Page 4      │
│  DMF            Solvent          2 mL         ✓ Page 4      │
│  IPA            Solvent          10 mL        ✓ Page 5      │
│  Spiro-OMeTAD   HTL              72 mg        ✓ Page 6      │
│                                                             │
│                 [ View all materials ]                      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

This is where the frontend becomes much more than just an upload form.

---

# 5. Your models map nicely onto the interface

You currently have:

```text
Paper
Material
Measurement
Evidence
Experiment
Sample
Device
Layer
Performance
```

I would **not make every model a completely separate page**.

Instead, I'd organise them around the user's workflow:

### Paper

```text
Paper
 ├── Metadata
 ├── Authors
 ├── DOI
 ├── Journal
 └── Publication information
```

### Materials

```text
Materials
 ├── Name
 ├── Formula
 ├── CAS
 ├── Role
 ├── Quantity
 ├── Unit
 ├── Supplier
 └── Evidence
```

### Experimental procedure

```text
Experiment
 ├── Step
 ├── Conditions
 ├── Temperature
 ├── Time
 ├── Atmosphere
 └── Materials used
```

### Device

```text
Device
 ├── Architecture
 ├── Layers
 │    ├── Substrate
 │    ├── ETL
 │    ├── Perovskite
 │    ├── HTL
 │    └── Electrode
 └── Performance
```

### Evidence

This is particularly important for your application.

Instead of just saying:

> PbI₂ — 1 mmol

the interface should allow the user to see:

```text
PbI₂
────────────────────────────────

Role
Precursor

Quantity
1.0 mmol

Source
Experimental section

Evidence
Page 4

Extracted text
"PbI₂ (1 mmol) and MAI (1 mmol)
were dissolved in DMF..."

[ View source ]    [ Edit ]
```

That makes the extraction **auditable**, which is extremely valuable for a scientific-data tool.

---

# 6. I would therefore use this navigation

I'd keep the navigation relatively small:

```text
┌──────────────────────┐
│                      │
│  PEROVSKITE          │
│  DATA EXTRACTOR      │
│                      │
│  ──────────────────  │
│                      │
│  🏠 Dashboard        │
│                      │
│  📄 Upload Paper     │
│                      │
│  📋 Materials        │
│                      │
│  🧪 Experiments      │
│                      │
│  🔬 Devices          │
│                      │
│  📊 Performance      │
│                      │
│  🔎 Evidence         │
│                      │
│  ⚙ Settings          │
│                      │
└──────────────────────┘
```

Then the main area changes depending on the selected section.

---

# 7. Most importantly: connect it to your existing API

Your frontend should eventually make requests such as:

```text
POST /analyse
```

with:

```text
PDF
 ↓
FastAPI
 ↓
PDF parser
 ↓
Extraction
 ↓
Database/external services
 ↓
Structured models
 ↓
JSON response
 ↓
Frontend
```

For example, FastAPI could return something conceptually like:

```json
{
    "paper": {
        "title": "Example Perovskite Solar Cell",
        "doi": "10.xxxx/example"
    },
    "materials": [
        {
            "name": "PbI2",
            "role": "precursor",
            "quantity": 1.0,
            "unit": "mmol"
        }
    ],
    "devices": [],
    "experiments": [],
    "evidence": []
}
```

The JavaScript then takes that JSON and turns it into the tables/cards you see in the interface.

---

# 8. I suggest we build this incrementally

Rather than dumping a huge frontend onto your project, I'd do it in this order:

### Step 1 — Frontend skeleton

Create:

```text
frontend/
├── templates/
│   └── index.html
│
└── static/
    ├── css/
    │   └── style.css
    │
    └── js/
        └── app.js
```

and make FastAPI serve it.

### Step 2 — Upload interface

Get:

```text
PDF → Upload → FastAPI
```

working.

### Step 3 — Loading/processing screen

Something like:

```text
Analysing paper...

✓ PDF uploaded
✓ Text extracted
✓ Materials identified
○ Checking database
○ Gathering evidence
○ Building BOM
```

### Step 4 — Results page

Display your actual `Paper`, `Material`, `Experiment`, etc. models.

### Step 5 — Evidence interface

Allow the user to trace every extracted value back to the paper.

### Step 6 — Editing/validation

For example:

```text
Material: PbI₂
Quantity: [ 1.00 ]
Unit:     [ mmol ▼ ]
Role:     [ Precursor ▼ ]

        [ Save correction ]
```

### Step 7 — Database/external-service results

Only once the basic extraction interface works, expose things like:

```text
PubChem
Crossref
ORCID
HSE
OSHA
```

to the user.

---

## One thing I would change in your overall architecture

I'd make the relationship between the frontend and backend explicit:

```text
                         USER
                           │
                           ▼
                  ┌─────────────────┐
                  │  WEB FRONTEND   │
                  │                 │
                  │ HTML/CSS/JS     │
                  └────────┬────────┘
                           │
                       HTTP/JSON
                           │
                           ▼
                  ┌─────────────────┐
                  │    FASTAPI      │
                  │      API        │
                  └────────┬────────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
              ▼            ▼            ▼
         PDF Parser   Process Engine  Database
                           │
             ┌─────────────┼──────────────┐
             ▼             ▼              ▼
          PubChem       Crossref        ORCID
             │
             ▼
          EHS APIs
        HSE / OSHA
                           │
                           ▼
                  Structured Results
                           │
                           ▼
                  PostgreSQL Database
                           │
                           ▼
                  Search & Analytics
```

That gives you a very clean separation:

**Frontend = presentation and user interaction**

**FastAPI = API/orchestration**

**Processing layer = extraction and enrichment**

**Database = persistence**

**External services = supplementary authoritative information**

That is a much more scalable architecture than putting extraction logic into the frontend.

### What I'd recommend we do next

Since your backend is already working and your model tests are passing, **the next practical step is to create the actual frontend skeleton and connect it to your existing FastAPI `/analyse` endpoint**.

If you show me your current **`backend/main.py`** (and, ideally, `models/common.py` plus one or two of the model files), I can work directly from your actual API and give you the exact files to create rather than making assumptions about your response schema.



# 9 Test Paper
171 "materials" extracted from paper - includes abb. of words (e.g. PSC and PCE)

{
  "materials": [
    {
      "name": "APTSCs",
      "matched_alias": "APTSCs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "WBG",
      "matched_alias": "WBG",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 134307820,
      "canonical_name": "Ag-270",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "NBG",
      "matched_alias": "NBG",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 445382,
      "canonical_name": "N-beta-D-Glucopyranosylacetamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PCE",
      "matched_alias": "PCE",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSCs",
      "matched_alias": "PSCs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "FF",
      "matched_alias": "FF",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 65104,
      "canonical_name": "Phenylalanylphenylalanine",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSCs12",
      "matched_alias": "APTSCs12",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ICLs",
      "matched_alias": "ICLs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "NIR",
      "matched_alias": "NIR",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSC",
      "matched_alias": "APTSC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PV",
      "matched_alias": "PV",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CTL",
      "matched_alias": "CTL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 6420129,
      "canonical_name": "Cis-(1R,2S)-2-amino-1,2,3,4-tetrahydronaphthalen-1-OL",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "ICL",
      "matched_alias": "ICL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 24640,
      "canonical_name": "Iodine chloride",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "DMSO",
      "matched_alias": "DMSO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 679,
      "canonical_name": "Dimethyl Sulfoxide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "DMF",
      "matched_alias": "DMF",
      "confidence": null,
      "source": "database",
      "pubchem_cid": 6228,
      "canonical_name": "Dimethylformamide",
      "verification": "identity_unverified",
      "full": "Dimethylformamide",
      "risk": "HIGH",
      "env": 6,
      "health": 8,
      "safety": 6,
      "role": "solvent",
      "hazards": [
        "Reproductive toxicity",
        "Skin absorption hazard"
      ]
    },
    {
      "name": "CH3NH3PbI3",
      "matched_alias": "CH3NH3PbI3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MAPbI3",
      "matched_alias": "MAPbI3",
      "confidence": null,
      "source": "NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "formula": "MAPbI3",
      "hill_formula": "CH6I3NPb",
      "nomad_entry_id": "--7QgUnINWBA_TA8jw3CCbRCRrcH",
      "verification": "nomad_formula_match",
      "risk": "UNKNOWN"
    },
    {
      "name": "MAPbBr3",
      "matched_alias": "MAPbBr3",
      "confidence": null,
      "source": "NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "formula": "MAPbBr3",
      "hill_formula": "CH6Br3NPb",
      "nomad_entry_id": "-Zry8Evu3sKsw_mmbwvXU9CwwlrC",
      "verification": "nomad_formula_match",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSCs29",
      "matched_alias": "APTSCs29",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "NiOx",
      "matched_alias": "NiOx",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "EQE",
      "matched_alias": "EQE",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 134814262,
      "canonical_name": "(2~{S},3~{R})-4-[[(2~{S})-3-methyl-1-[[(2~{S})-3-methyl-1-oxidanylidene-1-phenylmethoxy-butan-2-yl]amino]-1-oxidanylidene-butan-2-yl]amino]-3-oxidanyl-4-oxidanylidene-2-propan-2-yl-butanoic acid",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "TiO2",
      "matched_alias": "TiO2",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 26042,
      "canonical_name": "Titanium dioxide",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "FTO",
      "matched_alias": "FTO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 5479543,
      "canonical_name": "L-685,458",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PCBM",
      "matched_alias": "PCBM",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 53384373,
      "canonical_name": "3'H-Cyclopropa[1,9] [5,6]fullerene-C60-Ih-3'-butanoic acid 3'-phenyl methyl ester",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEDOT",
      "matched_alias": "PEDOT",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSS",
      "matched_alias": "PSS",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 75905,
      "canonical_name": "4-Styrenesulfonic acid",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "ITO",
      "matched_alias": "ITO",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "OMeTAD",
      "matched_alias": "OMeTAD",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CH3NH3Sn1",
      "matched_alias": "CH3NH3Sn1",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "BCP",
      "matched_alias": "BCP",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ZTO",
      "matched_alias": "ZTO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 26089,
      "canonical_name": "Zinc Chromate",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "SnO2",
      "matched_alias": "SnO2",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 29011,
      "canonical_name": "Cassiterite (SnO2)",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "NiO",
      "matched_alias": "NiO",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 14805,
      "canonical_name": "Nickel trioxide",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEI",
      "matched_alias": "PEI",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 9033,
      "canonical_name": "Aziridine",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PCEs",
      "matched_alias": "PCEs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MASn1",
      "matched_alias": "MASn1",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "SEM",
      "matched_alias": "SEM",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 14118408,
      "canonical_name": "2-Amino-3-(benzyloxy)propan-1-ol",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "IC",
      "matched_alias": "IC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CH",
      "matched_alias": "CH",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PVK",
      "matched_alias": "PVK",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 15143,
      "canonical_name": "N-Vinylcarbazole",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "CIGS",
      "matched_alias": "CIGS",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "DBL",
      "matched_alias": "DBL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 5362548,
      "canonical_name": "Lead, bis(octadecanoato)dioxodi-",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "FA0",
      "matched_alias": "FA0",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 2724967,
      "canonical_name": "4-Fluoroanthranilic acid",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "NCs",
      "matched_alias": "NCs",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 31398,
      "canonical_name": "Chlorosuccinimide",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "SAMs",
      "matched_alias": "SAMs",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 71773161,
      "canonical_name": "SAMS Peptide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "TCO",
      "matched_alias": "TCO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 5463599,
      "canonical_name": "Trans-Cyclooctene",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "TCOs",
      "matched_alias": "TCOs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "HTLs",
      "matched_alias": "HTLs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "HTL",
      "matched_alias": "HTL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 4369479,
      "canonical_name": "2-Acetyl-3-((4-Amino-2-Methyl-5-Pyrimidinyl)Methyl)-4-Methyl-5-(4,6,6-Trihydroxy-3,5-Dioxa-4,6-Diphosphahex-1-Yl)Thiazolium Inner Salt P,P'-Dioxide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "TMM",
      "matched_alias": "TMM",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "FDTD",
      "matched_alias": "FDTD",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "FEM",
      "matched_alias": "FEM",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "RCWA",
      "matched_alias": "RCWA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PDMS",
      "matched_alias": "PDMS",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ARC",
      "matched_alias": "ARC",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 494164,
      "canonical_name": "4-amino-7-[(2R,3R,4S,5R)-3,4-dihydroxy-5-(hydroxymethyl)tetrahydrofuran-2-yl]-6-hydrazino-pyrrolo[2,3-d]pyrimidine-5-carboxamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PTAA",
      "matched_alias": "PTAA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ALD",
      "matched_alias": "ALD",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "VOC",
      "matched_alias": "VOC",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 169449334,
      "canonical_name": "CHEMBL5597334",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "JSC",
      "matched_alias": "JSC",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 91623344,
      "canonical_name": "{(1,2,3,4,5-eta)-3-[4-({(R)-carboxy[(2R,4S)-4-carboxy-5,5-dimethyl-1,3-thiazolidin-2-yl]methyl}amino)-4-oxobutanoyl]cyclopentadienyl}[(1,2,3,4,5-eta)-cyclopentadienyl]ruthenium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "JEQE",
      "matched_alias": "JEQE",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "AZO",
      "matched_alias": "AZO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 3034285,
      "canonical_name": "Azoxystrobin",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "IZO",
      "matched_alias": "IZO",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PDC",
      "matched_alias": "PDC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "IO",
      "matched_alias": "IO",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 91530809,
      "canonical_name": "3-[(2Z,3E)-3-(hydroxyimino)-2,3-dihydro-1H-indol-2-ylidene]-2,3-dihydro-1H-indol-2-one",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "AM1",
      "matched_alias": "AM1",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "SiO2",
      "matched_alias": "SiO2",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 24261,
      "canonical_name": "Silica",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "MgF2",
      "matched_alias": "MgF2",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 5360311,
      "canonical_name": "Magnesium fluoride, powder",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "CE",
      "matched_alias": "CE",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 23974,
      "canonical_name": "Cerium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "ICL45",
      "matched_alias": "ICL45",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ICL48",
      "matched_alias": "ICL48",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "LiF",
      "matched_alias": "LiF",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 224478,
      "canonical_name": "Lithium fluoride",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "CTLs",
      "matched_alias": "CTLs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "IZrO",
      "matched_alias": "IZrO",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "GZO",
      "matched_alias": "GZO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 11304743,
      "canonical_name": "Riociguat",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "ZnO",
      "matched_alias": "ZnO",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 14806,
      "canonical_name": "Desitin",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "II",
      "matched_alias": "II",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 7010568,
      "canonical_name": "Ile-Ile",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "III",
      "matched_alias": "III",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "IV",
      "matched_alias": "IV",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 435949,
      "canonical_name": "IV",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "ETL",
      "matched_alias": "ETL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 165416315,
      "canonical_name": "1-[1-(4-chlorophenyl)cyclopentane-1-carbonyl]-N-1H-pyrazolo[4,3-b]pyridin-5-yl-D-prolinamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "ETLs",
      "matched_alias": "ETLs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MeO",
      "matched_alias": "MeO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 128395,
      "canonical_name": "3'-(4-Methoxy-1-piperidinyl)-3'-deaminodaunorubicin",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PET",
      "matched_alias": "PET",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEN",
      "matched_alias": "PEN",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "FASnI3",
      "matched_alias": "FASnI3",
      "confidence": null,
      "source": "NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "formula": "FASnI3",
      "hill_formula": "CH5I3N2Sn",
      "nomad_entry_id": "-3jEr11Mqu3sbb-n9-Bt2ycV3S1U",
      "verification": "nomad_formula_match",
      "risk": "UNKNOWN"
    },
    {
      "name": "CsPbI3",
      "matched_alias": "CsPbI3",
      "confidence": null,
      "source": "NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "formula": "CsPbI3",
      "hill_formula": "CsI3Pb",
      "nomad_entry_id": "-86OdiVrUerbNRG0l9aObwIgg5LP",
      "verification": "nomad_formula_match",
      "risk": "UNKNOWN"
    },
    {
      "name": "VNPB",
      "matched_alias": "VNPB",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 59431022,
      "canonical_name": "N,N'-Bis(naphthalen-1-yl)-N,N'-bis(4-vinyl-phenyl)benzidine",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "SnOx",
      "matched_alias": "SnOx",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "HF",
      "matched_alias": "HF",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 23986,
      "canonical_name": "Hafnium",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSS75",
      "matched_alias": "PSS75",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEG",
      "matched_alias": "PEG",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 174,
      "canonical_name": "Ethylene Glycol",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PCE57",
      "matched_alias": "PCE57",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "LBG",
      "matched_alias": "LBG",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 137796782,
      "canonical_name": "Ndi-091143",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEIE",
      "matched_alias": "PEIE",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PFN",
      "matched_alias": "PFN",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PVSK",
      "matched_alias": "PVSK",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 5055241,
      "canonical_name": "Potassium ethenyl sulfate",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "SnO1",
      "matched_alias": "SnO1",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSCs33",
      "matched_alias": "APTSCs33",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ALD86",
      "matched_alias": "ALD86",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSS87",
      "matched_alias": "PSS87",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSCs30",
      "matched_alias": "APTSCs30",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "IQE",
      "matched_alias": "IQE",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 122367637,
      "canonical_name": "1,1,3-Tris(oxidanylidene)-2-(2-phenylethyl)-1,2-benzothiazole-6-sulfonamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PL",
      "matched_alias": "PL",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "TPC",
      "matched_alias": "TPC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "TRPL",
      "matched_alias": "TRPL",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "AAAS",
      "matched_alias": "AAAS",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "FSA",
      "matched_alias": "FSA",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 24856365,
      "canonical_name": "1-S-(carboxymethyl)-1-thio-beta-D-fructopyranose",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSC",
      "matched_alias": "PSC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CF3",
      "matched_alias": "CF3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PA",
      "matched_alias": "PA",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 23945,
      "canonical_name": "Protactinium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PHJ",
      "matched_alias": "PHJ",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 448926,
      "canonical_name": "N-((Aminooxy)Carbonyl)Aniline",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "AAH",
      "matched_alias": "AAH",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 445651,
      "canonical_name": "1-(N-4'-Nitrobenzyl-N-4'-carboxybutylamino)methylphosphonic acid",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "FA",
      "matched_alias": "FA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MA",
      "matched_alias": "MA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "VSn",
      "matched_alias": "VSn",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 135410865,
      "canonical_name": "GDP-beta-S",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "NH2",
      "matched_alias": "NH2",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 123329,
      "canonical_name": "Amino radical",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "PEA",
      "matched_alias": "PEA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "VFA",
      "matched_alias": "VFA",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 121363591,
      "canonical_name": "N-[(3-methoxyphenyl)methyl]-5H-[1]benzopyrano[3,4-c]pyridine-8-carboxamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "VMA",
      "matched_alias": "VMA",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 1245,
      "canonical_name": "Vanillylmandelic Acid",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "VPb",
      "matched_alias": "VPb",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 169408456,
      "canonical_name": "8-[2-(3-morpholin-4-yl-3-oxopropoxy)phenoxy]-5H-indolizin-4-ium-2-carbonitrile",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "IPb",
      "matched_alias": "IPb",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ISn",
      "matched_alias": "ISn",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 15074,
      "canonical_name": "Isonicotinamide",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "TRP",
      "matched_alias": "TRP",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 6305,
      "canonical_name": "L-Tryptophan",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PS",
      "matched_alias": "PS",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "SWPC",
      "matched_alias": "SWPC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "SnOCl",
      "matched_alias": "SnOCl",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CPRA",
      "matched_alias": "CPRA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSCs110",
      "matched_alias": "APTSCs110",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MPA",
      "matched_alias": "MPA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MAPb0",
      "matched_alias": "MAPb0",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "HCOOCs",
      "matched_alias": "HCOOCs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "DB",
      "matched_alias": "DB",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 56951718,
      "canonical_name": "Dubnium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "NASA",
      "matched_alias": "NASA",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "MEO",
      "matched_alias": "MEO",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 128395,
      "canonical_name": "3'-(4-Methoxy-1-piperidinyl)-3'-deaminodaunorubicin",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "GO",
      "matched_alias": "GO",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PGD",
      "matched_alias": "PGD",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "RA",
      "matched_alias": "RA",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 6328144,
      "canonical_name": "Radium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "SAM",
      "matched_alias": "SAM",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 34755,
      "canonical_name": "S-Adenosylmethionine",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "PGDs",
      "matched_alias": "PGDs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "AM",
      "matched_alias": "AM",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 23966,
      "canonical_name": "Americium",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "BIPV",
      "matched_alias": "BIPV",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "UC",
      "matched_alias": "UC",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 16217773,
      "canonical_name": "4-Isobutoxyphenylboronic acid",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "DC",
      "matched_alias": "DC",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 13711,
      "canonical_name": "Deoxycytidine",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "NaYF4",
      "matched_alias": "NaYF4",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CsPbF3",
      "matched_alias": "CsPbF3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSCs132",
      "matched_alias": "PSCs132",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PSCs137",
      "matched_alias": "PSCs137",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ZnB2O4",
      "matched_alias": "ZnB2O4",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "UV",
      "matched_alias": "UV",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 155487962,
      "canonical_name": "H-Abu-Abu-Abu-Abu-Abu-Abu-Abu-Abu-al",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "UCNPs",
      "matched_alias": "UCNPs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ECE",
      "matched_alias": "ECE",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 10401,
      "canonical_name": "epsilon-CAPROLACTONE",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "CuSCN",
      "matched_alias": "CuSCN",
      "confidence": 0.95,
      "source": "PubChem",
      "pubchem_cid": 61264,
      "canonical_name": "Cuprous thiocyanate",
      "verification": "formula_match_candidate",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSMs",
      "matched_alias": "APTSMs",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APTSM",
      "matched_alias": "APTSM",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "BK20202008",
      "matched_alias": "BK20202008",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "BK20190315",
      "matched_alias": "BK20190315",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "DLTD2109",
      "matched_alias": "DLTD2109",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PVs",
      "matched_alias": "PVs",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 447093,
      "canonical_name": "2-(Phenylsulfonyl)ethanethiol",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "ACS",
      "matched_alias": "ACS",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "ABX3",
      "matched_alias": "ABX3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "CH3NH3PbBr3",
      "matched_alias": "CH3NH3PbBr3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "IEEE",
      "matched_alias": "IEEE",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "RSC",
      "matched_alias": "RSC",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "NH",
      "matched_alias": "NH",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "PbI",
      "matched_alias": "PbI",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 13979866,
      "canonical_name": "2,9-Di(pentan-3-yl)anthra[2,1,9-def:6,5,10-d'e'f']diisoquinoline-1,3,8,10(2H,9H)-tetraone",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "IZRO",
      "matched_alias": "IZRO",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "OC",
      "matched_alias": "OC",
      "confidence": 0,
      "source": "PubChem",
      "pubchem_cid": 68406,
      "canonical_name": "1-Octacosanol",
      "verification": "formula_mismatch",
      "risk": "UNKNOWN"
    },
    {
      "name": "RRL",
      "matched_alias": "RRL",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "APL",
      "matched_alias": "APL",
      "confidence": null,
      "source": "PubChem",
      "pubchem_cid": 445824,
      "canonical_name": "N-(1-Benzyl-3,3,3-trifluoro-2,2-dihydroxy-propyl)-acetamide",
      "verification": "identity_unverified",
      "risk": "UNKNOWN"
    },
    {
      "name": "CsPbI",
      "matched_alias": "CsPbI",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "NaCsWO3",
      "matched_alias": "NaCsWO3",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    },
    {
      "name": "AIP",
      "matched_alias": "AIP",
      "confidence": 0,
      "source": "PubChem+NOMAD",
      "pubchem_cid": null,
      "canonical_name": null,
      "verification": "not_found",
      "risk": "UNKNOWN"
    }
  ],
  "text_length": 147123
}

# 10 