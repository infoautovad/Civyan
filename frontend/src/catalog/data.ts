export type DivisionSlug = 'engineering' | 'geospatial' | 'software' | 'labs'
export type ServiceDivision = Exclude<DivisionSlug, 'labs'>
export type Workflow = readonly [string, string, string]

interface Faq {
  question: string
  answer: string
}

interface Brief {
  title: string
  summary: string
  need: string
  capabilities: readonly string[]
  approach: Workflow
  tools: readonly string[]
  faqs: readonly Faq[]
}

interface Division extends Brief {
  slug: DivisionSlug
  number: string
}

interface Service extends Brief {
  slug: string
  division: ServiceDivision
  technologySlugs: readonly string[]
}

interface Technology extends Brief {
  slug: string
  division: ServiceDivision
}

const faq = (question: string, answer: string): Faq => ({ question, answer })

export const divisions: readonly Division[] = [
  {
    slug: 'engineering',
    number: '01',
    title: 'Engineering',
    summary:
      'Civil design and technical documentation that make infrastructure decisions traceable from first constraints to review.',
    need: 'Physical projects need a design basis that reconciles geometry, terrain, utilities, water and the requirements of the approving authority.',
    capabilities: [
      'Transportation and site geometry',
      'Catchment and drainage studies',
      'Coordinated CAD drawings and design records',
    ],
    approach: [
      'Establish surveys, constraints and design criteria',
      'Compare options and document trade-offs',
      'Coordinate drawings, quantities and review comments',
    ],
    tools: [
      'Design criteria register',
      'Survey and surface models',
      'CAD and calculation packages',
    ],
    faqs: [
      faq(
        'Can CIVYAN stamp or submit drawings?',
        'Engineering scope, responsibility for signed or sealed deliverables, and required local licensure must be agreed before work begins.',
      ),
    ],
  },
  {
    slug: 'geospatial',
    number: '02',
    title: 'Geospatial',
    summary:
      'Location intelligence that turns imagery, surveys and operational data into maps, analyses and field-ready tools.',
    need: 'A location decision is only as good as the coverage, accuracy and provenance of the layers behind it.',
    capabilities: [
      'Spatial data design and stewardship',
      'Earth imagery and location analysis',
      'Maps and geospatial interfaces',
    ],
    approach: [
      'Audit source coverage and coordinate systems',
      'Build repeatable transformations and quality checks',
      'Publish an interpretation suited to the decision',
    ],
    tools: ['Spatial databases', 'Coordinate transformations', 'Interactive maps'],
    faqs: [
      faq(
        'Can existing data be reused?',
        'Often. A scoping review checks its use rights, collection date, coordinate system, completeness and accuracy against the intended decision.',
      ),
    ],
  },
  {
    slug: 'software',
    number: '03',
    title: 'Software',
    summary:
      'Independent software delivery and modernization, from product discovery and application development to integration and operations.',
    need: 'A new or changing system must fit the people, data and operations it serves, with a clear path to testing, release and ownership.',
    capabilities: [
      'Web, mobile and platform development',
      'Enterprise integration, data and applied AI',
      'Quality, secure delivery and modernization',
    ],
    approach: [
      'Define outcomes, users and constraints',
      'Deliver a representative slice and test it',
      'Expand with an operational handoff and success measures',
    ],
    tools: ['Interface contracts', 'Acceptance tests', 'Release and operational documentation'],
    faqs: [
      faq(
        'Does software work require a civil or mapping project?',
        'No. The software division is an independent proposed offering and can scope a standalone application, platform or modernization effort.',
      ),
    ],
  },
  {
    slug: 'labs',
    number: '04',
    title: 'Labs',
    summary:
      'Research into the overlap between infrastructure, geospatial data and computation. Concepts are exploratory, not shipped products.',
    need: 'Some ideas need evidence before they belong in a delivery plan. A bounded experiment exposes assumptions, data limits and failure cases early.',
    capabilities: [
      'Constraint-driven design studies',
      'Infrastructure models and sensor-data experiments',
      'Human review patterns for assisted workflows',
    ],
    approach: [
      'Frame a falsifiable research question',
      'Test with synthetic or appropriately licensed inputs',
      'Record what held up, what failed and what remains unknown',
    ],
    tools: ['Synthetic scenarios', 'Reproducible notebooks', 'Prototype interfaces'],
    faqs: [
      faq(
        'Can a Labs concept be procured as a product?',
        'No. Labs content describes research directions and conceptual experiments; it does not announce a product, supported service or release date.',
      ),
    ],
  },
]

export const researchTopics = [
  {
    slug: 'computational-design',
    title: 'Constraint-driven corridor studies',
    question:
      'Which alignment options stay feasible when terrain or right-of-way assumptions change?',
    evidence:
      'Compare options on a synthetic site, then record which constraints dominate the result.',
  },
  {
    slug: 'digital-twins',
    title: 'Asset state and observational gaps',
    question:
      'Can an asset model make missing or stale field observations as visible as current readings?',
    evidence:
      'Feed simulated inspections and sensor gaps into an asset view and test whether readers can distinguish known from unknown states.',
  },
  {
    slug: 'applied-ai-models',
    title: 'Human review of assisted workflows',
    question:
      'When does an assisted recommendation save review time without losing a traceable decision?',
    evidence:
      'Compare a manual baseline to an assisted workflow on fictional cases, including deliberately ambiguous inputs.',
  },
] as const

