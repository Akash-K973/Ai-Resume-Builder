const { generateJsonFromGemini, GeminiServiceError } = require('./geminiClient');

const round1 = (num) => Math.round(num * 10) / 10;
const clamp = (num, min, max) => Math.min(max, Math.max(min, num));

const SKILL_ALIASES = {
  javascript: ['js', 'ecmascript', 'es6'],
  typescript: ['ts'],
  'node.js': ['nodejs', 'node'],
  'react.js': ['react', 'reactjs'],
  react: ['reactjs', 'react.js'],
  'next.js': ['nextjs', 'next'],
  mongodb: ['mongo'],
  postgresql: ['postgres', 'psql'],
  kubernetes: ['k8s'],
  'c++': ['cpp'],
  'c#': ['csharp'],
  python: ['py'],
  aws: ['amazon web services'],
  gcp: ['google cloud', 'google cloud platform'],
  'ci/cd': ['cicd', 'github actions', 'jenkins', 'gitlab ci'],
  html: ['html5'],
  css: ['css3'],
  tailwind: ['tailwindcss', 'tailwind css'],
  express: ['expressjs', 'express.js'],
  rest: ['restful', 'rest api', 'rest apis'],
  graphql: ['gql'],
  sql: ['mysql', 'postgresql', 'sqlite', 'mssql', 'rdbms']
};

/**
 * Checks whether a skill or its known aliases or quoted evidence appear in the resume text.
 */
function hasTextualEvidence(skillName, evidence, resumeTextLower) {
  if (!resumeTextLower) return false;
  const cleanSkill = String(skillName || '').trim().toLowerCase();
  if (!cleanSkill) return false;

  const candidates = [cleanSkill];
  if (SKILL_ALIASES[cleanSkill]) {
    candidates.push(...SKILL_ALIASES[cleanSkill]);
  }
  for (const [canonical, aliases] of Object.entries(SKILL_ALIASES)) {
    if (aliases.includes(cleanSkill)) {
      candidates.push(canonical, ...aliases);
    }
  }

  for (const term of candidates) {
    if (term.length >= 2 && resumeTextLower.includes(term)) {
      return true;
    }
  }

  // Fallback: check meaningful words from the cited evidence snippet
  const evidenceWords = String(evidence || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w.length >= 4);

  if (evidenceWords.length > 0) {
    const hits = evidenceWords.filter((w) => resumeTextLower.includes(w));
    if (hits.length >= Math.min(2, evidenceWords.length)) {
      return true;
    }
  }

  return false;
}

function asString(val, fallback = '') {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  return fallback;
}

function asStringArray(val) {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => asString(item))
    .filter(Boolean);
}

