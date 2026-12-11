import type { PortfolioData } from '../types/portfolio';

/**
 * Single source of truth for Oussama Ben Allal's portfolio & CV (oussportfol.cv).
 * Every statement is strictly grounded in verified academic and personal facts;
 * unconfirmed or pending items are explicitly marked rather than fabricated.
 */
export const portfolioData: PortfolioData = {
  identity: {
    fullName: 'Oussama Ben Allal',
    displayName: 'Oussama',
    initials: 'OBA',
    domain: 'oussportfol.cv',
    location: {
      city: 'Médéa',
      country: 'Algeria',
      timezone: 'Africa/Algiers',
      cityPendingConfirmation: false,
    },
    positioningLine:
      'Exploring the intersection of AI, Cybersecurity & Autonomous Systems.',
    bioFormal:
      'Third-year Computer Science undergraduate (Licence) at the University of Médéa (Sept 2024 – Expected May 2027). Building solid foundations in C, C++, C#, Python, algorithms, computer architecture, computer networking (18/20), and operating systems while actively exploring artificial intelligence, cybersecurity, and autonomous systems. Proficient in English (IELTS Academic 7.0), native Arabic, and French (B2/B1).',
    bioCasual:
      'I’m Oussama, a 3rd-year Computer Science undergraduate at the University of Médéa. I care about understanding how systems actually work under the hood—from processes, concurrency, and networks up toward AI, cybersecurity, and autonomous systems. This site is both my interactive workbench and my clean, honest CV.',
    focusAreas: [
      {
        id: 'ai',
        code: '01 · AI',
        title: 'Artificial Intelligence',
        summary:
          'Developing practical intuition for machine learning and intelligent systems—grounded in mathematical logic, numerical methods, algorithms, and hands-on introductory study.',
        connections: [
          'Numerical Methods',
          'Graph Theory',
          'ThirdUni AI Programme',
          'Computer Vision (Exploring)',
        ],
      },
      {
        id: 'cybersecurity',
        code: '02 · SEC',
        title: 'Cybersecurity',
        summary:
          'Approaching security from first principles: understanding how networks, protocols, memory, and operating systems behave before reasoning about how they fail or get defended.',
        connections: [
          'Computer Networking (18/20)',
          'Operating Systems',
          'Mathematical Logic',
          'Entropy & Cipher Fundamentals',
        ],
      },
      {
        id: 'autonomous',
        code: '03 · AUTO',
        title: 'Autonomous Systems',
        summary:
          'Long-term technical direction bridging perception, path planning, and real-time systems—shaped around a future final-year project (PFE) concept for natural-language guided drone flight.',
        connections: [
          'C / C++ Foundations',
          'Systems & Concurrency',
          'Computer Architecture',
          'Autonomous Drone Pilot (PFE Concept)',
        ],
      },
    ],
    contact: {
      email: 'oussamabenallal33@gmail.com',
      githubUsername: 'Ouss-exe',
      githubUrl: 'https://github.com/Ouss-exe',
      linkedinUrl: 'https://www.linkedin.com/in/oussama-ben-allal-711b9a3aa/',
    },
  },

  documents: {
    cvPdfPath: '/Oussama-Ben-Allal-CV.pdf',
    cvPdfFilename: 'Oussama-Ben-Allal-CV.pdf',
    lastUpdated: 'Dec 2026',
  },

  education: {
    degree: 'Licence in Computer Science',
    degreeEquivalency:
      "Algerian LMD System · 3-year Bachelor's equivalent (180 ECTS-comparable structure)",
    institution: 'University of Médéa',
    location: 'Médéa, Algeria',
    startDate: 'Sept 2024',
    expectedGraduation: 'Expected May 2027',
    currentYear: '3rd Year',
    gpa: null,
    highlights: [
      {
        label: 'Computer Networking',
        value: '18 / 20',
        note: 'Verified academic coursework result',
      },
      {
        label: 'Current Stage',
        value: '3rd Year',
        note: 'Licence in Computer Science · Sept 2024 – Expected May 2027',
      },
    ],
    coursework: [
      {
        name: 'Algorithms & Data Structures',
        status: 'completed',
        group: 'software',
      },
      {
        name: 'Object-Oriented Programming (C++)',
        status: 'completed',
        group: 'software',
      },
      {
        name: 'Computer Architecture',
        status: 'completed',
        group: 'systems',
      },
      {
        name: 'Computer Networking',
        status: 'completed',
        group: 'systems',
      },
      {
        name: 'Numerical Methods',
        status: 'completed',
        group: 'theory',
      },
      {
        name: 'Graph Theory',
        status: 'completed',
        group: 'theory',
      },
      {
        name: 'Mathematical Logic',
        status: 'completed',
        group: 'theory',
      },
      {
        name: 'Information Systems',
        status: 'completed',
        group: 'software',
      },
      {
        name: 'Operating Systems',
        status: 'in-progress',
        group: 'systems',
      },
      {
        name: 'Human-Machine Interaction',
        status: 'in-progress',
        group: 'software',
      },
      {
        name: 'Web Application Development',
        status: 'in-progress',
        group: 'software',
      },
      {
        name: 'Database Systems',
        status: 'in-progress',
        group: 'software',
      },
    ],
  },

  skills: {
    groups: [
      {
        id: 'programming-cs',
        title: 'Programming & Computer Science',
        kind: 'foundation',
        subtitle: 'Core languages and algorithmic structures from university coursework',
        items: [
          {
            name: 'C',
            detail: 'Systems-oriented programming, memory fundamentals, and OS coursework',
          },
          {
            name: 'C++',
            detail: 'Object-oriented programming coursework and data-structure implementations',
          },
          {
            name: 'C#',
            detail: 'Academic coursework exposure alongside C and C++',
          },
          {
            name: 'Python',
            detail:
              'PySide6 desktop UI, pytest automated testing, and pure-Python stdlib systems/AI implementation (osconcurrency), alongside coursework including a lexical analyzer',
          },
          {
            name: 'Data Structures & Algorithms',
            detail: 'Linked lists, stacks, queues, deques, graphs, and BFS/DFS traversals',
          },
        ],
      },
      {
        id: 'systems-networking',
        title: 'Computer Systems & Networking',
        kind: 'foundation',
        subtitle: 'Low-level execution, process behavior, and network fundamentals',
        items: [
          {
            name: 'Operating Systems Fundamentals',
            detail: 'Processes, fork() concepts, and execution models (3rd-year coursework)',
          },
          {
            name: 'Computer Architecture',
            detail: 'Hardware organization, instruction execution, and memory fundamentals',
          },
          {
            name: 'Computer Networking',
            detail: 'Core networking concepts and protocols (18/20 coursework grade)',
          },
          {
            name: 'Synchronization & Concurrency',
            detail:
              'Counting semaphores, mutex ownership, circular ring buffers, deadlock detection, and Python threading verification (osconcurrency)',
          },
        ],
      },
      {
        id: 'math-theory',
        title: 'Mathematical & Theoretical Foundations',
        kind: 'foundation',
        subtitle: 'Formal tools supporting algorithmic and systems reasoning',
        items: [
          {
            name: 'Numerical Methods',
            detail: 'Computational approximation techniques and structured numerical problem solving',
          },
          {
            name: 'Graph Theory',
            detail: 'Formal graph modeling, connectivity, paths, and algorithmic graph traversal',
          },
          {
            name: 'Mathematical Logic',
            detail: 'Formal logical reasoning applied to computer science fundamentals',
          },
          {
            name: 'Algorithmic Reasoning',
            detail: 'Stepwise decomposition, correctness thinking, and complexity awareness',
          },
        ],
      },
      {
        id: 'exploring-developing',
        title: 'Currently Exploring & Developing',
        kind: 'exploring',
        subtitle: 'Active study directions — transparently distinguished from finished specialties',
        items: [
          {
            name: 'Artificial Intelligence',
            detail:
              'ThirdUni AI programme and pure-Python Multinomial Naive Bayes / Okapi BM25 intent assistant (osconcurrency)',
          },
          {
            name: 'Cybersecurity',
            detail: 'Studying security fundamentals grounded in networking and OS principles',
          },
          {
            name: 'Autonomous Systems',
            detail: 'Exploring perception, planning, and safety concepts toward a future PFE',
          },
          {
            name: 'Computer Vision',
            detail: 'Foundational exploration tied to autonomous guidance and target tracking',
          },
          {
            name: 'Systems & Concurrency',
            detail:
              'Deepening low-level systems fluency through OS II coursework and the osconcurrency Bounded-Buffer studio',
          },
        ],
      },
    ],
  },

  experience: [
    {
      id: 'thirduni-ai',
      role: 'AI Programme Participant',
      organization: 'ThirdUni',
      period: 'Sept 8, 2026 – Nov 8, 2026',
      type: 'Hands-On Programme (4 Weeks)',
      statusNote: 'Selected among 400 participants from over 28,000 applicants worldwide',
      highlights: [
        'Selected among 400 participants from over 28,000 applicants worldwide for ThirdUni’s 4-week hands-on Artificial Intelligence programme.',
        'Participated in guided, practical AI training alongside third-year undergraduate Computer Science studies.',
        'Documented accurately as a competitive hands-on educational programme rather than employment or a formal certification.',
      ],
    },
    {
      id: 'retail-assistant',
      role: 'Sales Assistant',
      organization: 'Saidani Supermarket',
      period: 'Apr 2025 – Present',
      type: 'Part-Time (Previously Full-Time)',
      statusNote: 'Started Apr 28, 2025 full-time; transitioned to part-time alongside university studies',
      highlights: [
        'Assisted customers on the sales floor with product enquiries, service, and day-to-day checkout needs.',
        'Handled shelf stocking, display upkeep, and routine price and label verification across aisles.',
        'Supported stock monitoring, inventory organization, cash register operations, and payment handling.',
      ],
    },
  ],

  achievements: [
    {
      id: 'ielts-academic',
      title: 'IELTS Academic — Overall 7.0',
      date: 'Nov 7, 2026',
      summary:
        'Verified English proficiency supporting international study, technical documentation, and global engineering collaboration.',
      breakdown: [
        { label: 'Listening', value: '7.5' },
        { label: 'Reading', value: '7.5' },
        { label: 'Writing', value: '6.5' },
        { label: 'Speaking', value: '6.0' },
      ],
    },
    {
      id: 'networking-18-20',
      title: 'Computer Networking — 18 / 20',
      date: 'University of Médéa',
      summary:
        'High academic score in undergraduate Computer Networking coursework during the Licence in Computer Science.',
    },
    {
      id: 'thirduni-acceptance',
      title: 'ThirdUni AI Programme Selection (400 / 28,000+)',
      date: 'Sept 8, 2026',
      summary:
        'Selected among 400 participants from over 28,000 applicants worldwide for a 4-week hands-on Artificial Intelligence programme (educational programme, not a formal certification).',
    },
  ],

  languages: [
    {
      name: 'Arabic',
      level: 'Native',
      note: 'Algerian Darija & Modern Standard Arabic',
    },
    {
      name: 'English',
      level: 'IELTS Academic 7.0',
      note: 'CEFR C1 Listening & Reading (7.5 / 7.5) · B2 Writing & Speaking (6.5 / 6.0) — Nov 7, 2026',
    },
    {
      name: 'French',
      level: 'B2 / B1 (Europass)',
      note: 'Reading, Listening & Interaction: B2 · Spoken Production & Writing: B1 — used across university CS coursework',
    },
  ],

  projects: {
    flagship: {
      id: 'osconcurrency',
      name: 'osconcurrency',
      status: 'Verified · 38/38 Tests Passing',
      tagline:
        'OS Concurrency Visualizer — Bounded-Buffer Producer–Consumer studio (Python + PySide6) with O(1) time-travel rewind, OS-thread verification, and a pure-Python Naive Bayes & BM25 assistant (co-authored with Rafik Boularache).',
      repoUrl: 'https://github.com/Ouss-exe/osconcurrency',
      verificationNote:
        'Verified directly from source: 25 Python files (17,147 LOC), PySide6 GUI, pure-Python stdlib core/ & ai/, 38/38 pytest tests passing, 4/4 OS-thread stress runs passing. Co-authored (binôme) with Rafik Boularache for OS II at University of Médéa.',
      sections: [
        {
          key: 'overview',
          title: 'Overview',
          content:
            'Interactive Python + PySide6 desktop studio (co-authored with Rafik Boularache for Operating System II at the University of Médéa) that visualizes, debugs, and empirically verifies the Bounded-Buffer Producer–Consumer synchronization problem. Combines a deterministic single-CPU Smooth Weighted Round-Robin (SWRR) simulator with O(1) time-travel rewind, a real OS-thread (threading.Thread + threading.Semaphore) stress verifier, and a 100% offline hybrid AI assistant built around a pure-Python Multinomial Naive Bayes intent classifier.',
          pendingVerification: false,
        },
        {
          key: 'problem',
          title: 'Problem Addressed',
          content:
            'Static textbook pseudocode hides the runtime coupling between CPU scheduling, Ready queues, FIFO semaphore wait queues, mutex ownership, and circular buffer pointers (in/out), while raw multithreaded terminal programs suffer from timing-sensitive Heisenbugs that cannot be stepped backward once a race or deadlock occurs. The studio makes instruction-level interleavings deterministic, inspectable, and rewindable while still validating correctness under true preemptive OS threads.',
          pendingVerification: false,
        },
        {
          key: 'architecture',
          title: 'Technical Architecture',
          content:
            '25 Python files (17,147 LOC) strictly separated into three unidirectional packages: core/ (2,645 LOC, pure stdlib — zero Qt/AI imports) housing the RLock-guarded ConcurrencyEngine, primitives, pseudocode, and threaded_verifier.py; ai/ + train_ai.py (5,891 LOC, pure stdlib) implementing Multinomial Naive Bayes, multi-intent command parsing, 26 validated ActionExecutor handlers, frozen-snapshot live diagnostics, a 37-entry Okapi BM25 knowledge base, and optional local Ollama/LM Studio bridging; and ui/ + main.py (7,335 LOC, PySide6) delivering a zoomable QGraphicsView canvas, Warm Light / Studio Dark themes, Code Trace/Timeline/Verifier inspector drawer, and two-phase QThread AI execution over immutable SimSnapshot checkpoints.',
          pendingVerification: false,
        },
        {
          key: 'concurrency',
          title: 'Concurrency Mechanisms',
          content:
            'Strong FIFO counting semaphores (empty=N, full=0) via collections.deque with direct permit handoff and OverflowError max-bound guards; ownership-enforced BinaryMutex (holder_id, raising PermissionError on non-holder unlock); textbook 3-state thread lifecycle (RUNNING single CPU thread with IN CS • LOCK, READY runnable queue, BLOCKED FIFO wait queue/deadlock/paused) with explicit wakeup flags (pending_mutex_wake/pending_empty_wake/pending_full_wake) so signal() wakes threads to READY without CS teleportation; O(1) circular ring buffer (in=(in+1)%N, out=(out+1)%N); 5 classroom scenarios (synchronized, producer_heavy, consumer_heavy, unsynchronized with cached-slot pointer races & --/OFF semaphores, and deadlock_swap wait-order inversion); plus real Python threading.Thread + threading.Semaphore verification.',
          pendingVerification: false,
        },
        {
          key: 'implementation',
          title: 'Implementation Details',
          content:
            'SWRR dispatcher accumulates credit += speed (0.2x–3.0x) across runnable threads (1–6 Producers, 1–6 Consumers, capacity 2–12), executes one of 6 pseudocode lines (pc 0..5) per tick, and clones _EngineState + frozen SimSnapshot into a 2,000-step rolling history for O(1) step_backward(), seek(), click-to-rewind timeline rows, and clean post-rewind branching (with no-op setter preservation). Unsafe buffer shrinks below occupancy/reservations are rejected to preserve item/permit conservation. The pure-Python Naive Bayes classifier uses unigram+bigram tokenization, PID/number normalization, and Laplace smoothing (alpha=1.0) trained on 526 labeled samples across 26 intents (907 features, 85.58% 80/20 holdout accuracy), paired with a deterministic clause-splitting command parser and sub-second localhost Ollama discovery (127.0.0.1:11434, compact valid JSON telemetry <= 1800 chars).',
          pendingVerification: false,
        },
        {
          key: 'build',
          title: 'Build & Execution',
          content:
            'Minimal dependencies (PySide6-Essentials>=6.7.0, pytest>=8.0.0, Python 3.10+). Install via pip install -r requirements.txt, optionally retrain with python train_ai.py --dataset data/training_data.json, launch via python main.py (supports --theme dark, --scenario deadlock_swap|unsynchronized, --offline), and run automated verification with python -m pytest -v.',
          pendingVerification: false,
        },
        {
          key: 'output',
          title: 'Example Output',
          content:
            'Automated suite passes 38/38 tests (19 engine invariant tests across 320-step parameterized runs, 14 AI/Naive Bayes accuracy & fallback tests, and 5 full PySide6 UI smoke flows). In synchronized mode, Steps 10–15 trace P1 acquiring mutex, P2/P3 blocking on mutex, P1 writing I01 -> buffer[0], and signal(mutex)/signal(full) moving P2 and C1 into Ready=[P2, C1]. In deadlock_swap (3P/3C, cap=3), circular wait triggers reliably at Step 37 (P1 holds mutex while blocked on empty=0). Real OS-thread verifier passes 4 stress workloads up to 6P/6C (600/600 items in 28.34 ms, 0 races/overflows/underflows, max_cs=1).',
          pendingVerification: false,
        },
        {
          key: 'limitations',
          title: 'Known Limitations',
          content:
            'ConcurrencyEngine uses discrete 6-step pseudocode tick granularity rather than arbitrary mid-instruction kernel interrupts (a deliberate trade-off for deterministic classroom rewind, complemented by threaded_verifier.py for true preemptive stress checks); currently models only Producer–Consumer with strong FIFO queues (no priority scheduling, priority inheritance, Readers–Writers, Dining Philosophers, or Mesa monitors yet); and the built-in Naive Bayes model covers 26 domain intents (open-ended generative responses require optional local Ollama).',
          pendingVerification: false,
        },
        {
          key: 'learned',
          title: 'What I Learned',
          content:
            'Designing synchronization tooling makes subtle OS invariants concrete: preventing Critical Section teleportation on signal() required explicit BLOCKED -> READY wakeup flags; demonstrating genuine pointer lost updates in Unsynchronized mode required splitting slot = in/out caching from buffer[slot] access; enforcing mutex ownership (PermissionError), semaphore bounds (OverflowError), safe buffer-shrink checks, and circular-wait holder verification eliminated edge-case false deadlocks and invariant leaks; and separating pure-Python core/ from PySide6 ui/ + two-phase QThread AI execution kept GUI rendering responsive and fully testable.',
          pendingVerification: false,
        },
      ],
    },

    labs: [
      {
        id: 'lexical-analyzer-python',
        name: 'Lexical Analyzer',
        language: 'Python',
        status: 'University Coursework',
        summary:
          'Focused Python coursework lab implementing a lexical scanner that identifies keywords (MOT_CLE), numeric tokens (NOMBRE), and halts cleanly on a stream terminator (FIN). Scoped honestly as an academic tokenization exercise—not a full compiler.',
        details: [
          'Scans source input into structured tokens covering MOT_CLE (keywords), NOMBRE (numbers), and the FIN terminator.',
          'Practiced deterministic string scanning, input validation, and clean token classification in Python.',
          'Connected to an interactive browser re-implementation in the Workbench so visitors can test tokenization live.',
        ],
        interactiveTab: 'lexer',
      },
    ],

    futureConcepts: [
      {
        id: 'autonomous-drone-pilot',
        name: 'Autonomous Drone Pilot',
        status: 'Future PFE Concept · 2D Sim Prototype on GitHub',
        summary:
          'Planned direction for a future final-year project (PFE) exploring how natural-language mission intent can be translated into safe, structured autonomous drone maneuvers.',
        capabilities: [
          'Natural-Language Flight Intent',
          'Subject Tracking & Orbiting',
          'Speed & Altitude Control',
          'Computer Vision Perception',
          'Path Planning & Obstacle Avoidance',
          'Safety Constraints & Failsafes',
        ],
        prototypeRepoUrl: 'https://github.com/Ouss-exe/autonomous-drone-sim',
        prototypeRepoLabel: 'github.com/Ouss-exe/autonomous-drone-sim',
        disclaimer:
          'Future PFE concept — hardware flight control, MAVLink integration, and trained computer vision are not yet implemented. The linked repository (autonomous-drone-sim) and overview canvas are standalone 2D browser kinematics and deterministic intent-parser prototypes, not a real flight controller.',
      },
    ],
  },

  personal: {
    summary:
      'Outside coursework and technical reading, I enjoy disciplined training, competitive strategy, and digging into how everyday systems operate underneath the surface.',
    interests: [
      {
        label: 'Gym & Calisthenics',
        detail: 'Consistent strength and bodyweight training that keeps routines structured and focused.',
      },
      {
        label: 'Muay Thai',
        detail: 'Martial arts training emphasizing fundamentals, timing, and composure under pressure.',
      },
      {
        label: 'Valorant',
        detail: 'Tactical team FPS — enjoying clear communication, positioning, and calm decision-making.',
      },
      {
        label: 'Under-the-Hood Curiosity',
        detail: 'Habit of asking how operating systems, networks, and software actually behave below the abstraction layer.',
      },
    ],
  },
};
