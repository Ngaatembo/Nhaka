import { EquipmentItem } from './types';

/** Fictional demonstration equipment. Specifications are illustrative, not Nhaka data. */
export const SEED_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'EQ-PLATE-95',
    code: 'DEMO-COMP-95',
    name: 'Forward Vibratory Plate Compactor (Demo Unit)',
    category: 'construction',
    subCategory: 'Soil & Aggregate Compaction',
    shortSummary:
      'Illustrative 95 kg-class forward vibratory plate compactor engineered for trench backfilling, crushed-stone sub-base preparation, and interlocking paving works.',
    applicationTags: ['Sub-base Preparation', 'Trench Backfill', 'Block Paving'],
    driveType: 'Air-Cooled Petrol / Diesel Option (Illustrative)',
    availabilityNote: 'Pilot Showcase Unit — Confirmed on Enquiry',
    supplyModes: ['Purchase', 'Hire Enquiry', 'Special Order'],
    indicativeRangeLabel: 'Demonstration Record — Formal Quote Upon Assessment',
    imageUrl: '/src/assets/images/demo_plate_compactor_1796237893238.jpg',
    isFeaturedPilot: true,
    isDemo: true,
    keyHighlights: [
      { label: 'Class Weight (Demo)', value: '90–100 kg' },
      { label: 'Centrifugal Force', value: '18–20 kN' },
      { label: 'Compaction Depth', value: 'Up to 300 mm' },
      { label: 'Base Plate', value: '520 × 480 mm' },
    ],
    specs: [
      {
        label: 'Operating Weight Class',
        value: '90 – 100 kg (Illustrative Spec)',
        note: 'Representative class weight for pilot demonstration only',
      },
      {
        label: 'Centrifugal Force',
        value: '18 – 20 kN (Illustrative Spec)',
        note: 'Suitable for granular sub-base & interlocking paver bedding',
      },
      {
        label: 'Plate Dimensions',
        value: '520 × 480 mm Cast Base (Illustrative)',
        note: 'Rounded bevel edge for asphalt patching & trench edges',
      },
      {
        label: 'Powertrain Configuration',
        value: '4-Stroke Industrial Engine (Illustrative)',
        note: 'Confirmed against buyer fuel preference during assessment',
      },
      {
        label: 'Compaction Depth',
        value: 'Up to 300 mm per lift (Illustrative)',
        note: 'Depends on aggregate moisture & soil classification',
      },
      {
        label: 'Vibration Isolation',
        value: 'Heavy-duty shock mounts & folding guide handle',
      },
    ],
    applicationMatrix: [
      {
        surface: 'Crushed-Stone Road Sub-Base',
        suitability: 'Optimal',
        guidance: '200–300 mm lifts; 3–4 passes per layer for uniform density.',
      },
      {
        surface: 'Interlocking Block Paving',
        suitability: 'Optimal',
        guidance: 'Recommend optional rubber paving pad to prevent block scuffing.',
      },
      {
        surface: 'Sand & Gravel Trench Backfill',
        suitability: 'Suitable',
        guidance: 'Verify minimum 550 mm trench clearance before mobilization.',
      },
      {
        surface: 'Heavy Cohesive Clay',
        suitability: 'Consult Desk',
        guidance: 'Consider pairing with DEMO-RAM-72 trench rammer for deep clay.',
      },
    ],
    technicalSupportNote:
      'Nhaka technical assistance reviews soil type, lift thickness, and daily operating hours prior to formal quotation.',
    sparesReadinessNote:
      'Routine wear items (V-belts, shock mounts, air filters, exciter bearings) covered under after-sales spare parts consultation.',
  },
  {
    id: 'EQ-RAM-72',
    code: 'DEMO-RAM-72',
    name: 'Heavy-Duty Trench Tamping Rammer (Demo Unit)',
    category: 'construction',
    subCategory: 'Cohesive Soil & Trench Compaction',
    shortSummary:
      'Illustrative upright jumping-jack rammer built for narrow utility trenches, foundation footings, and high-impact cohesive clay soils.',
    applicationTags: ['Utility Trenches', 'Cohesive Clay', 'Foundation Footings'],
    driveType: '4-Stroke Petrol (Illustrative)',
    availabilityNote: 'Pilot Unit — Purchase & Short-Term Hire Enquiry',
    supplyModes: ['Purchase', 'Hire Enquiry'],
    indicativeRangeLabel: 'Demonstration Record — Request Technical Quote',
    imageUrl: '/src/assets/images/demo_tamping_rammer_1796237893937.jpg',
    isFeaturedPilot: false,
    isDemo: true,
    keyHighlights: [
      { label: 'Class Weight (Demo)', value: '70–75 kg' },
      { label: 'Impact Force', value: '13–15 kN' },
      { label: 'Percussion Rate', value: '640–680 bpm' },
      { label: 'Shoe Footprint', value: '330 × 285 mm' },
    ],
    specs: [
      { label: 'Operating Weight Class', value: '70 – 75 kg (Illustrative Spec)' },
      { label: 'Impact Force', value: '13 – 15 kN (Illustrative Spec)' },
      { label: 'Shoe Size', value: '330 × 285 mm Laminated Steel (Illustrative)' },
      { label: 'Percussion Rate', value: '640 – 680 blows/min (Illustrative)' },
    ],
    applicationMatrix: [
      {
        surface: 'Sewer & Water Utility Trenches',
        suitability: 'Optimal',
        guidance: 'Compact 285 mm shoe width clears narrow shored trenches.',
      },
      {
        surface: 'Cohesive Clay & Silt Backfill',
        suitability: 'Optimal',
        guidance: 'High vertical impact energy breaks air pockets in clay.',
      },
      {
        surface: 'Wide Block Paving Aprons',
        suitability: 'Consult Desk',
        guidance: 'Use DEMO-COMP-95 plate compactor for flat paving finishes.',
      },
    ],
    technicalSupportNote:
      'Recommended where narrow trench geometry restricts plate compactor manoeuvrability.',
    sparesReadinessNote:
      'Protective bellows, foot plates, and carburettor service kits coordinated via Nhaka spares desk.',
  },
  {
    id: 'EQ-ROLL-650',
    code: 'DEMO-ROLL-650',
    name: 'Walk-Behind Twin-Drum Vibratory Roller (Demo Unit)',
    category: 'construction',
    subCategory: 'Roadworks & Asphalt Compaction',
    shortSummary:
      'Illustrative pedestrian twin-drum roller for municipal road patching, commercial driveway surfacing, and high-output sub-base compaction.',
    applicationTags: ['Road Patching', 'Asphalt Surfacing', 'Driveway Sub-base'],
    driveType: 'Electric-Start Diesel (Illustrative)',
    availabilityNote: 'Pilot Unit — Special Order & Fleet Purchase',
    supplyModes: ['Purchase', 'Special Order'],
    indicativeRangeLabel: 'Demonstration Record — Request Fleet Quote',
    imageUrl: '/src/assets/images/demo_vibratory_roller_1796237894729.jpg',
    isFeaturedPilot: false,
    isDemo: true,
    keyHighlights: [
      { label: 'Class Weight (Demo)', value: '620–680 kg' },
      { label: 'Drum Width', value: '650 mm Twin' },
      { label: 'Centrifugal Force', value: '22–25 kN' },
      { label: 'Water Tank', value: '35 L Gravity' },
    ],
    specs: [
      { label: 'Operating Weight Class', value: '620 – 680 kg (Illustrative Spec)' },
      { label: 'Drum Width', value: '650 mm Twin Drum (Illustrative)' },
      { label: 'Centrifugal Force', value: '22 – 25 kN (Illustrative Spec)' },
      { label: 'Water Tank Capacity', value: '35 L Gravity Sprinkler (Illustrative)' },
    ],
    applicationMatrix: [
      {
        surface: 'Asphalt Patching & Parking Aprons',
        suitability: 'Optimal',
        guidance: 'Integrated water sprinkler prevents hot-mix pickup on drums.',
      },
      {
        surface: 'Road Shoulder Rehabilitation',
        suitability: 'Optimal',
        guidance: 'Dual hydrostatic drums deliver consistent density on wide lanes.',
      },
    ],
    technicalSupportNote:
      'Hydrostatic drive and scraper bar inspection included in pre-delivery technical review.',
    sparesReadinessNote:
      'Hydraulic filter elements, drum scrapers, and starter components supported via scheduled orders.',
  },
  {
    id: 'EQ-MIX-350',
    code: 'DEMO-MIX-350',
    name: 'Towable Site Concrete Mixer 350L (Demo Unit)',
    category: 'construction',
    subCategory: 'Concrete Mixing & Site Batching',
    shortSummary:
      'Illustrative towable tilting drum mixer for structural concrete pours, storm-drain culvert casting, and multi-site building contractors.',
    applicationTags: ['Structural Pours', 'Culvert Casting', 'Building Sites'],
    driveType: 'Diesel / Petrol Option (Illustrative)',
    availabilityNote: 'Pilot Unit — Purchase, Hire & Special Order',
    supplyModes: ['Purchase', 'Hire Enquiry', 'Special Order'],
    indicativeRangeLabel: 'Demonstration Record — Request Batching Quote',
    imageUrl: '/src/assets/images/demo_concrete_mixer_1796237892867.jpg',
    isFeaturedPilot: false,
    isDemo: true,
    keyHighlights: [
      { label: 'Drum Volume (Demo)', value: '350 L' },
      { label: 'Mixed Output', value: '260–280 L' },
      { label: 'Mobility', value: 'Road Tow Frame' },
      { label: 'Discharge', value: 'Geared Tilt Lock' },
    ],
    specs: [
      { label: 'Drum Volume', value: '350 L Nominal (Illustrative Spec)' },
      { label: 'Batch Output', value: '260 – 280 L Mixed (Illustrative)' },
      { label: 'Chassis', value: 'Heavy-duty tow frame with pneumatic tyres (Illustrative)' },
      { label: 'Tilt Mechanism', value: 'Geared handwheel lock (Illustrative)' },
    ],
    applicationMatrix: [
      {
        surface: 'Culvert & Kerb Site Casting',
        suitability: 'Optimal',
        guidance: '260 L batch output pairs smoothly with 50 kg bag mixes.',
      },
      {
        surface: 'Remote Rural Road Mobilization',
        suitability: 'Suitable',
        guidance: 'Confirm site hitch pin compatibility during technical desk call.',
      },
    ],
    technicalSupportNote:
      'Matched to contractor bag-per-hour output requirements and site towability constraints.',
    sparesReadinessNote:
      'Ring gears, pinion bearings, and engine service kits tracked under after-sales support.',
  },
];