function asNumber(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Validates raw Gemini extraction and computes deterministic evidence-based scores.
 */
function validateAndScoreJobMatch(rawAi, resumeText, jobDescription) {
  if (!rawAi || typeof rawAi !== 'object' || Array.isArray(rawAi)) {
    throw new GeminiServiceError('AI returned an invalid comparison object.', 502);
  }

  const resumeLower = String(resumeText || '').toLowerCase();

  // 1. Validate and cross-check skills against resume text
  const rawMatching = Array.isArray(rawAi.matchingSkills) ? rawAi.matchingSkills : [];
  const rawMissing = Array.isArray(rawAi.missingSkills) ? rawAi.missingSkills : [];
  const rawVerification = Array.isArray(rawAi.needsVerification) ? rawAi.needsVerification : [];

  const seenSkills = new Set();
  const matchingSkills = [];
  const missingSkills = [];
  const needsVerification = [];

  for (const item of rawMatching) {
    const skill = asString(item?.skill || item);
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seenSkills.has(key)) continue;

    const evidence = asString(item?.evidence);
    const importance = ['required', 'preferred'].includes(asString(item?.importance).toLowerCase())
      ? asString(item.importance).toLowerCase()
      : 'required';
    const category = asString(item?.category, 'Technical');

    // Enforce anti-hallucination guard: matching skills must have textual support
    if (evidence && hasTextualEvidence(skill, evidence, resumeLower)) {
      seenSkills.add(key);
      matchingSkills.push({ skill, category, importance, evidence });
    } else if (hasTextualEvidence(skill, '', resumeLower)) {
      seenSkills.add(key);
      matchingSkills.push({
        skill,
        category,
        importance,
        evidence: evidence || `Mentioned in resume text ("${skill}").`
      });
    } else {
      seenSkills.add(key);
      needsVerification.push({
        requirement: skill,
        category,
        reason: 'Listed as matched by AI, but exact textual evidence in the resume is unclear or indirect.',
        resumeEvidence: evidence || 'No direct mention found in extracted PDF text.',
        jdContext: 'Verify candidate proficiency directly during screening.'
      });
    }
  }

  for (const item of rawVerification) {
    const requirement = asString(item?.requirement || item?.skill || item);
    if (!requirement) continue;
    const key = requirement.toLowerCase();
    if (seenSkills.has(key)) continue;
    seenSkills.add(key);

    needsVerification.push({
      requirement,
      category: asString(item?.category, 'Technical'),
      reason: asString(
        item?.reason,
        'Mentioned or partially implied in the resume without sufficient depth or production context.'
      ),
      resumeEvidence: asString(item?.resumeEvidence, 'Partial or indirect reference in resume.'),
      jdContext: asString(item?.jdContext, 'Specified in job description.')
    });
  }

  for (const item of rawMissing) {
    const skill = asString(item?.skill || item);
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seenSkills.has(key)) continue;
    seenSkills.add(key);

    const importance = ['required', 'preferred'].includes(asString(item?.importance).toLowerCase())
      ? asString(item.importance).toLowerCase()
      : 'required';

    missingSkills.push({
      skill,
      category: asString(item?.category, 'Technical'),
      importance,
      jdContext: asString(item?.jdContext, 'Listed in job description requirements.')
    });
  }

  // 2. Validate Experience Analysis
  const rawExp = rawAi.experienceAnalysis && typeof rawAi.experienceAnalysis === 'object' ? rawAi.experienceAnalysis : {};
  const yearsRequired = Math.max(0, asNumber(rawExp.yearsRequired, 0));
  const yearsEvidenced = Math.max(0, asNumber(rawExp.yearsEvidenced, 0));
  const relevantRoles = (Array.isArray(rawExp.relevantRoles) ? rawExp.relevantRoles : [])
    .map((r) => ({
      role: asString(r?.role, 'Role'),
      company: asString(r?.company),
      duration: asString(r?.duration),
      relevance: ['high', 'medium', 'low'].includes(asString(r?.relevance).toLowerCase())
        ? asString(r.relevance).toLowerCase()
        : 'medium',
      alignmentReason: asString(r?.alignmentReason)
    }))
    .filter((r) => r.role || r.alignmentReason);

  const experienceGaps = asStringArray(rawExp.gaps);
  const responsibilityMatchRatio = clamp(asNumber(rawExp.responsibilityMatchRatio, relevantRoles.length > 0 ? 0.65 : 0.2), 0, 1);

  const experienceAnalysis = {
    summary: asString(rawExp.summary, 'Experience evaluated against job requirements.'),
    yearsRequired,
    yearsEvidenced,
    roleAlignment: asString(rawExp.roleAlignment, relevantRoles.length > 0 ? 'Partial to Strong Alignment' : 'Limited Direct Alignment'),
    relevantRoles,
    gaps: experienceGaps,
    explanation: asString(rawExp.explanation, '')
  };

  // 3. Validate Project Relevance
  const rawProj = rawAi.projectRelevance && typeof rawAi.projectRelevance === 'object' ? rawAi.projectRelevance : {};
  const relevantProjects = (Array.isArray(rawProj.relevantProjects) ? rawProj.relevantProjects : [])
    .map((p) => ({
      title: asString(p?.title, 'Project'),
      relevanceLevel: ['high', 'medium', 'low'].includes(asString(p?.relevanceLevel).toLowerCase())
        ? asString(p.relevanceLevel).toLowerCase()
        : 'medium',
      matchedTechnologies: asStringArray(p?.matchedTechnologies),
      explanation: asString(p?.explanation),
      supportingEvidence: asString(p?.supportingEvidence)
    }))
    .filter((p) => p.title && (p.explanation || p.matchedTechnologies.length > 0));

  const projectRelevance = {
    summary: asString(rawProj.summary, 'Projects evaluated for technical stack and problem-domain alignment.'),
    relevantProjects,
    gaps: asStringArray(rawProj.gaps)
  };

  // 4. Validate Education Analysis
  const rawEdu = rawAi.educationAnalysis && typeof rawAi.educationAnalysis === 'object' ? rawAi.educationAnalysis : {};
  const validMatchStatuses = ['exact_match', 'exceeds', 'related_field', 'partial_match', 'not_specified_in_jd', 'missing'];
  const matchStatus = validMatchStatuses.includes(asString(rawEdu.matchStatus).toLowerCase())
    ? asString(rawEdu.matchStatus).toLowerCase()
    : 'partial_match';

  const educationAnalysis = {
    summary: asString(rawEdu.summary, 'Education credentials compared with job qualification requirements.'),
    requiredQualification: asString(rawEdu.requiredQualification, 'Not explicitly specified'),
    candidateQualification: asString(rawEdu.candidateQualification, 'Not explicitly detected'),
    matchStatus,
    explanation: asString(rawEdu.explanation, '')
  };

  // 5. Validate Keyword & Preferred Qualifications Analysis
  const rawKw = rawAi.keywordAnalysis && typeof rawAi.keywordAnalysis === 'object' ? rawAi.keywordAnalysis : {};
  const matchedKeywords = asStringArray(rawKw.matchedKeywords);
  const missingKeywords = asStringArray(rawKw.missingKeywords);
  const preferredMatched = asStringArray(rawKw.preferredMatched);
  const preferredMissing = asStringArray(rawKw.preferredMissing);
  const totalKw = matchedKeywords.length + missingKeywords.length;
  const keywordMatchRate = totalKw > 0 ? Math.round((matchedKeywords.length / totalKw) * 100) : 0;

  const keywordAnalysis = {
    matchedKeywords,
    missingKeywords,
    preferredMatched,
    preferredMissing,
    matchRate: keywordMatchRate
  };

  // 6. Validate Improvement Suggestions
  const rawImprovements = Array.isArray(rawAi.improvementSuggestions) ? rawAi.improvementSuggestions : [];
  const improvementSuggestions = rawImprovements
    .map((item) => {
      if (typeof item === 'string') {
        return {
          priority: 'medium',
          area: 'Resume',
          title: 'Resume Improvement',
          description: item.trim(),
          actionableStep: item.trim()
        };
      }
      return {
        priority: ['high', 'medium', 'low'].includes(asString(item?.priority).toLowerCase())
          ? asString(item.priority).toLowerCase()
          : 'medium',
        area: asString(item?.area, 'General'),
        title: asString(item?.title, 'Recommendation'),
        description: asString(item?.description),
        actionableStep: asString(item?.actionableStep || item?.description)
      };
    })
    .filter((item) => item.description);

  // =========================================================================
  // 7. DETERMINISTIC EVIDENCE-BASED SCORING (40% + 20% + 20% + 10% + 10%)
  // =========================================================================

  // A. Technical Skills (Weight: 40%)
  // Required skills weight 1.0, preferred skills weight 0.5
  // Matched = 1.0x credit, Needs Verification (technical) = 0.4x credit, Missing = 0x credit
  const techMatched = matchingSkills.filter((s) => !/soft|communication|leadership/i.test(s.category));
  const techVerify = needsVerification.filter((s) => !/soft|communication|leadership|experience/i.test(s.category));
  const techMissing = missingSkills.filter((s) => !/soft|communication|leadership/i.test(s.category));

  let totalSkillWeight = 0;
  let earnedSkillWeight = 0;

  for (const s of techMatched) {
    const w = s.importance === 'preferred' ? 0.5 : 1.0;
    totalSkillWeight += w;
    earnedSkillWeight += w;
  }
  for (const s of techVerify) {
    const w = 1.0;
    totalSkillWeight += w;
    earnedSkillWeight += 0.4;
  }
  for (const s of techMissing) {
    const w = s.importance === 'preferred' ? 0.5 : 1.0;
    totalSkillWeight += w;
  }

  const techScore = totalSkillWeight > 0
    ? clamp(Math.round((earnedSkillWeight / totalSkillWeight) * 100), 0, 100)
    : clamp(keywordMatchRate || 50, 0, 100);
  const techWeighted = round1((techScore / 100) * 40);
  const techFormula = totalSkillWeight > 0
    ? `(${round1(earnedSkillWeight)} earned skill credits / ${round1(totalSkillWeight)} weighted JD skills) × 40% = ${techWeighted}/40`
    : `Keyword fallback (${techScore}%) × 40% = ${techWeighted}/40`;
  const techExplanation = `${techMatched.length} matched (1.0x), ${techVerify.length} needing verification (0.4x partial), and ${techMissing.length} missing (0x).`;

  // B. Experience (Weight: 20%)
  // Sub-components: Years/duration (40%), Role alignment (35%), Responsibility overlap (25%)
  let yearsSubScore = 0;
  if (yearsRequired === 0) {
    yearsSubScore = yearsEvidenced > 0 ? 40 : (relevantRoles.length > 0 ? 35 : 22);
  } else if (yearsEvidenced >= yearsRequired) {
    yearsSubScore = 40;
  } else {
    yearsSubScore = Math.round((yearsEvidenced / yearsRequired) * 40);
  }

  const roleQualityMap = { high: 1.0, medium: 0.7, low: 0.4 };
  const roleBest = relevantRoles.reduce((best, r) => Math.max(best, roleQualityMap[r.relevance] || 0.5), 0);
  const roleSubScore = relevantRoles.length > 0
    ? Math.round((roleBest * 0.75 + Math.min(1, relevantRoles.length / 2) * 0.25) * 35)
    : 0;

  const respSubScore = Math.round(responsibilityMatchRatio * 25);
  const expScore = clamp(yearsSubScore + roleSubScore + respSubScore, 0, 100);
  const expWeighted = round1((expScore / 100) * 20);
  const expFormula = `(Years ${yearsSubScore}/40 + Role Fit ${roleSubScore}/35 + Responsibility ${respSubScore}/25 = ${expScore}%) × 20% = ${expWeighted}/20`;
  const expExplanation = yearsRequired > 0
    ? `Candidate evidences ~${yearsEvidenced} yr(s) vs ${yearsRequired} yr(s) required across ${relevantRoles.length} relevant role(s).`
    : `Evaluated across ${relevantRoles.length} relevant role(s) and responsibility overlap (${Math.round(responsibilityMatchRatio * 100)}%).`;

  // C. Projects (Weight: 20%)
  const projQualityMap = { high: 90, medium: 65, low: 40 };
  let projScore = 0;
  if (relevantProjects.length > 0) {
    const avgQuality = relevantProjects.reduce((sum, p) => sum + (projQualityMap[p.relevanceLevel] || 60), 0) / relevantProjects.length;
    const countBonus = relevantProjects.length >= 2 ? 10 : 0;
    projScore = clamp(Math.round(avgQuality + countBonus), 0, 100);
  }
  const projWeighted = round1((projScore / 100) * 20);
  const projFormula = relevantProjects.length > 0
    ? `(Avg project alignment + portfolio depth = ${projScore}%) × 20% = ${projWeighted}/20`
    : `No relevant JD-aligned projects evidenced (0%) × 20% = 0/20`;
  const projExplanation = relevantProjects.length > 0
    ? `${relevantProjects.length} relevant project(s) identified supporting JD stack and requirements.`
    : 'No projects directly demonstrating the target job requirements were found in the resume.';

  // D. Education (Weight: 10%)
  const eduScoreMap = {
    exact_match: 100,
    exceeds: 100,
    related_field: 75,
    partial_match: 55,
    not_specified_in_jd: educationAnalysis.candidateQualification && !/not explicitly/i.test(educationAnalysis.candidateQualification) ? 90 : 60,
    missing: 15
  };
  const eduScore = eduScoreMap[matchStatus] ?? 55;
  const eduWeighted = round1((eduScore / 100) * 10);
  const eduFormula = `Qualification status "${matchStatus.replace(/_/g, ' ')}" (${eduScore}%) × 10% = ${eduWeighted}/10`;
  const eduExplanation = educationAnalysis.explanation || educationAnalysis.summary;

  // E. Other Requirements (Weight: 10%)
  // 60% keyword coverage + 40% preferred qualifications / other checks
  const totalPreferred = preferredMatched.length + preferredMissing.length;
  const preferredRate = totalPreferred > 0
    ? Math.round((preferredMatched.length / totalPreferred) * 100)
    : keywordMatchRate;
  const otherScore = clamp(Math.round(keywordMatchRate * 0.6 + preferredRate * 0.4), 0, 100);
  const otherWeighted = round1((otherScore / 100) * 10);
  const otherFormula = `(Keyword Rate ${keywordMatchRate}% × 0.6 + Preferred/Other ${preferredRate}% × 0.4 = ${otherScore}%) × 10% = ${otherWeighted}/10`;
  const otherExplanation = `${matchedKeywords.length}/${totalKw || 0} JD keywords matched; ${preferredMatched.length}/${totalPreferred || 0} preferred qualifications evidenced.`;

  const totalWeightedScore = round1(techWeighted + expWeighted + projWeighted + eduWeighted + otherWeighted);
  const overallMatchScore = clamp(Math.round(totalWeightedScore), 0, 100);

  return {
    jobTitle: asString(rawAi.detectedJobTitle, 'Target Role'),
    companyName: asString(rawAi.detectedCompanyName, ''),
    overallMatchScore,
    scoreCalculation: {
      methodology: 'Evidence-Based Weighted Rubric (No Arbitrary AI Scoring)',
      formula: 'Overall Score = Technical Skills (40%) + Experience (20%) + Projects (20%) + Education (10%) + Other Requirements (10%)',
      totalWeightedScore,
      breakdown: [
        `Technical Skills (40%): ${techFormula}`,
        `Experience (20%): ${expFormula}`,
        `Projects (20%): ${projFormula}`,
        `Education (10%): ${eduFormula}`,
        `Other Requirements (10%): ${otherFormula}`
      ]
    },
    categoryScores: {
      technicalSkills: {
        score: techScore,
        weight: 40,
        weightedScore: techWeighted,
        formula: techFormula,
        explanation: techExplanation
      },
      experience: {
        score: expScore,
        weight: 20,
        weightedScore: expWeighted,
        formula: expFormula,
        explanation: expExplanation
      },
      projects: {
        score: projScore,
        weight: 20,
        weightedScore: projWeighted,
        formula: projFormula,
        explanation: projExplanation
      },
      education: {
        score: eduScore,
        weight: 10,
        weightedScore: eduWeighted,
        formula: eduFormula,
        explanation: eduExplanation
      },
      otherRequirements: {
        score: otherScore,
        weight: 10,
        weightedScore: otherWeighted,
        formula: otherFormula,
        explanation: otherExplanation
      }
    },
    matchingSkills,
    missingSkills,
    needsVerification,
    experienceAnalysis,
    projectRelevance,
    educationAnalysis,
    keywordAnalysis,
    improvementSuggestions
  };
}