export const services: readonly Service[] = [
  // Engineering
  {
    slug: 'transportation-engineering',
    title: 'Transportation engineering',
    division: 'engineering',
    summary:
      'Plan and develop road, junction and corridor geometry around movement, access, terrain and right-of-way constraints.',
    need: 'A corridor has to fit the vehicles, people and land it serves. An early alignment decision can carry consequences for access, grading and acquisition.',
    capabilities: [
      'Horizontal and vertical alignment studies',
      'Junction layouts and swept-path checks',
      'Cross-sections and corridor quantities',
    ],
    approach: [
      'Map network, survey and right-of-way constraints',
      'Compare alignments and turning envelopes',
      'Document preferred geometry and review dependencies',
    ],
    tools: ['Corridor models', 'Vehicle turning templates', 'Plan, profile and section sheets'],
    technologySlugs: ['engineering-cad', 'computational-design', 'gis-geospatial'],
    faqs: [
      faq(
        'What information helps start a corridor study?',
        'A survey or terrain surface, road classification, design vehicles, known utility and access constraints, and the applicable authority standards.',
      ),
    ],
  },
  {
    slug: 'land-development',
    title: 'Land development',
    division: 'engineering',
    summary:
      'Coordinate site layout, grading, circulation and service interfaces before isolated decisions become site-wide conflicts.',
    need: 'A viable plot plan must reconcile usable space with access levels, earthworks, easements and connection points.',
    capabilities: [
      'Site feasibility and layout options',
      'Grading and cut/fill comparisons',
      'Utility and circulation interface coordination',
    ],
    approach: [
      'Build a base from boundaries, levels and constraints',
      'Test a site layout against grading and access',
      'Flag approvals and coordinate service interfaces',
    ],
    tools: ['Topographic surfaces', 'Earthwork comparison schedules', 'Site coordination drawings'],
    technologySlugs: ['engineering-cad', 'computational-design', 'gis-geospatial'],
    faqs: [
      faq(
        'Is a concept grading plan ready for construction?',
        'No. It guides feasibility and coordination; construction documentation depends on verified surveys, approvals and the agreed licensed engineering scope.',
      ),
    ],
  },
  {
    slug: 'water-resources',
    title: 'Water resources',
    division: 'engineering',
    summary:
      'Study catchment response, water levels and flood exposure to establish defensible assumptions for planning and design.',
    need: 'Water behavior extends beyond the project boundary. Upstream inflows, downstream levels and rainfall assumptions can change the decision.',
    capabilities: [
      'Catchment delineation and runoff estimation',
      'Hydraulic scenario and flood-level studies',
      'Sensitivity checks for uncertain boundary conditions',
    ],
    approach: [
      'Screen terrain, rainfall and observed records',
      'Establish a model basis and compare scenarios',
      'Report flood behavior, assumptions and uncertainty',
    ],
    tools: ['Terrain rasters', 'Rainfall and flow records', 'Hydrologic and hydraulic models'],
    technologySlugs: ['hydrologic-modeling', 'gis-geospatial', 'earth-observation'],
    faqs: [
      faq(
        'Can a model be calibrated without observations?',
        'Calibration needs observations. Where they are unavailable, assumptions and sensitivity tests can be documented, but they are not a substitute for calibration.',
      ),
    ],
  },
  {
    slug: 'drainage',
    title: 'Stormwater and drainage',
    division: 'engineering',
    summary:
      'Develop surface and piped drainage concepts that manage runoff, connect to outfalls and account for exceedance.',
    need: 'An undersized inlet, poor fall or constrained outfall can turn a local grading issue into a site-wide drainage problem.',
    capabilities: [
      'Inlet, pipe, swale and outfall layout',
      'Detention and peak-flow checks',
      'Overland flow and maintenance access review',
    ],
    approach: [
      'Map flow paths and discharge constraints',
      'Test conveyance, storage and overflow scenarios',
      'Coordinate levels, connections and inspection needs',
    ],
    tools: ['Drainage network models', 'Inlet and pipe schedules', 'Grading and drainage plans'],
    technologySlugs: ['hydrologic-modeling', 'engineering-cad', 'digital-twins'],
    faqs: [
      faq(
        'How does this differ from water resources?',
        'Drainage focuses on local collection, conveyance and discharge. Water resources studies establish broader catchment behavior and flood conditions that can inform that network.',
      ),
    ],
  },
  {
    slug: 'cad-drafting',
    title: 'CAD and technical drafting',
    division: 'engineering',
    summary:
      'Produce coordinated technical drawings and model exchanges with explicit standards, references and revision control.',
    need: 'Drawings become hard to trust when source references, units and revision responsibility are unclear.',
    capabilities: [
      'Plan, profile, section and detail drafting',
      'Layer, title block and sheet standardization',
      'Drawing exchange and revision checks',
    ],
    approach: [
      'Confirm source references and drafting standards',
      'Build views, annotations and coordinated sheets',
      'Check units, references, revisions and exports',
    ],
    tools: ['DWG and DXF exchange', 'Layer and plotting standards', 'Drawing transmittals'],
    technologySlugs: ['engineering-cad', 'computational-design'],
    faqs: [
      faq(
        'Does drafting include design approval?',
        'No. Drafting can document an agreed design basis; responsibility for design decisions, approvals and sign-off is defined separately.',
      ),
    ],
  },
  // Geospatial
  {
    slug: 'gis-services',
    title: 'GIS and spatial data',
    division: 'geospatial',
    summary:
      'Organize authoritative location records into maintainable layers, schemas and data-quality rules.',
    need: 'Disconnected shapefiles and spreadsheets make it difficult to identify the current geometry, owner or condition of an asset.',
    capabilities: [
      'Layer inventories and spatial data models',
      'Coordinate system and topology checks',
      'Repeatable updates with metadata and ownership',
    ],
    approach: [
      'Inventory sources and agree authoritative fields',
      'Normalize geometry, identifiers and coordinate systems',
      'Publish validated layers with maintenance rules',
    ],
    tools: ['QGIS', 'PostGIS', 'GeoPackage'],
    technologySlugs: ['gis-geospatial', 'relational-databases'],
    faqs: [
      faq(
        'Must we replace our existing GIS?',
        'No. A proposed scope can improve data quality and stewardship in an existing GIS if its formats, access and update process support the intended workflow.',
      ),
    ],
  },
  {
    slug: 'remote-sensing',
    title: 'Remote sensing',
    division: 'geospatial',
    summary:
      'Use satellite, aerial or other remote observations to compare land and infrastructure conditions over time.',
    need: 'Field surveys alone may not cover a large area frequently enough to identify where a closer inspection would help.',
    capabilities: [
      'Imagery selection and preprocessing',
      'Land cover, vegetation and change indicators',
      'Validation and uncertainty reporting',
    ],
    approach: [
      'Choose a sensor, season and resolution for the question',
      'Correct and align observations and mask poor coverage',
      'Validate indicators against reference samples',
    ],
    tools: ['Multispectral imagery', 'Cloud-Optimized GeoTIFF', 'Raster processing'],
    technologySlugs: ['earth-observation', 'gis-geospatial', 'data-engineering'],
    faqs: [
      faq(
        'How small a feature can imagery identify?',
        'It depends on pixel size, image quality, contrast and the desired confidence. The data must be checked against the smallest feature relevant to the study.',
      ),
    ],
  },
  {
    slug: 'spatial-analysis',
    title: 'Spatial analysis',
    division: 'geospatial',
    summary:
      'Translate location constraints and relationships into reproducible screening, routing and service-area decisions.',
    need: 'The nearest point on a map is not necessarily the most accessible or suitable option once barriers and constraints count.',
    capabilities: [
      'Suitability screening and scenario comparison',
      'Network and accessibility analysis',
      'Exposure, proximity and overlay metrics',
    ],
    approach: [
      'Define criteria, thresholds and exclusions',
      'Run the spatial or network model',
      'Compare sensitivities and publish a decision record',
    ],
    tools: ['Spatial SQL', 'Network graphs', 'Overlay and raster operations'],
    technologySlugs: ['gis-geospatial', 'relational-databases', 'computational-design'],
    faqs: [
      faq(
        'Can teams see why one site ranks above another?',
        'The screening can expose criteria, weights and result layers so teams can trace rankings and test what happens when assumptions change.',
      ),
    ],
  },
  {
    slug: 'mapping',
    title: 'Cartography and mapping',
    division: 'geospatial',
    summary:
      'Make complex location information legible through maps that fit an audience, scale and decision.',
    need: 'A map can communicate the wrong story when visual hierarchy, scale or uncertainty is ignored.',
    capabilities: [
      'Thematic maps and print-ready map series',
      'Legend, annotation and symbology design',
      'Accessible palettes and map metadata',
    ],
    approach: [
      'Set audience, map extent and reading task',
      'Develop hierarchy, legend and labels at target scales',
      'Proof outputs with sources, date and limitations',
    ],
    tools: ['Vector and raster layers', 'Map layouts', 'Print and web exports'],
    technologySlugs: ['gis-geospatial', 'earth-observation', 'frontend'],
    faqs: [
      faq(
        'Can one map serve print and the web?',
        'The data and visual rules can be shared, but layout, labels and interaction should be tuned to the medium and expected reading scale.',
      ),
    ],
  },
  {
    slug: 'geospatial-applications',
    title: 'Geospatial applications',
    division: 'geospatial',
    summary:
      'Build workflows that let teams explore location records, capture field observations and make spatial decisions in context.',
    need: 'Static maps and emailed photos cannot reliably track who observed what, at which location, and whether it was reviewed.',
    capabilities: [
      'Interactive map viewers and dashboards',
      'Field capture and review workflows',
      'Tile, feature and spatial API integration',
    ],
    approach: [
      'Define map tasks, permissions and field conditions',
      'Connect layers to a tested capture or review flow',
      'Validate device usability and data synchronization',
    ],
    tools: ['MapLibre', 'Vector tiles', 'Spatial APIs'],
    technologySlugs: ['gis-geospatial', 'frontend', 'mobile-platforms', 'backend-apis'],
    faqs: [
      faq(
        'Can field data be collected without connectivity?',
        'Offline scope is possible where needed. It requires a plan for map packages, local storage, synchronization conflicts and device security.',
      ),
    ],
  },
  // Software
  {
    slug: 'web-development',
    title: 'Web application development',
    division: 'software',
    summary:
      'Build accessible, responsive web applications for public services, customer journeys and internal operations.',
    need: 'A web product needs to remain usable across devices, variable connection speeds and assistive technologies.',
    capabilities: [
      'Responsive public interfaces and portals',
      'Design-system implementation',
      'Accessibility and performance testing',
    ],
    approach: [
      'Identify key journeys and browser support',
      'Build semantic interfaces and data states',
      'Check keyboard, device and loading behavior',
    ],
    tools: ['Vue or React', 'TypeScript', 'Browser-based tests'],
    technologySlugs: ['frontend', 'quality-engineering', 'backend-apis'],
    faqs: [
      faq(
        'Can this work with an existing backend?',
        'Yes, if its contracts, authentication and performance fit the intended journeys. Discovery can identify gaps before implementation is scoped.',
      ),
    ],
  },
  {
    slug: 'mobile-development',
    title: 'Mobile application development',
    division: 'software',
    summary:
      'Design applications for phone and tablet workflows, including on-device capture and intermittent connectivity.',
    need: 'Mobile tasks take place in changing conditions. Screen size, permissions, battery and network availability affect what works in the field.',
    capabilities: [
      'Native or cross-platform application design',
      'Capture, permissions and offline behavior',
      'Device testing and release preparation',
    ],
    approach: [
      'Define supported devices and field constraints',
      'Prototype key tasks and local data handling',
      'Test on devices and plan release support',
    ],
    tools: ['Swift, Kotlin or Flutter', 'Device test matrices', 'Local data stores'],
    technologySlugs: ['mobile-platforms', 'backend-apis', 'quality-engineering'],
    faqs: [
      faq(
        'Do we need a native implementation?',
        'Not always. Platform APIs, accessibility, offline demands, team skills and the release process determine whether native or cross-platform development fits.',
      ),
    ],
  },
  {
    slug: 'backend-apis',
    title: 'Backend and API development',
    division: 'software',
    summary:
      'Design service interfaces and data workflows with explicit contracts, authorization boundaries and operational behavior.',
    need: 'Unclear interfaces cause client failures and difficult changes. A reliable backend makes expected inputs, errors and retries explicit.',
    capabilities: [
      'API contracts, versioning and validation',
      'Business logic, integrations and background work',
      'Authorization and observability design',
    ],
    approach: [
      'Map clients, data owners and boundaries',
      'Implement a contract with failure and retry cases',
      'Verify integration and operational signals',
    ],
    tools: ['OpenAPI', 'Python or Node.js', 'Queues and tracing'],
    technologySlugs: ['backend-apis', 'relational-databases', 'security-controls'],
    faqs: [
      faq(
        'What belongs in an API handoff?',
        'The contract, authentication requirements, error behavior, examples, compatibility policy and agreed operational ownership.',
      ),
    ],
  },
  {
    slug: 'full-stack-development',
    title: 'Full-stack delivery',
    division: 'software',
    summary:
      'Take a complete user workflow from interface through business rules, persistence, release and support.',
    need: 'When no one owns the seams between frontend, services and data, issues often surface only at release.',
    capabilities: [
      'End-to-end feature architecture',
      'Coordinated interface, service and data delivery',
      'Release checks and handoff documentation',
    ],
    approach: [
      'Choose a representative user workflow',
      'Deliver it across UI, API and storage',
      'Extend in slices with regression and release checks',
    ],
    tools: ['TypeScript and SQL', 'API contracts', 'End-to-end test suites'],
    technologySlugs: ['frontend', 'backend-apis', 'relational-databases', 'delivery-pipelines'],
    faqs: [
      faq(
        'Can a full-stack engagement start small?',
        'Yes. One representative workflow can test integration and delivery assumptions before the rest of the product is estimated.',
      ),
    ],
  },
  {
    slug: 'cloud-computing',
    title: 'Cloud architecture',
    division: 'software',
    summary:
      'Plan workload placement, availability, access and cost before committing to a hosting architecture.',
    need: 'A hosting choice should follow requirements for recovery, data residency and operating capacity, not a list of popular services.',
    capabilities: [
      'Workload and dependency assessment',
      'Identity, networking and recovery architecture',
      'Cost and operational trade-off analysis',
    ],
    approach: [
      'Inventory workloads and recovery objectives',
      'Compare placement and resiliency options',
      'Define migration and operational validation gates',
    ],
    tools: ['Architecture decision records', 'Cost models', 'Recovery objectives'],
    technologySlugs: ['cloud', 'security-controls', 'delivery-pipelines'],
    faqs: [
      faq(
        'Is a cloud migration always recommended?',
        'No. Local, hosted or hybrid options can be compared on security, reliability, cost and team capacity.',
      ),
    ],
  },
  {
    slug: 'devops',
    title: 'DevOps and release engineering',
    division: 'software',
    summary:
      'Make builds, releases and operational changes repeatable, observable and recoverable.',
    need: 'Manual releases and unclear ownership make routine changes slow and outages harder to diagnose.',
    capabilities: [
      'Build, test and release pipeline design',
      'Environment and change controls',
      'Monitoring, rollback and incident runbooks',
    ],
    approach: [
      'Trace the current path from code to release',
      'Automate repeatable checks and artifact promotion',
      'Exercise rollback and confirm operational ownership',
    ],
    tools: ['CI runners', 'Artifact registries', 'Logs and service-level indicators'],
    technologySlugs: ['delivery-pipelines', 'cloud', 'quality-engineering'],
    faqs: [
      faq(
        'Can releases still require human approval?',
        'Yes. Automation can prepare evidence and artifacts while approval remains an explicit step where governance or risk warrants it.',
      ),
    ],
  },
  {
    slug: 'cybersecurity',
    title: 'Cybersecurity engineering',
    division: 'software',
    summary:
      'Define and improve defensive controls around application architecture, identity, data and operations.',
    need: 'Teams need to know which assets matter, who can reach them and which controls can be checked over time.',
    capabilities: [
      'Defensive threat modeling and configuration review',
      'Identity, least-privilege and logging design',
      'Remediation tracking and control verification',
    ],
    approach: [
      'Agree written authorization, assets and boundaries',
      'Review design and defensive control evidence',
      'Prioritize fixes and confirm agreed control behavior',
    ],
    tools: ['Data-flow diagrams', 'Access matrices', 'Configuration baselines'],
    technologySlugs: ['security-controls', 'cloud', 'quality-engineering'],
    faqs: [
      faq(
        'What authorization is needed?',
        'Work is limited to agreed defensive activities on in-scope systems with prior written authorization from the responsible owner.',
      ),
    ],
  },
  {
    slug: 'sap-and-erp',
    title: 'SAP and ERP integration',
    division: 'software',
    summary:
      'Plan process, master data and interface changes around the ERP boundaries a business relies on.',
    need: 'An ERP interface has to preserve process ownership, financial reconciliation and the meaning of shared master data.',
    capabilities: [
      'Process and master-data mapping',
      'Interface contract and reconciliation design',
      'Migration rehearsal and cutover planning',
    ],
    approach: [
      'Trace transactions and ownership across systems',
      'Map fields, validation and reconciliation rules',
      'Rehearse loads and review exception handling',
    ],
    tools: ['SAP OData or IDoc where applicable', 'Mapping workbooks', 'Reconciliation reports'],
    technologySlugs: ['sap-erp-platforms', 'enterprise-integration', 'data-engineering'],
    faqs: [
      faq(
        'Does this imply SAP certification or partnership?',
        'No. SAP is referenced as a platform context. Product versions, licensing, access and required qualifications must be confirmed for a specific scope.',
      ),
    ],
  },
  {
    slug: 'enterprise-software',
    title: 'Enterprise software and integration',
    division: 'software',
    summary:
      'Connect business applications with accountable workflows, reliable integrations and auditable handoffs.',
    need: 'Systems often agree on a business outcome but disagree on identifiers, timing and who owns exceptions.',
    capabilities: [
      'Workflow and approval applications',
      'System-to-system and event-driven integration',
      'Operational reconciliation and exception queues',
    ],
    approach: [
      'Map business events and systems of record',
      'Define ownership, error handling and reconciliation',
      'Pilot integration with representative transactions',
    ],
    tools: ['Message queues', 'Identity federation', 'Interface and event contracts'],
    technologySlugs: ['enterprise-integration', 'backend-apis', 'security-controls'],
    faqs: [
      faq(
        'Can legacy and new systems coexist?',
        'Often. A coexistence plan must define which system owns each record and how updates, errors and reconciliation work during the transition.',
      ),
    ],
  },
  {
    slug: 'databases',
    title: 'Database engineering',
    division: 'software',
    summary:
      'Design and evolve operational data stores for integrity, predictable queries and recoverable change.',
    need: 'A data store needs constraints and recovery practices that hold up as volume, query patterns and application versions change.',
    capabilities: [
      'Schema design, indexing and query review',
      'Versioned migrations and integrity checks',
      'Backup, restore and recovery planning',
    ],
    approach: [
      'Measure representative data access and constraints',
      'Test schema changes and query behavior',
      'Rehearse migration and restore on suitable copies',
    ],
    tools: ['PostgreSQL or SQLite', 'Execution plans', 'Migration and restore tests'],
    technologySlugs: ['relational-databases', 'data-engineering', 'backend-apis'],
    faqs: [
      faq(
        'Can the current database be improved without replacing it?',
        'Frequently. Workload measurements and operational requirements help distinguish indexing or schema work from a justified platform change.',
      ),
    ],
  },
  {
    slug: 'data-engineering',
    title: 'Data engineering and analytics',
    division: 'software',
    summary:
      'Move data from operational sources to trustworthy analytical models with traceable definitions and freshness.',
    need: 'Teams cannot compare metrics reliably when pipelines silently drop records or encode different business definitions.',
    capabilities: [
      'Batch or streaming ingestion and transformation',
      'Data quality, lineage and freshness checks',
      'Analytical models and metric definitions',
    ],
    approach: [
      'Agree source contracts and metric ownership',
      'Build transformations with failure and replay paths',
      'Verify freshness, lineage and result reconciliation',
    ],
    tools: ['SQL and Python', 'Columnar formats', 'Data quality tests'],
    technologySlugs: ['data-engineering', 'relational-databases', 'enterprise-integration'],
    faqs: [
      faq(
        'When is streaming worth the complexity?',
        'When the decision truly depends on short delays and the sources, recovery needs and operating team can support that latency target.',
      ),
    ],
  },
  {
    slug: 'applied-ai',
    title: 'Applied AI',
    division: 'software',
    summary:
      'Evaluate and integrate model-assisted workflows with realistic benchmarks, human review and a fallback.',
    need: 'A convincing demo does not establish accuracy on real cases or define what should happen when a model is uncertain.',
    capabilities: [
      'Use-case screening and baseline evaluation',
      'Retrieval, classification or assisted review prototypes',
      'Human oversight, privacy and output monitoring',
    ],
    approach: [
      'Define acceptable errors and a baseline',
      'Evaluate on representative approved examples',
      'Set review, escalation and non-AI fallback behavior',
    ],
    tools: ['Evaluation sets', 'Retrieval pipelines', 'Reviewer feedback logs'],
    technologySlugs: ['applied-ai-models', 'data-engineering', 'quality-engineering'],
    faqs: [
      faq(
        'What if the model fails the benchmark?',
        'Keep the fallback, narrow the task or stop the experiment. A model does not move into a delivery plan simply because a prototype exists.',
      ),
    ],
  },
  {
    slug: 'software-qa',
    title: 'Software quality assurance (QA)',
    division: 'software',
    summary:
      'Turn product risk into testable acceptance criteria and an evidence-based release recommendation.',
    need: 'A large test suite can miss the failure that matters if it is detached from user journeys, contract changes and recovery scenarios.',
    capabilities: [
      'Risk-based test plans and acceptance criteria',
      'Integration, regression and exploratory testing',
      'Accessibility, performance and release evidence',
    ],
    approach: [
      'Rank user journeys and high-impact failure modes',
      'Choose the appropriate test layer for each risk',
      'Summarize failures, coverage and unresolved risk',
    ],
    tools: ['Playwright', 'Contract fixtures', 'Accessibility and performance checks'],
    technologySlugs: ['quality-engineering', 'frontend', 'delivery-pipelines'],
    faqs: [
      faq(
        'Does QA guarantee a defect-free release?',
        'No. It improves visibility into known risks, tested scenarios and gaps so the release owner can make an informed decision.',
      ),
    ],
  },
  {
    slug: 'products-saas',
    title: 'Product and SaaS development',
    division: 'software',
    summary:
      'Shape and build software products around a defined user problem, including the operational model for a subscription service.',
    need: 'New products need early evidence about adoption as well as a delivery design for accounts, support and ongoing changes.',
    capabilities: [
      'Product discovery and scope prioritization',
      'Account and tenant model design',
      'Onboarding, support and lifecycle workflows',
    ],
    approach: [
      'Identify the first customer job and adoption signal',
      'Pilot a minimal workflow with explicit account boundaries',
      'Refine activation, operations and rollout milestones',
    ],
    tools: ['Product hypotheses', 'Tenant boundaries', 'Onboarding and usage events'],
    technologySlugs: ['frontend', 'backend-apis', 'cloud', 'security-controls'],
    faqs: [
      faq(
        'Is this a CIVYAN subscription product?',
        'No. This is a proposed capability to scope or build a product for an engagement, not a catalogue of available CIVYAN subscriptions.',
      ),
    ],
  },
  {
    slug: 'ux-design',
    title: 'User experience (UX) and interface design',
    division: 'software',
    summary:
      'Translate user needs into usable information structures, interaction patterns and accessible prototypes.',
    need: 'An interface can be visually polished and still fail when labels, task order, error recovery or accessibility do not match user needs.',
    capabilities: [
      'Journey mapping and task research',
      'Prototyping and usability evaluation',
      'Interaction patterns and accessibility specifications',
    ],
    approach: [
      'Observe key tasks and identify friction',
      'Prototype the most consequential interactions',
      'Test comprehension and hand off behavior and states',
    ],
    tools: ['Task scripts', 'Clickable prototypes', 'Component state specifications'],
    technologySlugs: ['frontend', 'mobile-platforms', 'quality-engineering'],
    faqs: [
      faq(
        'Can UX work start without development?',
        'Yes. A focused discovery or usability study can produce design priorities and acceptance criteria before implementation is selected.',
      ),
    ],
  },
  {
    slug: 'it-consulting',
    title: 'IT advisory and consulting',
    division: 'software',
    summary:
      'Make technology decisions with a clear view of current systems, business constraints, costs and delivery risk.',
    need: 'Stakeholders need a decision they can explain before committing budget to a platform, vendor or migration.',
    capabilities: [
      'Current-state assessments and option appraisal',
      'Architecture and procurement requirements',
      'Dependency, cost and delivery-risk analysis',
    ],
    approach: [
      'Review the estate and interview process owners',
      'Compare options against weighted decision criteria',
      'Present a recommendation with assumptions and next steps',
    ],
    tools: ['System inventories', 'Decision matrices', 'Cost and risk registers'],
    technologySlugs: ['cloud', 'enterprise-integration', 'security-controls'],
    faqs: [
      faq(
        'Can advisory work be scoped independently?',
        'Yes. An assessment can deliver options, decision criteria and a roadmap without requiring a follow-on implementation engagement.',
      ),
    ],
  },
  {
    slug: 'digital-transformation',
    title: 'Digital transformation',
    division: 'software',
    summary:
      'Modernize a service or operating process in stages, with changes to ownership, data and adoption planned alongside technology.',
    need: 'Replacing software alone does not remove a bottleneck when approvals, responsibilities and handoffs stay the same.',
    capabilities: [
      'Process and operating-model redesign',
      'Phased modernization and adoption planning',
      'Outcome tracking and transition support',
    ],
    approach: [
      'Measure where handoffs and delays occur today',
      'Pilot a redesigned process with a named owner',
      'Expand against adoption and service outcomes',
    ],
    tools: ['Process maps', 'Migration waves', 'Adoption and service metrics'],
    technologySlugs: ['enterprise-integration', 'data-engineering', 'workflow-automation'],
    faqs: [
      faq(
        'How can progress be measured?',
        'Agree a baseline and track outcomes such as time to complete a task, rework, adoption or service reliability rather than counting systems replaced.',
      ),
    ],
  },
  {
    slug: 'emerging-technology-automation',
    title: 'Emerging technology and automation',
    division: 'software',
    summary:
      'Evaluate automation opportunities against stable rules, integration constraints and the cost of exceptions.',
    need: 'Automating a poorly understood process can make errors faster and harder to unwind.',
    capabilities: [
      'Workflow automation opportunity assessment',
      'Bounded prototypes and exception handling',
      'Monitoring and stop criteria for scaled use',
    ],
    approach: [
      'Separate stable rules from judgment calls',
      'Prototype the narrowest reversible workflow',
      'Measure exception rates and review ownership before scaling',
    ],
    tools: ['Workflow engines', 'Event triggers', 'Approval queues and audit records'],
    technologySlugs: ['workflow-automation', 'enterprise-integration', 'applied-ai-models'],
    faqs: [
      faq(
        'How does this differ from Labs?',
        'This proposed service scopes a practical automation need with an owner and acceptance criteria. Labs explores research questions without promising a delivery outcome.',
      ),
    ],
  },
]

