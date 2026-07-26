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
                        2. 3 strengths
                        3. 3 improvements
                    Keep the response under 100 words.
                    Resume:
                    ${JSON.stringify(resume)}`;

        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required" });
        }

        // Call Gemini using the modern package syntax
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Fully compatible stable model
            contents: prompt,
            resume:resume
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

const analysis = JSON.parse(text);


        // Send back the clean text response
        res.json({ analysis });


    } catch (error) {

        console.error("Gemini Error:", error);
        res.status(500).json({ error: "Something went wrong with the AI service" });
    }
});

aiRouter.post("/api/ai/improve/:resumeId",async (req,res)=>{
    try{
         const {resumeId} = req.params;
        const resume = await Resume.findOne({_id:resumeId});
        if (!resume) {
            return res.status(404).json({
            message: "Resume not found"
            });
        }
        const prompt = `
            You are an expert ATS Resume Writer.

            Analyze the following resume and improve it.

            Rules:
            - Improve the professional summary.
            - Rewrite project descriptions using strong action verbs.
            - Improve experience descriptions.
            - Correct grammar.
            - Make the resume ATS friendly.
            - Do not invent fake experience or skills.
            - Keep the meaning the same.
            - Return ONLY valid JSON.

            Response format:
            {
            "summary": "",
            "experience": [],
            "projects": [],
            "skills": []
            }

            Resume:
            ${JSON.stringify(resume, null, 2)}
        `

        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required" });
        }

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Fully compatible stable model
            contents: prompt
        });

        let text = response.text;
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        const analysis = JSON.parse(text);
        res.json({ analysis });

    }
    catch(err){
        console.log("Error : "+err);
    }
})



aiRouter.use("/api/ai",async (req,res)=>{
    res.send("This is Ai router");
})

module.exports = {aiRouter};