/**
 * Runs Gemini extraction + deterministic evidence-based scoring for Resume vs JD.
 */
async function analyzeResumeVsJob({ resumeText, jobDescription, jobTitle = '', companyName = '' }) {
  const prompt = `
You are an objective, evidence-strict Technical Recruiter and ATS Auditor.
Compare the candidate's RESUME against the JOB DESCRIPTION (JD).

CRITICAL RULES:
1. NEVER assume or infer that the candidate possesses a skill, tool, degree, or year of experience that is NOT explicitly supported by the resume text.
2. Every item in "matchingSkills" MUST quote or cite exact evidence from the resume text.
3. Strictly distinguish between:
   - "matchingSkills": Explicitly evidenced in the resume.
   - "missingSkills": Required or preferred in the JD, with NO evidence in the resume.
   - "needsVerification": Partial/ambiguous evidence (e.g., mentioned only in a list without depth, indirect equivalent like Docker when Kubernetes is asked, or missing years/version/production context).
4. Extract factual sub-metrics for experience, projects, education, and keywords so the backend can calculate weighted scores deterministically.
5. Return ONLY valid JSON matching the exact schema below.

${jobTitle ? `User-specified Target Role: ${jobTitle}` : ''}
${companyName ? `User-specified Company: ${companyName}` : ''}

RESUME TEXT:
"""
${resumeText.slice(0, 18000)}
"""

JOB DESCRIPTION:
"""
${jobDescription.slice(0, 12000)}
"""

Return ONLY valid JSON with this structure:
{
  "detectedJobTitle": "Extracted role title from JD or user input",
  "detectedCompanyName": "Extracted company name or empty string",
  "matchingSkills": [
    {
      "skill": "React",
      "category": "Frontend | Backend | Database | Cloud/DevOps | Language | Tool | Domain",
      "importance": "required | preferred",
      "evidence": "Exact quote or section reference from resume"
    }
  ],
  "missingSkills": [
    {
      "skill": "Docker",
      "category": "Cloud/DevOps",
      "importance": "required | preferred",
      "jdContext": "Where/how the JD asks for this skill"
    }
  ],
  "needsVerification": [
    {
      "requirement": "Production Kubernetes orchestration (3+ years)",
      "category": "Cloud/DevOps",
      "reason": "Resume lists Kubernetes in skills section, but no work experience or project describes Kubernetes usage or duration.",
      "resumeEvidence": "Skills: Kubernetes",
      "jdContext": "3+ years managing production Kubernetes clusters"
    }
  ],
  "experienceAnalysis": {
    "summary": "2-3 sentence objective assessment of how candidate's work history aligns with JD.",
    "yearsRequired": 2,
    "yearsEvidenced": 1.5,
    "roleAlignment": "Strong | Moderate | Partial | Low",
    "responsibilityMatchRatio": 0.7,
    "relevantRoles": [
      {
        "role": "Role Title from Resume",
        "company": "Company from Resume",
        "duration": "Dates from Resume",
        "relevance": "high | medium | low",
        "alignmentReason": "Specific overlap with JD duties"
      }
    ],
    "gaps": ["Specific experience gap backed by JD vs Resume"],
    "explanation": "Concise reasoning for experience assessment"
  },
  "projectRelevance": {
    "summary": "2-3 sentence assessment of how candidate's projects support the JD.",
    "relevantProjects": [
      {
        "title": "Exact Project Title from Resume",
        "relevanceLevel": "high | medium | low",
        "matchedTechnologies": ["React", "Node.js"],
        "explanation": "How this project supports specific JD requirements",
        "supportingEvidence": "Quote or detail from the resume project section"
      }
    ],
    "gaps": ["Project/architecture areas in JD not shown in resume projects"]
  },
  "educationAnalysis": {
    "summary": "Comparison of candidate education vs JD requirement.",
    "requiredQualification": "What the JD requires (or 'Not specified')",
    "candidateQualification": "Exact degree/field/institution from resume",
    "matchStatus": "exact_match | exceeds | related_field | partial_match | not_specified_in_jd | missing",
    "explanation": "Clear explanation of education match"
  },
  "keywordAnalysis": {
    "matchedKeywords": ["REST APIs", "Agile", "MongoDB"],
    "missingKeywords": ["CI/CD", "Unit Testing"],
    "preferredMatched": ["TypeScript"],
    "preferredMissing": ["GraphQL"]
  },
  "improvementSuggestions": [
    {
      "priority": "high | medium | low",
      "area": "Skills | Experience | Projects | Keywords | Summary",
      "title": "Short recommendation title",
      "description": "Why this matters for this specific JD",
      "actionableStep": "Concrete next step without fabricating skills"
    }
  ]
}
`;

  const rawAi = await generateJsonFromGemini(prompt, { temperature: 0.15 });
  const validated = validateAndScoreJobMatch(rawAi, resumeText, jobDescription);

  if (jobTitle && jobTitle.trim()) {
    validated.jobTitle = jobTitle.trim();
  }
  if (companyName && companyName.trim()) {
    validated.companyName = companyName.trim();
  }

  return validated;
}

