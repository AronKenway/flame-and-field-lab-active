export type ShowcaseFilter = 'all' | 'research' | 'publications' | 'life' | 'ai';

export interface ShowcaseItem {
  id: string;
  indexLabel: string;
  filter: Exclude<ShowcaseFilter, 'all'>;
  glyph: string;
  titleEn: string;
  titleZh: string;
  subtitleEn: string;
  subtitleZh: string;
  metricsEn: string[];
  metricsZh: string[];
  summaryEn: string;
  summaryZh: string;
  accentFrom: string;
  accentTo: string;
  coverImage?: string;
  drawerKind: 'research' | 'publications' | 'album-nanbei' | 'album-nanjing' | 'ai';
  keywords: string[];
}

export const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'flame-ct',
    indexLabel: '01',
    filter: 'research',
    glyph: '[ = ◈ ^ ◈ = ]',
    titleEn: 'FLAME LIGHT-FIELD CT',
    titleZh: '三维火焰光场层析',
    subtitleEn: 'Physics-Informed KalmanNet · Single-Camera 3D Thermometry',
    subtitleZh: '物理引导 KalmanNet · 单相机实时三维火焰测温',
    metricsEn: ['21 ms / STEP', '0.0138 NRMSE', 'IJHMT 2026'],
    metricsZh: ['21 ms / 步', '体素级不确定度', 'IJHMT 2026'],
    summaryEn:
      'Capturing multi-angle plenoptic snapshots of confined turbulent flames and coupling wall-BRDF radiation physics with adaptive KalmanNet to reconstruct 3D temperature fields online.',
    summaryZh:
      '用单台光场相机捕捉受限空间湍流火焰的多视角辐射快照，将壁面 BRDF 与窗体透射物理方程嵌入状态自适应 KalmanNet，实现毫秒级在线三维温度场重建。',
    accentFrom: 'rgba(255, 106, 43, 0.38)',
    accentTo: 'rgba(0, 255, 255, 0.24)',
    drawerKind: 'research',
    keywords: ['flame', 'kalman', 'light field', 'ct', 'ijhmt', 'measurement', '火焰', '光场', '层析', '测温'],
  },
  {
    id: 'infrared-blackbody',
    indexLabel: '02',
    filter: 'research',
    glyph: '[ 8–16 μm · IR ]',
    titleEn: 'SPACEBORNE BLACKBODY',
    titleZh: '星载黑体红外定标',
    subtitleEn: 'Source-Term Decoupling · Non-Isothermal Radiative Metrology',
    subtitleZh: '温变源项解耦 · 非等温星载黑体辐射定标',
    metricsEn: ['< 0.04% ERROR', '4–8× PRECISION', 'IEEE TGRS 2026'],
    metricsZh: ['< 0.04% 误差', '精度提升 4–8×', 'IEEE TGRS 2026'],
    summaryEn:
      'Temperature-dependent source-term decoupling (SD-RDF) for spaceborne calibration blackbodies, keeping non-isothermal effective emissivity errors below 0.04% across the 8–16 μm thermal infrared band.',
    summaryZh:
      '提出基于辐射分布因子的温变源项解耦框架（SD-RDF），针对星载红外定标黑体腔内温度梯度，在 8–16 μm 波段将发射率校正误差压低至 0.04% 以内。',
    accentFrom: 'rgba(0, 255, 255, 0.34)',
    accentTo: 'rgba(108, 123, 255, 0.32)',
    drawerKind: 'research',
    keywords: ['infrared', 'blackbody', 'tgrs', 'emissivity', 'calibration', '黑体', '红外', '定标', '星载'],
  },
  {
    id: 'nanbei-lake',
    indexLabel: '03',
    filter: 'life',
    glyph: '[ 2026.04.19 · OUTING ]',
    titleEn: 'NANBEI LAKE RIDE',
    titleZh: '南北湖春日骑行露营',
    subtitleEn: 'Forest Trails · Lakeside Camp · 2800K Sunset',
    subtitleZh: '绿荫环湖骑行 · 草坪露营车 · 落日薯片',
    metricsEn: ['12 PHOTOS', 'ZHEJIANG', 'SUNNY SUNDAY'],
    metricsZh: ['12 张实拍', '浙江南北湖', '把 DDL 甩在身后'],
    summaryEn:
      'Optical tables left behind for a bright April loop around Nanbei Lake — tuning mountain bikes on the grass, lounging in camping wagons, and catching golden willow reflections.',
    summaryZh:
      '挑个大晴天把光学平台和夜跑仿真丢在身后，去南北湖林荫道飙车、草坪上“标定”山地车、瘫在露营车里吹湖风，在 2800 K 自然日落里炫薯片。',
    accentFrom: 'rgba(32, 217, 152, 0.36)',
    accentTo: 'rgba(255, 168, 52, 0.28)',
    coverImage: '/photos/nanbei-forest-ride.webp',
    drawerKind: 'album-nanbei',
    keywords: ['nanbei', 'outing', 'cycling', 'camp', 'life', 'photo', '南北湖', '春游', '团建', '骑行', '露营'],
  },
  {
    id: 'publications-vault',
    indexLabel: '04',
    filter: 'publications',
    glyph: '[ ARCHIVE · 2022–2026 ]',
    titleEn: 'PUBLICATIONS INDEX',
    titleZh: '论文与专利档案库',
    subtitleEn: '12 Peer-Reviewed Journal Papers · 2 Invention Patents',
    subtitleZh: '12 篇 SCI 期刊论文 · 2 项发明专利 · 一键 BibTeX',
    metricsEn: ['12 PAPERS', '2 PATENTS', 'EXACT DOIs'],
    metricsZh: ['12 篇论文', '2 项专利', '可检索 · 导出 BibTeX'],
    summaryEn:
      'Complete verified index spanning IJHMT, IEEE TGRS, Combustion & Flame, Measurement, Fuel, Meas. Sci. Technol., and invention patents — with live search and instant BibTeX copy.',
    summaryZh:
      '完整收录团队 2022–2026 年发表于 IJHMT、IEEE TGRS、Combustion & Flame、Measurement、Fuel 等期刊的 12 篇论文与 2 项发明专利，支持分类筛选与一键复制 BibTeX。',
    accentFrom: 'rgba(108, 123, 255, 0.38)',
    accentTo: 'rgba(224, 88, 156, 0.28)',
    drawerKind: 'publications',
    keywords: ['paper', 'publication', 'doi', 'patent', 'bibtex', 'review', '论文', '专利', '成果', '综述'],
  },
  {
    id: 'nanjing-conference',
    indexLabel: '05',
    filter: 'life',
    glyph: '[ 2026 · NANJING ]',
    titleEn: 'NANJING CSET FORUM',
    titleZh: '南京多相流学术年会',
    subtitleEn: 'Oral Talk · Mentors & Peers · Conference Road Trip',
    subtitleZh: '口头报告分享 · 师友重聚 · 快乐出差小分队',
    metricsEn: ['3 PHOTOS', 'NANJING', 'ORAL SESSION'],
    metricsZh: ['3 张实拍', '江苏南京', '口头学术汇报'],
    summaryEn:
      'Sharing our confined-space flame light-field modeling work on stage at the 2026 CSET Multiphase Flow Annual Conference in Nanjing, catching up with mentors and exploring the city.',
    summaryZh:
      '带着复杂空间火焰光场观测建模的最新工作奔赴南京中国工程热物理学会多相流年会——站上讲台分享成果、和前辈同行面对面交流，顺手把开会过成组内小旅行。',
    accentFrom: 'rgba(0, 210, 255, 0.34)',
    accentTo: 'rgba(168, 85, 247, 0.32)',
    coverImage: '/photos/nanjing-talk.webp',
    drawerKind: 'album-nanjing',
    keywords: ['nanjing', 'conference', 'cset', 'talk', 'photo', '南京', '年会', '会议', '报告'],
  },
  {
    id: 'the-team-ai',
    indexLabel: '06',
    filter: 'ai',
    glyph: '[ OPEN WORKBENCH · AI ]',
    titleEn: 'THE TEAM ORCHESTRATOR',
    titleZh: '奇迹小组 · 自研科研 AI',
    subtitleEn: 'Multi-Agent Research Studio · Campus GPU Compute Bridge',
    subtitleZh: 'Claude × Gemini × Codex 协同 · 校园算力桥',
    metricsEn: ['3 AI AGENTS', 'COMPUTE BRIDGE', 'OPEN SOURCE'],
    metricsZh: ['三模型协同', '分布式算力桥', '课题组自研'],
    summaryEn:
      'Built in-house for our own daily simulations and paper workflows: orchestrating Claude, Gemini, and Codex over shared workspaces, literature APIs, and distributed lab GPU/MATLAB nodes.',
    summaryZh:
      '由课题组自己从零打磨的多模型科研工作台：让 Claude、Gemini、Codex 在统一工作区协同写代码、检索多源权威文献，并通过算力桥无缝调度本机与实验室 GPU/MATLAB 集群。',
    accentFrom: 'rgba(224, 88, 156, 0.34)',
    accentTo: 'rgba(0, 255, 255, 0.32)',
    drawerKind: 'ai',
    keywords: ['ai', 'theteam', 'the team', 'claude', 'gemini', 'codex', 'compute', '奇迹小组', '算力桥', '工具'],
  },
];

export const HUD_FILTERS: { key: ShowcaseFilter; en: string; zh: string }[] = [
  { key: 'all', en: 'ALL SHOWCASE', zh: '全部展项' },
  { key: 'research', en: 'OPTICAL RESEARCH', zh: '光热科研方向' },
  { key: 'publications', en: 'PAPERS & PATENTS', zh: '论文与专利 (12+2)' },
  { key: 'life', en: 'LAB OUTINGS', zh: '南北湖与南京日常' },
  { key: 'ai', en: 'THE TEAM AI', zh: '自研科研 AI' },
];