export const technologies: readonly Technology[] = [
  {
    slug: 'engineering-cad',
    title: 'Civil CAD and model exchange',
    division: 'engineering',
    summary:
      'Link surfaces, alignments and drawings through model and file conventions that preserve design intent across review.',
    need: 'Drawing exchanges can silently lose units, external references or vertical datum information.',
    capabilities: ['Terrain and alignment modeling', 'Sheet production and exchange checks'],
    approach: [
      'Set units, datum and reference conventions',
      'Generate related model views and sheets',
      'Open exported files and verify control points',
    ],
    tools: ['DWG', 'DXF', 'LandXML'],
    faqs: [
      faq(
        'Which format should reviewers receive?',
        'Agree deliverables with reviewers first. A drawing, a structured model and a fixed PDF serve different review and handoff needs.',
      ),
    ],
  },
  {
    slug: 'hydrologic-modeling',
    title: 'Hydrologic and hydraulic modeling',
    division: 'engineering',
    summary:
      'Test how runoff forms and moves through terrain, channels and drainage networks under stated conditions.',
    need: 'A modeled water level is useful only if reviewers can inspect the loads, boundaries and assumptions behind it.',
    capabilities: ['Rainfall–runoff estimation', 'Water-level and network scenario comparison'],
    approach: [
      'Assemble terrain, rainfall and boundary data',
      'Run a baseline and sensitivity scenarios',
      'Compare outputs to observations where available',
    ],
    tools: ['HEC-HMS', 'HEC-RAS', 'EPA SWMM'],
    faqs: [
      faq(
        'Can one model answer every water question?',
        'No. Scale, available inputs and the physics needed for the decision determine the model type and level of detail.',
      ),
    ],
  },
  {
    slug: 'computational-design',
    title: 'Computational design',
    division: 'engineering',
    summary:
      'Encode design constraints so multiple geometry and grading options can be compared on the same basis.',
    need: 'Manual option studies become hard to repeat as geometry, constraints and evaluation criteria change.',
    capabilities: [
      'Parametric geometry and design rules',
      'Option screening and sensitivity comparison',
    ],
    approach: [
      'Encode constraints and decision variables',
      'Generate and score feasible alternatives',
      'Review the trade-offs before design adoption',
    ],
    tools: ['Parametric models', 'Python', 'Geometry checks'],
    faqs: [
      faq(
        'Does optimization replace engineering judgment?',
        'No. It compares alternatives against the rules supplied; a reviewer still checks whether those rules and outputs fit the design context.',
      ),
    ],
  },
  {
    slug: 'digital-twins',
    title: 'Digital twins and asset models',
    division: 'engineering',
    summary:
      'Connect an asset representation to observations, with explicit update rules and a clear operational purpose.',
    need: 'A static model and a live dashboard do not convey the same evidence. Asset identity and update quality determine what can be inferred.',
    capabilities: [
      'Asset identifiers and model-to-record linkage',
      'Observation mapping and freshness checks',
    ],
    approach: [
      'Select an asset decision and required observations',
      'Link model objects to known asset identifiers',
      'Validate freshness and flag missing or stale data',
    ],
    tools: ['Asset registers', 'IFC exchange', 'Time-series data'],
    faqs: [
      faq(
        'Does a digital asset model require live sensors?',
        'No. Inspection records can support a useful model. Any claim of live behavior depends on a verified feed and update process.',
      ),
    ],
  },
  {
    slug: 'gis-geospatial',
    title: 'GIS and spatial platforms',
    division: 'geospatial',
    summary:
      'Manage vector and raster layers with clear coordinate references, spatial indexing and exchange formats.',
    need: 'Layers that appear aligned visually may still differ in their coordinate reference, precision or source date.',
    capabilities: ['Spatial ETL and topology validation', 'Spatial querying and layer publishing'],
    approach: [
      'Check source references and geometry validity',
      'Normalize and index the working dataset',
      'Publish layers with accuracy and provenance notes',
    ],
    tools: ['QGIS', 'PostGIS', 'GDAL'],
    faqs: [
      faq(
        'Is one coordinate system appropriate everywhere?',
        'No. Pick a coordinate system based on extent, units and the measurements required; use transformations explicitly when combining sources.',
      ),
    ],
  },
  {
    slug: 'earth-observation',
    title: 'Earth observation and raster processing',
    division: 'geospatial',
    summary:
      'Prepare and interpret repeat observations for comparable land, vegetation and surface indicators.',
    need: 'Apparent change can come from clouds, season, resolution or acquisition differences instead of changes on the ground.',
    capabilities: ['Imagery cataloging and preprocessing', 'Index generation and change detection'],
    approach: [
      'Select comparable observations and coverages',
      'Apply masks and align pixel grids',
      'Check change signals against reference samples',
    ],
    tools: ['Sentinel and Landsat imagery', 'STAC', 'Cloud-Optimized GeoTIFF'],
    faqs: [
      faq(
        'Can imagery replace a site inspection?',
        'Not by default. It can screen an area or guide verification; suitability depends on resolution and the decision’s required confidence.',
      ),
    ],
  },
  {
    slug: 'frontend',
    title: 'Frontend and web standards',
    division: 'software',
    summary:
      'Build consistent browser interfaces on semantic HTML, reusable components and explicit data states.',
    need: 'A component system should support keyboard use and resilient loading, empty and error states as well as a visual design.',
    capabilities: [
      'Typed component and state models',
      'Responsive and accessible interaction patterns',
    ],
    approach: [
      'Define tasks, semantics and states',
      'Implement a representative component and workflow',
      'Check keyboard, contrast and loading behavior',
    ],
    tools: ['Vue', 'React', 'TypeScript', 'HTML and CSS'],
    faqs: [
      faq(
        'Is one frontend framework required?',
        'No. Existing ecosystem, team skills, accessibility needs and maintenance constraints inform the choice.',
      ),
    ],
  },
  {
    slug: 'backend-apis',
    title: 'Backend runtimes and API contracts',
    division: 'software',
    summary:
      'Expose reliable data and actions through typed interfaces, predictable errors and explicit access boundaries.',
    need: 'Clients need durable contracts even when implementation, storage or runtime details evolve.',
    capabilities: ['Schema-first API interfaces', 'Background processing and contract validation'],
    approach: [
      'Specify input, output and authorization rules',
      'Implement a consumer-facing contract test',
      'Verify compatibility, retries and failure responses',
    ],
    tools: ['OpenAPI', 'FastAPI', 'Node.js'],
    faqs: [
      faq(
        'Are background jobs always necessary?',
        'No. They suit work that cannot reliably finish during a request or must be queued and retried with a traceable outcome.',
      ),
    ],
  },
  {
    slug: 'mobile-platforms',
    title: 'Native and cross-platform mobile',
    division: 'software',
    summary:
      'Choose mobile runtimes and device interfaces around platform access, offline needs and test effort.',
    need: 'A shared codebase does not remove platform differences in permissions, device lifecycle and accessibility.',
    capabilities: ['Native device and sensor integrations', 'Offline storage and synchronization'],
    approach: [
      'List required hardware and platform behavior',
      'Validate a device-dependent vertical slice',
      'Test permission, update and offline scenarios',
    ],
    tools: ['Swift', 'Kotlin', 'Flutter'],
    faqs: [
      faq(
        'Is emulator testing enough?',
        'No. It supports fast iteration, but physical devices are important for input, performance, sensors and real network transitions.',
      ),
    ],
  },
  {
    slug: 'cloud',
    title: 'Cloud platforms and infrastructure patterns',
    division: 'software',
    summary:
      'Evaluate managed and self-managed services against recovery, isolation, performance and cost requirements.',
    need: 'A service being managed does not remove the need to verify access, backups, telemetry and responsibility boundaries.',
    capabilities: ['Workload isolation and identity design', 'Reliability and cost comparison'],
    approach: [
      'Specify locality, recovery and access requirements',
      'Compare placement and service responsibility',
      'Validate restore and operational ownership assumptions',
    ],
    tools: ['Identity and access management', 'Managed compute and storage', 'Cost estimators'],
    faqs: [
      faq(
        'Does listing cloud patterns indicate a vendor affiliation?',
        'No. Platforms and patterns are evaluated against the scope; their mention is not a partnership or certification claim.',
      ),
    ],
  },
  {
    slug: 'delivery-pipelines',
    title: 'DevOps and delivery pipelines',
    division: 'software',
    summary:
      'Promote tested, identifiable artifacts through environments with a repeatable release and recovery path.',
    need: 'Rebuilding independently for each environment makes it harder to know whether production runs what was reviewed.',
    capabilities: [
      'Build provenance and artifact promotion',
      'Release checks and rollback verification',
    ],
    approach: [
      'Create a traceable artifact from source',
      'Promote it through proportionate verification gates',
      'Confirm deployment and rehearse rollback',
    ],
    tools: ['CI runners', 'Artifact registries', 'Telemetry and runbooks'],
    faqs: [
      faq(
        'What belongs in a rollback rehearsal?',
        'Check the previous artifact, data compatibility, recovery sequence, ownership and the signals that show the service is working again.',
      ),
    ],
  },
  {
    slug: 'security-controls',
    title: 'Identity and defensive security controls',
    division: 'software',
    summary:
      'Translate defensive security requirements into design controls, evidence and ongoing ownership.',
    need: 'Access and protection boundaries should be reviewable rather than embedded in undocumented assumptions.',
    capabilities: [
      'Least-privilege and authentication design',
      'Logging, audit and configuration checks',
    ],
    approach: [
      'Confirm written authorization and control scope',
      'Map roles, assets and key defensive events',
      'Verify expected behavior from agreed evidence',
    ],
    tools: ['OIDC', 'Role-based access control', 'Audit policies'],
    faqs: [
      faq(
        'Does this brief authorize a security assessment?',
        'No. Defensive cybersecurity work requires explicit written authorization and a separately agreed scope.',
      ),
    ],
  },
  {
    slug: 'sap-erp-platforms',
    title: 'SAP and ERP interface patterns',
    division: 'software',
    summary:
      'Integrate transactions and master data through version-appropriate ERP interfaces with reconciliation.',
    need: 'A message that was received is not proof that its business transaction posted correctly.',
    capabilities: [
      'ERP interface mapping and contract checks',
      'Transaction reconciliation and cutover controls',
    ],
    approach: [
      'Confirm the ERP version and supported interface',
      'Map keys, values and valid posting states',
      'Reconcile results and rehearse recovery from errors',
    ],
    tools: ['SAP OData', 'IDoc', 'Reconciliation reports'],
    faqs: [
      faq(
        'Which interface is preferred?',
        'Choose from the interfaces supported for the product version, business process, integration requirements and licensing in scope.',
      ),
    ],
  },
  {
    slug: 'enterprise-integration',
    title: 'Enterprise integration',
    division: 'software',
    summary:
      'Coordinate systems through clear process events, stable identifiers and defined delivery semantics.',
    need: 'A failed or repeated message must not silently duplicate a business action or hide an incomplete workflow.',
    capabilities: [
      'Synchronous and event-driven interfaces',
      'Idempotency, retries and exception handling',
    ],
    approach: [
      'Assign ownership and identifiers to business events',
      'Define delivery, duplicate and failure behavior',
      'Exercise reconciliation and replay with test data',
    ],
    tools: ['Message brokers', 'Webhooks', 'Schema registries'],
    faqs: [
      faq(
        'When is a synchronous integration useful?',
        'Use it when the caller needs an immediate result and both systems can tolerate the resulting runtime dependency.',
      ),
    ],
  },
  {
    slug: 'relational-databases',
    title: 'Databases and transactional storage',
    division: 'software',
    summary: 'Use transactions, constraints and measured indexing to protect operational records.',
    need: 'Application validation alone cannot reliably prevent inconsistent state when requests or background tasks overlap.',
    capabilities: [
      'Relational constraints and transactional writes',
      'Query profiling, migration and restore',
    ],
    approach: [
      'Write integrity rules against representative records',
      'Measure queries and validate safe schema changes',
      'Prove restore and check record consistency',
    ],
    tools: ['PostgreSQL', 'SQLite', 'SQL execution plans'],
    faqs: [
      faq(
        'When is SQLite a good fit?',
        'It can suit a single-host workload when write concurrency, availability and recovery requirements fit its operating model.',
      ),
    ],
  },
  {
    slug: 'data-engineering',
    title: 'Data pipelines and analytical models',
    division: 'software',
    summary:
      'Build analytical datasets with reproducible transformations, data contracts and source lineage.',
    need: 'Stale or incomplete data can look valid unless quality and freshness are measured explicitly.',
    capabilities: [
      'Batch transformations and replayable ingestion',
      'Analytics schemas, lineage and freshness tests',
    ],
    approach: [
      'Declare schema, ownership and freshness targets',
      'Transform with checks for missing or duplicate records',
      'Publish results with reconciliation and lineage',
    ],
    tools: ['SQL', 'Python', 'Parquet'],
    faqs: [
      faq(
        'Do we need a dedicated warehouse?',
        'That depends on workload size, concurrency, refresh timing and isolation from operational systems. Start from the analytical need.',
      ),
    ],
  },
  {
    slug: 'applied-ai-models',
    title: 'AI models and evaluation',
    division: 'software',
    summary:
      'Measure where model-assisted decisions help and where uncertainty requires a human or deterministic fallback.',
    need: 'Aggregate accuracy can mask errors in the highest-impact cases or under conditions not represented in training data.',
    capabilities: [
      'Representative evaluation and error analysis',
      'Retrieval, classification and assisted review patterns',
    ],
    approach: [
      'Set a baseline and define critical error categories',
      'Evaluate on approved representative cases',
      'Document limits and route uncertain outputs for review',
    ],
    tools: ['Evaluation datasets', 'Embedding and retrieval indexes', 'Human review queues'],
    faqs: [
      faq(
        'How should sensitive data be treated in evaluation?',
        'Use only approved datasets and environments with agreed access and retention rules. Use synthetic or redacted records when these are sufficient.',
      ),
    ],
  },
  {
    slug: 'quality-engineering',
    title: 'Testing and quality engineering',
    division: 'software',
    summary: 'Choose test layers that reveal failures at a useful point in the delivery process.',
    need: 'An end-to-end failure shows a broken journey but may not identify whether the fault is in the UI, contract or data.',
    capabilities: [
      'Unit, integration, contract and journey testing',
      'Automated checks supported by manual evaluation',
    ],
    approach: [
      'Map each risk to the layer that can reveal it',
      'Build repeatable fixtures and focused checks',
      'Review coverage and investigate unstable results',
    ],
    tools: ['Playwright', 'Unit and contract test frameworks', 'Accessibility testing tools'],
    faqs: [
      faq(
        'Do accessibility scanners replace manual testing?',
        'No. They flag some issues, but keyboard paths, focus, reading order and interaction still need deliberate review.',
      ),
    ],
  },
  {
    slug: 'workflow-automation',
    title: 'Emerging automation and orchestration',
    division: 'software',
    summary:
      'Coordinate bounded repeatable tasks with clear triggers, exceptions and human approval points.',
    need: 'Automation without visibility or a stop path can spread errors across connected systems.',
    capabilities: ['Event-driven task coordination', 'Human review, tracing and exception queues'],
    approach: [
      'Scope a stable trigger and reversible action',
      'Route exceptions and track operational outcomes',
      'Review evidence before adding wider permissions or scope',
    ],
    tools: ['Workflow engines', 'Event queues', 'Approval and audit interfaces'],
    faqs: [
      faq(
        'Is every manual handoff an automation candidate?',
        'No. Rare, judgment-heavy or poorly governed steps may benefit more from clearer ownership and process design.',
      ),
    ],
  },
]