/**
 * Generates truthful, reviewable resume improvements tailored to the target JD.
 */
async function generateResumeImprovements({ resumeText, jobDescription, matchRecord }) {
  const missingList = (matchRecord.missingSkills || []).map((s) => s.skill).join(', ');
  const verifyList = (matchRecord.needsVerification || []).map((s) => s.requirement).join(', ');
  const missingKeywords = (matchRecord.keywordAnalysis?.missingKeywords || []).join(', ');

  const prompt = `
You are an ethical, expert Technical Resume Coach.
Help the candidate tailor their existing resume for the target Job Description.

STRICT INTEGRITY RULES:
1. NEVER fabricate experience, job titles, employers, degrees, certifications, or skills the candidate does not have.
2. When improving bullet points, quote the REAL weak line/bullet from the resume ("original") and rewrite it ("improved") using stronger action verbs, clearer technical framing, and relevant keywords ONLY if truthful to what the candidate actually built/did. If a metric is missing, use a placeholder like "[X%]" or "[N users]" instead of inventing fake numbers!
3. For missing skills, suggest GENUINE ways to demonstrate or build them (e.g., extending an existing project, highlighting transferable foundational work honestly, or building a targeted mini-project) — NEVER tell the user to falsely claim a skill they lack.
4. Return ONLY valid JSON.

RESUME TEXT:
"""
${resumeText.slice(0, 18000)}
"""

JOB DESCRIPTION:
"""
${jobDescription.slice(0, 10000)}
"""

IDENTIFIED GAPS:
- Missing Skills: ${missingList || 'None'}
- Needs Verification: ${verifyList || 'None'}
- Missing Keywords: ${missingKeywords || 'None'}

Return ONLY valid JSON:
{
  "summarySuggestion": {
    "original": "Current summary/objective from resume (or 'No dedicated summary section found')",
    "improved": "Truthful, job-tailored professional summary grounded ONLY in candidate's actual skills and projects",
    "rationale": "Why this framing aligns better with the target role"
  },
  "bulletImprovements": [
    {
      "id": "bullet-1",
      "section": "Experience | Projects",
      "original": "Exact weak bullet or sentence from the resume",
      "issue": "Why this bullet is weak (e.g., passive voice, missing technical stack or measurable outcome)",
      "improved": "Stronger, ATS-friendly description grounded in the candidate's real work (use [metric] placeholder if unquantified)",
      "keywordsAdded": ["REST API", "MongoDB"]
    }
  ],
  "keywordRecommendations": [
    {
      "id": "kw-1",
      "keyword": "Keyword from JD that truthfully applies or relates to candidate's work",
      "whereToAdd": "Exact resume section (e.g., Skills, Project: Resume Builder)",
      "reason": "How it helps ATS matching truthfully"
    }
  ],
  "missingSkillStrategies": [
    {
      "id": "gap-1",
      "missingSkill": "Missing skill name",
      "honestSuggestion": "How to genuinely address this gap (e.g., build/add a small feature to an existing project, or frame adjacent experience honestly)",
      "existingContext": "Related project or skill in the resume to build upon (or 'New portfolio project recommended')"
    }
  ]
}
`;

  const raw = await generateJsonFromGemini(prompt, { temperature: 0.25 });

  if (!raw || typeof raw !== 'object') {
    throw new GeminiServiceError('AI returned invalid resume improvement suggestions.', 502);
  }

  const summarySuggestion = {
    original: asString(raw.summarySuggestion?.original, 'No existing professional summary detected.'),
    improved: asString(raw.summarySuggestion?.improved),
    rationale: asString(raw.summarySuggestion?.rationale)
  };

  const bulletImprovements = (Array.isArray(raw.bulletImprovements) ? raw.bulletImprovements : [])
    .map((b, idx) => ({
      id: asString(b?.id, `bullet-${idx + 1}`),
      section: asString(b?.section, 'Experience / Projects'),
      original: asString(b?.original),
      issue: asString(b?.issue, 'Can be strengthened with action verbs and clearer technical impact.'),
      improved: asString(b?.improved),
      keywordsAdded: asStringArray(b?.keywordsAdded)
    }))
    .filter((b) => b.original && b.improved);

  const keywordRecommendations = (Array.isArray(raw.keywordRecommendations) ? raw.keywordRecommendations : [])
    .map((k, idx) => ({
      id: asString(k?.id, `kw-${idx + 1}`),
      keyword: asString(k?.keyword),
      whereToAdd: asString(k?.whereToAdd, 'Skills / Projects'),
      reason: asString(k?.reason)
    }))
    .filter((k) => k.keyword);

  const missingSkillStrategies = (Array.isArray(raw.missingSkillStrategies) ? raw.missingSkillStrategies : [])
    .map((m, idx) => ({
      id: asString(m?.id, `gap-${idx + 1}`),
      missingSkill: asString(m?.missingSkill),
      honestSuggestion: asString(m?.honestSuggestion),
      existingContext: asString(m?.existingContext, 'General portfolio')
    }))
    .filter((m) => m.missingSkill && m.honestSuggestion);

  return {
    generatedAt: new Date(),
    summarySuggestion,
    bulletImprovements,
    keywordRecommendations,
    missingSkillStrategies,
    appliedIds: []
  };
}

module.exports = {
  analyzeResumeVsJob,
  generateResumeImprovements,
  validateAndScoreJobMatch
};
