const express = require("express");
const aiRouter = express.Router();
const dotenv = require('dotenv');
const Resume = require("../models/resume")

const { GoogleGenAI } = require('@google/genai');

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.AI_API });


aiRouter.post('/api/analyze/:resumeId', async (req, res) => {
    try {
        const {resumeId} = req.params;
        const resume = await Resume.findOne({_id:resumeId});
        console.log(resume);
        console.log("AI API Key:", process.env.AI_API ? "Loaded" : "Missing");
        const prompt = `Analyze this resume and respond in JSON format only.
Provide:
1. ATS Score (0-100)
2. 3 strengths (assess relevance, skills, and project detail)
3. 3 improvements (specifically evaluate if project descriptions include tech stack and quantifiable impact)

Resume:
${JSON.stringify(resume)}

Response format:
{
  "ATS Score": 85,
  "strengths": ["...", "...", "..."],
  "improvements": ["...", "...", "..."]
}`;

        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required" });
        }

        // Call Gemini using the modern package syntax
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const analysis = JSON.parse(text);

        res.json({ analysis });

    } catch (error) {
        console.error("Gemini Error:", error);
        res.status(500).json({ error: "Something went wrong with the AI service" });
    }
});

aiRouter.post("/api/ai/improve/:resumeId", async (req, res) => {
    try {
        const { resumeId } = req.params;
        const resume = await Resume.findOne({ _id: resumeId });
        if (!resume) {
            return res.status(404).json({
                message: "Resume not found"
            });
        }
        const prompt = `
            You are an expert ATS Resume Writer and Career Coach.

            Analyze the following resume and improve it.

            Rules:
            
            - Improve the professional summary.
            - For EDUCATION: Complete details including institution, degree, fieldOfStudy, startDate, endDate, and grade/GPA.
            - For EXPERIENCE (Professional Experience): Provide role, company, location, startDate, endDate, detailed bulleted description with strong action verbs (e.g., Engineered, Spearheaded, Architected), relevant technologies list, and quantifiable impact statement with metrics.
            - For PROJECTS: Provide a detailed, ATS-optimized description using strong action verbs, modern technologies array, and quantifiable impact statement.
            - Correct grammar and make formatting ATS friendly.
            - Preserve realistic context without hallucinating non-existent degrees.
            - Return ONLY valid JSON.

            Response format:
            {
              "summary": "Professional summary...",
              "education": [
                {
                  "institution": "University / College",
                  "degree": "Degree",
                  "fieldOfStudy": "Major",
                  "startDate": "Year/Month",
                  "endDate": "Year/Month",
                  "grade": "GPA/Score"
                }
              ],
              "experience": [
                {
                  "role": "Job Title",
                  "company": "Company Name",
                  "location": "City, State or Remote",
                  "startDate": "Start Date",
                  "endDate": "End Date or Present",
                  "description": "Action-oriented responsibilities and achievements...",
                  "technologies": ["React", "Node.js", "Docker"],
                  "impact": "Quantifiable metrics and business results..."
                }
              ],
              "projects": [
                {
                  "title": "Project Title",
                  "description": "Comprehensive technical description highlighting engineering challenges, architecture, and solutions...",
                  "technologies": ["React", "Node.js", "Express", "MongoDB", "Docker"],
                  "impact": "Boosted user retention by 28% and scaled data throughput by 3x",
                  "link": ""
                }
              ],
              "skills": ["JavaScript", "React", "Node.js"]
            }

            Resume:
            ${JSON.stringify(resume, null, 2)}
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const analysis = JSON.parse(text);
        res.json({ analysis });

    } catch (err) {
        console.error("AI Improve Error:", err);
        res.status(500).json({ error: err.message || "Failed to improve resume" });
    }
});

aiRouter.post("/api/ai/enhance-project", async (req, res) => {
    try {
        const { title, description, technologies, impact } = req.body;
        if (!title && !description) {
            return res.status(400).json({ error: "Project title or description is required." });
        }

        const prompt = `
            You are an elite technical resume writer. Enhance the following project entry to make it stand out to top tech recruiters and pass ATS filters.

            Input details:
            - Title: ${title || 'Untitled Project'}
            - Existing Description: ${description || 'None provided'}
            - Existing Technologies: ${Array.isArray(technologies) ? technologies.join(', ') : (technologies || 'None specified')}
            - Existing Impact: ${impact || 'None specified'}

            Provide:
            1. "title": Polished, clear, industry-standard project name.
            2. "description": A high-impact, 2-3 sentence technical description using strong engineering action verbs explaining the architecture, problem solved, and key features.
            3. "technologies": An array of relevant technologies, frameworks, databases, and tools appropriate for this project.
            4. "impact": A quantifiable impact statement highlighting measurable outcomes, performance improvements, user growth, or business results.

            Return ONLY valid JSON with no markdown wrapping:
            {
              "title": "...",
              "description": "...",
              "technologies": ["...", "..."],
              "impact": "..."
            }
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const projectData = JSON.parse(text);
        res.json({ success: true, project: projectData });
    } catch (err) {
        console.error("AI Enhance Project Error:", err);
        res.status(500).json({ error: err.message || "Failed to enhance project with AI" });
    }
});

aiRouter.post("/api/ai/enhance-experience", async (req, res) => {
    try {
        const { role, company, location, startDate, endDate, description, technologies, impact } = req.body;
        if (!role && !company && !description) {
            return res.status(400).json({ error: "Role, company or description is required." });
        }

        const prompt = `
            You are an elite technical resume writer and career coach. Enhance the following professional work experience entry to make it stand out to top tech recruiters and pass ATS filters.

            Input details:
            - Role / Title: ${role || 'Software Engineer'}
            - Company: ${company || 'Technology Company'}
            - Location: ${location || ''}
            - Duration: ${startDate || ''} - ${endDate || 'Present'}
            - Existing Description: ${description || 'None provided'}
            - Existing Technologies: ${Array.isArray(technologies) ? technologies.join(', ') : (technologies || 'None specified')}
            - Existing Impact: ${impact || 'None specified'}

            Provide:
            1. "role": Polished, industry-standard job title.
            2. "company": Polished company name.
            3. "location": Clean location string.
            4. "description": High-impact, action-oriented bullet points starting with strong power verbs (e.g. Architected, Spearheaded, Optimized, Delivered) detailing core contributions and technical scope.
            5. "technologies": An array of relevant technologies, frameworks, libraries, tools, and methodologies utilized in this position.
            6. "impact": A powerful quantifiable impact statement emphasizing metrics, scalability, latency, revenue, or efficiency improvements.

            Return ONLY valid JSON with no markdown wrapping:
            {
              "role": "...",
              "company": "...",
              "location": "...",
              "description": "...",
              "technologies": ["...", "..."],
              "impact": "..."
            }
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const experienceData = JSON.parse(text);
        res.json({ success: true, experience: experienceData });
    } catch (err) {
        console.error("AI Enhance Experience Error:", err);
        res.status(500).json({ error: err.message || "Failed to enhance experience with AI" });
    }
});



aiRouter.use("/api/ai",async (req,res)=>{
    res.send("This is Ai router");
})

module.exports = {aiRouter};