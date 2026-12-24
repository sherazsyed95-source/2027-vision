import type { FocusAreaRecord, GoalRecord } from '../types';

export function buildUserRoadmap2027(): {
  areas: FocusAreaRecord[];
  goals: GoalRecord[];
} {
  const now = new Date().toISOString();

  const areas: FocusAreaRecord[] = [
    {
      id: 'area_os_products',
      name: 'Open Source & Products',
      icon: 'briefcase',
      priority: 'HIGH',
      targetSummary: 'Contribute to Jitsi & Phoenix, ship 10 products, launch on Product Hunt, and publish Kindle eBooks.',
      color: '#38bdf8',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_ai_agents',
      name: 'AI & Agentic Engineering',
      icon: 'cpu',
      priority: 'HIGH',
      targetSummary: 'Master LangChain, LangGraph, FastAPI, n8n, RAG, Ollama, MCP, and ship multi-agent systems.',
      color: '#8b5cf6',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_backend_sd',
      name: 'Backend, System Design & Edorax',
      icon: 'wrench',
      priority: 'HIGH',
      targetSummary: 'Edorax courses, KodeKloud labs, microservices, Dev Weekend sessions, and Caleb Curry system design.',
      color: '#6366f1',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_dsa_prep',
      name: 'DSA & Technical Prep',
      icon: 'target',
      priority: 'HIGH',
      targetSummary: 'Solve 800+ LeetCode problems across 2027 (80 in Q1) and complete mock interviews.',
      color: '#38bdf8',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_content_community',
      name: 'Content, Talks & Community',
      icon: 'sparkles',
      priority: 'HIGH',
      targetSummary: '3 articles & 3 engineering talks weekly, scale community to 1k+, mentor 10+, LinkedIn outreach, and paid teaching.',
      color: '#a855f7',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_deen_spiritual',
      name: 'Deen & Spiritual Growth',
      icon: 'shield',
      priority: 'HIGH',
      targetSummary: 'Fajr wake-up, Quran Pak, daily Azkar, Steady Heart course, and daily Deen reflections.',
      color: '#22c55e',
      updatedAt: now,
      deleted: false,
    },
    {
      id: 'area_mindset_growth',
      name: 'Mindset & Emotional Mastery',
      icon: 'book',
      priority: 'MEDIUM',
      targetSummary: '12-hour focus streak, daily mindset talks, self-guidance, reflection, and emotional control.',
      color: '#f59e0b',
      updatedAt: now,
      deleted: false,
    },
  ];

  const makeGoal = (
    id: string,
    title: string,
    area: string,
    quarter: GoalRecord['quarter'],
    priority: GoalRecord['priority'],
    description: string,
    tasksTotal = 0
  ): GoalRecord => ({
    id,
    title,
    description,
    area,
    year: 2027,
    quarter,
    priority,
    status: 'Not Started',
    progress: 0,
    targetDate: '',
    tasksDone: 0,
    tasksTotal,
    isTodayFocus: false,
    updatedAt: now,
    deleted: false,
    version: 1,
  });

  const goals: GoalRecord[] = [
    // === YEARLY GOALS (2027) ===
    makeGoal(
      'goal_yr_opensource',
      'Contribute to Open Source (Jitsi & Phoenix)',
      'Open Source & Products',
      'Q1',
      'HIGH',
      '[Yearly Goal] Contribute consistently to Jitsi and Phoenix open-source repositories.'
    ),
    makeGoal(
      'goal_yr_articles',
      'Write & Publish 3 Articles Every Week',
      'Content, Talks & Community',
      'Q1',
      'HIGH',
      '[Yearly Goal] Maintain a cadence of 3 technical or growth articles every week.',
      156
    ),
    makeGoal(
      'goal_yr_talks',
      'Deliver 3 Engineering Talks Every Week',
      'Content, Talks & Community',
      'Q1',
      'HIGH',
      '[Yearly Goal] Share 3 engineering talks or learning sessions each week across 2027.',
      156
    ),
    makeGoal(
      'goal_yr_daily_deen_mindset',
      'Daily 1 Deen Talk & 1 Mindset Talk',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      '[Yearly Goal] Listen to and reflect on 1 Deen talk and 1 mindset talk every single day.',
      365
    ),
    makeGoal(
      'goal_yr_community',
      'Start Community & Scale to 1,000+ Members',
      'Content, Talks & Community',
      'Q4',
      'HIGH',
      '[Yearly Goal] Launch a builder/engineering community and grow it to 1,000+ members.',
      1000
    ),
    makeGoal(
      'goal_yr_ship10',
      'Ship 10 Products in 2027',
      'Open Source & Products',
      'Q4',
      'HIGH',
      '[Yearly Goal] Build, launch, and ship 10 real software or AI products throughout the year.',
      10
    ),
    makeGoal(
      'goal_yr_mentor10',
      'Help & Mentor 10+ People',
      'Content, Talks & Community',
      'Q4',
      'HIGH',
      '[Yearly Goal] Actively mentor, guide, and support 10+ developers or learners.',
      10
    ),
    makeGoal(
      'goal_yr_ai_skills',
      'Develop AI Agent Engineering Skills',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      '[Yearly Goal] Build deep practical mastery in AI agents, orchestration, and tool integration.'
    ),
    makeGoal(
      'goal_yr_kindle',
      'Publish & Sell Kindle eBooks',
      'Open Source & Products',
      'Q3',
      'MEDIUM',
      '[Yearly Goal] Author, publish, and sell technical or growth eBooks on Amazon Kindle.'
    ),
    makeGoal(
      'goal_yr_multi_agent',
      'Ship a Production Multi-Agent System',
      'AI & Agentic Engineering',
      'Q1',
      'HIGH',
      '[Yearly Goal] Design, build, and deploy an end-to-end multi-agent system.'
    ),
    makeGoal(
      'goal_yr_teaching',
      'Start Teaching on Paid Online Platforms',
      'Content, Talks & Community',
      'Q3',
      'MEDIUM',
      '[Yearly Goal] Launch paid courses/workshops on online teaching platforms.'
    ),
    makeGoal(
      'goal_yr_leetcode800',
      'Solve 800+ LeetCode Problems',
      'DSA & Technical Prep',
      'Q4',
      'HIGH',
      '[Yearly Goal] Reach 800+ solved LeetCode problems across data structures and algorithms.',
      800
    ),
    makeGoal(
      'goal_yr_fajr',
      'Morning Wake-Up for Fajr (3 Days/Week)',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      '[Yearly Goal] Wake up consistently for Fajr prayer at least 3 days every week.'
    ),
    makeGoal(
      'goal_yr_microservices',
      'Cover & Build Microservices Project',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      '[Yearly Goal] Design, build, and deploy a complete microservices architecture project.'
    ),

    // === QUARTER 1 (Jan–Mar) ===
    makeGoal(
      'goal_q1_leetcode80',
      'Solve 80 LeetCode Problems',
      'DSA & Technical Prep',
      'Q1',
      'HIGH',
      'Q1 milestone toward the 800+ yearly LeetCode target.',
      80
    ),
    makeGoal(
      'goal_q1_streak12h',
      '12-Hour Daily Study/Build Streak',
      'Mindset & Emotional Mastery',
      'Q1',
      'HIGH',
      'Sustain a focused 12-hour daily productive streak throughout Quarter 1.',
      90
    ),
    makeGoal(
      'goal_q1_fajr_quran',
      'Fajr Wake-Up & Quran Pak (3 Days/Week)',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      'Wake up for Fajr and recite Quran Pak at least 3 days per week during Q1.',
      39
    ),
    makeGoal(
      'goal_q1_azkar',
      'Daily Azkar Routine',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      'Maintain daily morning and evening Azkar consistently throughout Q1.',
      90
    ),
    makeGoal(
      'goal_q1_ship2',
      'Ship 2 Products in Quarter 1',
      'Open Source & Products',
      'Q1',
      'HIGH',
      'Build, polish, and ship 2 complete products during Q1.',
      2
    ),
    makeGoal(
      'goal_q1_product_hunt',
      'Launch Q1 Product on Product Hunt',
      'Open Source & Products',
      'Q1',
      'HIGH',
      'Package and ship your Q1 product launch publicly on Product Hunt.'
    ),
    makeGoal(
      'goal_q1_langchain_stack',
      'Learn LangChain, FastAPI, LangSmith & LangGraph',
      'AI & Agentic Engineering',
      'Q1',
      'HIGH',
      'Hands-on mastery of LangChain, FastAPI, LangSmith, LangGraph, and General AI tooling.'
    ),
    makeGoal(
      'goal_q1_n8n_whatsapp',
      'Learn n8n & Build WhatsApp Bot',
      'AI & Agentic Engineering',
      'Q1',
      'HIGH',
      'Learn n8n automation workflows and ship the WhatsApp bot project idea.'
    ),
    makeGoal(
      'goal_q1_multi_agent_distinct',
      'Ship Multi-Agent System (Separate from Ollama Backend)',
      'AI & Agentic Engineering',
      'Q1',
      'HIGH',
      'Build and ship a dedicated multi-agent system separate from the local Ollama backend project.'
    ),
    makeGoal(
      'goal_q1_mock_interview',
      'Complete a Mock Technical Interview',
      'DSA & Technical Prep',
      'Q1',
      'HIGH',
      'Take a full mock interview in Q1 to sharpen problem-solving and communication.'
    ),
    makeGoal(
      'goal_q1_steady_heart',
      'Steady Heart Course (Edorax)',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      'Complete the Steady Heart course on Edorax.'
    ),
    makeGoal(
      'goal_q1_edorax_se',
      'Software Engineering Course (Edorax)',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete the Software Engineering course on Edorax in Q1.'
    ),
    makeGoal(
      'goal_q1_edorax_db',
      'Database Challenges Course (Edorax)',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete Database Challenges on Edorax in Q1.'
    ),
    makeGoal(
      'goal_q1_edorax_sd',
      'System Design Course (Edorax)',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete System Design on Edorax in Q1.'
    ),
    makeGoal(
      'goal_q1_edorax_comm',
      'Communication & Articulation of Ideas (Edorax)',
      'Content, Talks & Community',
      'Q1',
      'MEDIUM',
      'Complete the Communication and Articulation of Ideas course on Edorax in Q1.'
    ),
    makeGoal(
      'goal_q1_edorax_aws',
      'AWS in Practice Course (Edorax)',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete AWS in Practice on Edorax in Q1.'
    ),
    makeGoal(
      'goal_q1_kodekloud',
      'Complete KodeKloud Hands-On Labs',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Finish practical cloud/DevOps labs on KodeKloud in Q1.'
    ),
    makeGoal(
      'goal_q1_dw_ship_products',
      'Dev Weekend: How to Ship Products',
      'Content, Talks & Community',
      'Q1',
      'MEDIUM',
      'Study and summarize Dev Weekend session on shipping products fast.'
    ),
    makeGoal(
      'goal_q1_talk_agentic_setup',
      'Talk: Insights Into My Agentic Setup',
      'AI & Agentic Engineering',
      'Q1',
      'MEDIUM',
      'Prepare and share talk/notes detailing your agentic development setup.'
    ),
    makeGoal(
      'goal_q1_talk_ai_prod',
      'Talk: How AI Systems Work in Production',
      'AI & Agentic Engineering',
      'Q1',
      'HIGH',
      'Study and present how production AI systems work end-to-end.'
    ),
    makeGoal(
      'goal_q1_prod_eng_culture',
      'Product Engineering & Engineering Culture',
      'Content, Talks & Community',
      'Q1',
      'MEDIUM',
      'Study product engineering practices and high-ownership engineering culture.'
    ),
    makeGoal(
      'goal_q1_prod_mindset',
      'Production Mindset Study',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Build a strong production-first engineering mindset.'
    ),
    makeGoal(
      'goal_q1_dw_scale',
      'Dev Weekend: How to Scale Systems',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete Dev Weekend session on scaling distributed backend systems.'
    ),
    makeGoal(
      'goal_q1_dw_observe',
      'Dev Weekend: Observe Systems, Find & Fix Issues',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete Dev Weekend session on observability, debugging, and incident resolution.'
    ),
    makeGoal(
      'goal_q1_dw_sd',
      'Dev Weekend: How to Design Systems',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete Dev Weekend core system design session.'
    ),
    makeGoal(
      'goal_q1_dw_arch',
      'Dev Weekend: Software Architecture General Principles',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Complete Dev Weekend talk on foundational software architecture principles.'
    ),
    makeGoal(
      'goal_q1_beyond_micro',
      'Beyond Microservices: Real Engineering Challenges',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Study real-world trade-offs and engineering challenges beyond microservices.'
    ),
    makeGoal(
      'goal_q1_backend_fp12',
      'Backend Engineering First Principles Playlist (12 Videos)',
      'Backend, System Design & Edorax',
      'Q1',
      'HIGH',
      'Watch and take notes on all 12 videos of the Backend Engineering First Principles playlist.',
      12
    ),
    makeGoal(
      'goal_q1_deen_mercy',
      "Deen Talk: Allah's Mercy",
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      "Watch and reflect on the Deen talk covering Allah's Mercy."
    ),
    makeGoal(
      'goal_q1_deen_marifat',
      "Deen Talk: Ma'rifat-e-Ilahi",
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      "Watch and reflect on Ma'rifat-e-Ilahi."
    ),
    makeGoal(
      'goal_q1_deen_maujza',
      'Deen Talk: Aakhri Maujza',
      'Deen & Spiritual Growth',
      'Q1',
      'HIGH',
      'Watch and reflect on Aakhri Maujza.'
    ),
    makeGoal(
      'goal_q1_mind_safe_spaces',
      'Safe Spaces, Strong Minds & Inner Shift',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Watch and reflect on Safe Spaces, Strong Minds, and Inner Shift.'
    ),
    makeGoal(
      'goal_q1_mind_self_guidance',
      'A Journey of Self-Guidance',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Complete reflection on A Journey of Self-Guidance.'
    ),
    makeGoal(
      'goal_q1_mind_invisible_skills',
      'Invisible Skills That Build Impact',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Study and practice the invisible skills that compound long-term impact.'
    ),
    makeGoal(
      'goal_q1_mind_pause_replan',
      'Pause, Reflect & Replan',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Build a regular habit of pausing, reflecting, and replanning.'
    ),
    makeGoal(
      'goal_q1_mind_interest_action',
      'From Interest to Action',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Turn curiosity and interest into consistent, measurable execution.'
    ),
    makeGoal(
      'goal_q1_mind_standing_out',
      'Standing Out in a Saturated Industry',
      'Mindset & Emotional Mastery',
      'Q1',
      'MEDIUM',
      'Apply positioning and depth strategies to stand out in a saturated tech market.'
    ),
    makeGoal(
      'goal_q1_linkedin_comments',
      'LinkedIn Networking: 3 Comments/Day (~270 in Q1)',
      'Content, Talks & Community',
      'Q1',
      'HIGH',
      'Leave 3 thoughtful comments per day on LinkedIn posts across Q1 (~270 total).',
      270
    ),
    makeGoal(
      'goal_q1_linkedin_dms',
      'LinkedIn Outreach: 2 DMs/Day (~300 Total)',
      'Content, Talks & Community',
      'Q1',
      'HIGH',
      'Send 2 personalized DMs daily sharing who you are, what you learned from their post, and a thoughtful question.',
      300
    ),

    // === QUARTER 2 (Apr–Jun) ===
    makeGoal(
      'goal_q2_cc_api_design',
      'API Design Course (Caleb Curry)',
      'Backend, System Design & Edorax',
      'Q2',
      'HIGH',
      "Complete Caleb Curry's API Design series in Quarter 2."
    ),
    makeGoal(
      'goal_q2_api_pagination',
      'API Pagination Deep Dive (4 Videos)',
      'Backend, System Design & Edorax',
      'Q2',
      'MEDIUM',
      'Complete all 4 videos focused on API pagination design and performance.',
      4
    ),
    makeGoal(
      'goal_q2_sd_for_apps',
      'System Design for Apps Session',
      'Backend, System Design & Edorax',
      'Q2',
      'HIGH',
      'Complete the focused session on System Design for Apps in Q2.'
    ),
    makeGoal(
      'goal_q2_rag',
      'Master RAG (Retrieval-Augmented Generation)',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      'Learn, implement, and evaluate RAG architectures in Quarter 2.'
    ),
    makeGoal(
      'goal_q2_cc_ollama',
      'Ollama & Local AI (Caleb Curry)',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      "Follow Caleb Curry's Ollama and Local AI guide to run local models."
    ),
    makeGoal(
      'goal_q2_cc_db_design',
      'Database Design Course (Caleb Curry)',
      'Backend, System Design & Edorax',
      'Q2',
      'HIGH',
      "Complete Caleb Curry's Database Design course in Q2."
    ),
    makeGoal(
      'goal_q2_cc_system_design',
      'Complete System Design Course (Caleb Curry)',
      'Backend, System Design & Edorax',
      'Q2',
      'HIGH',
      "Finish Caleb Curry's full System Design course in Q2."
    ),
    makeGoal(
      'goal_q2_cc_mcp',
      'Connect AI to Anything: Building MCP (Caleb Curry)',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      "Build custom Model Context Protocol (MCP) integrations following Caleb Curry's tutorial."
    ),
    makeGoal(
      'goal_q2_cc_60min',
      '60-Minute Challenge (Caleb Curry)',
      'AI & Agentic Engineering',
      'Q2',
      'MEDIUM',
      "Complete Caleb Curry's 60-minute timed build challenge."
    ),
    makeGoal(
      'goal_q2_cc_16yrs',
      '16 Years of Software Engineering (Caleb Curry)',
      'Mindset & Emotional Mastery',
      'Q2',
      'LOW',
      "Watch and summarize takeaways from Caleb Curry's 16 years of software engineering talk."
    ),
    makeGoal(
      'goal_q2_no_bs_agentic',
      'No-BS Degree for Agentic Engineering',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      'Work through the No-BS Degree curriculum for Agentic Engineering in Q2.'
    ),
    makeGoal(
      'goal_q2_abhishek_agents',
      'AI Agents Course (Abhishek Verma)',
      'AI & Agentic Engineering',
      'Q2',
      'HIGH',
      "Complete Abhishek Verma's AI Agents course in Quarter 2."
    ),
    makeGoal(
      'goal_q2_control_emotions',
      'How to Control Your Emotions',
      'Mindset & Emotional Mastery',
      'Q2',
      'MEDIUM',
      'Study and practice emotional regulation and composure habits.'
    ),
  ];

  return { areas, goals };
}
