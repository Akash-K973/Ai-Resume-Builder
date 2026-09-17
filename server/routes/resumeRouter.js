const express = require('express');

// handle file uploads
const multer = require('multer');
const Resume = require("../models/resume")

//control browser like open browser
const puppeteer = require("puppeteer");
//control files like read and write
const fs = require("fs");

//convert pdf to text 
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');
const { userAuth } = require('../middlewares/Auth');

const app = express();

// store file in ram (temp)
const storage = multer.memoryStorage();

// store file in hard disk
const upload = multer({
    storage
});
const resumeRouter = express.Router();

const { GoogleGenAI } = require('@google/genai');
const dotenv = require("dotenv").config();

const ai = new GoogleGenAI({ apiKey: process.env.AI_API });



resumeRouter.post('/api/resume/parse',upload.single('pdf'),async (req, res) => {
        try {
            //const user = req.user;
            const userId = "6a254b1f3d028746cbd495ea"
            console.log(userId);
            // Check PDF
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    error: 'Please upload a PDF file'
                });
            }
            // Convert Buffer -> Uint8Array
            const pdfData = new Uint8Array(req.file.buffer);
            // prepare PDF (is valid pdf and how many pages)
            const loadingTask = pdfjsLib.getDocument({
                data: pdfData
            });

                                                                

            
            // loaded pdf document
            const pdf = await loadingTask.promise;

            let fullText = '';
            // Read all pages
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                
                const pageText = textContent.items
                    .map(item => item.str)
                    .join(' ');
                    
                fullText += pageText + '\n';
            }
            // Clean Text
            const cleanedText = fullText
                .replace(/\s+/g, ' ')
                .trim();
            // Split Lines
            const lines = fullText
                .split('\n')
                .map(line => line.trim())
                .filter(line => line);
            
            // Extract Name
            let name = '';
            if (lines.length > 0) {
                name = lines[0]
                    .replace(/[^\w\s]/gi, '')
                    .trim();
                name = name
                    .split(' ')
                    .slice(0, 3)
                    .join(' ');
            }
            // Extract Email
            const emailMatch = cleanedText.match(
                /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
            );
            const email = emailMatch
                ? emailMatch[0]
                : '';
            const phoneMatch = cleanedText.match(
                /(\+91[\s-]?)?[6-9]\d{9}/
            );
            const phone = phoneMatch
                ? phoneMatch[0]
                : '';
                console.log(phoneMatch)
            // Skills Keywords
            const skillKeywords = [
                'JavaScript',
                'React',
                'Node.js',
                'Express',
                'MongoDB',
                'HTML',
                'CSS',
                'Tailwind',
                'Java',
                'Python',
                'SQL',
                'Git',
                'C++',
                'TypeScript',
                'Next.js',
                'Firebase',
                'AWS'
            ];
            // Extract Skills
            const skills = skillKeywords.filter(skill =>
                cleanedText
                    .toLowerCase()
                    .includes(skill.toLowerCase())
            );
            // Extract Education
            const education = [];
            if (cleanedText.toLowerCase().includes('bachelor')) {
                education.push({
                    degree: 'Bachelor Degree'
                });
            }
            if (cleanedText.toLowerCase().includes('master')) {
                education.push({
                    degree: 'Master Degree'
                });
            }
            // Extract Experience
            const experience = [];
            if (cleanedText.toLowerCase().includes('intern')) {
                experience.push({
                    role: 'Intern'
                });
            }
            // Extract Projects
            const projects = [];
            const projectKeywords = [
                'resume builder',
                'portfolio',
                'chat app',
                'ecommerce',
                'blog',
                'dashboard',
                'devconnector'
            ];
            projectKeywords.forEach(keyword => {
                if (cleanedText.toLowerCase().includes(keyword.toLowerCase())) {
                    const matchedTitle = keyword.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                    const relevantTech = skills.length > 0 ? skills.slice(0, 4) : ['JavaScript', 'React', 'Node.js'];
                    projects.push({
                        title: matchedTitle,
                        description: `Architected and developed a full-stack ${keyword} application featuring reactive UI components, robust REST API endpoints, and clean data modeling.`,
                        technologies: relevantTech,
                        impact: `Improved page render times by 35% and supported seamless multi-user interactivity.`,
                        link: ''
                    });
                }
            });
            // Final Resume JSON
            const resumeData = {
                userId: userId,
                title: 'Resume',
                personalInfo: {
                    name,
                    email,
                    phone
                },
                education,
                experience,
                skills,
                projects,
                template: 'modern',
            };
            // Send Response
            // Save to MongoDB
const newResume = await Resume.create(resumeData);
// Send Response
res.json({
    success: true,
    data: newResume
});
        } catch (error) {
            console.log(error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
);

resumeRouter.get('/api/resume/all',userAuth,async (req,res)=>{
    try{
        res.send("Success!")
        const userId = req.user._id;
        const resumes = await Resume.find({
            userId : userId,
        })
        console.log(resumes);
    }
    catch(error){
        console.log(error);
    }
});

resumeRouter.put("/api/resume/update", userAuth, async (req, res) => {
    try {
        const { resumeId, ...updateData } = req.body;

        const resume = await Resume.findById(resumeId);

        if (!resume) {
            return res.status(404).send("Resume not found");
        }

        Object.assign(resume, updateData);

        await resume.save();

        res.status(200).json(resume);

    } catch (error) {
        console.log(error);
        res.status(500).send(error.message);
    }
});

resumeRouter.delete("/api/resume/:id",async(req,res)=>{
    try{
        const resumeId = req.params.id;
        const resume = Resume.findByIdAndDelete(resumeId);
        if(!resume){
            res.status(200).json({
                message:"Resume Not Found"
            });
        }
        res.send("Resume Deleted successfull");
    }
    catch(err){
        console.log("Error : "+err);
    }
})

resumeRouter.post("/api/resume/:id/duplicate",async(req,res)=>{
    try{
        const _id = req.params.id;
        const resume = await Resume.findById(_id);
        if(!resume){
            res.status(404).json({
                message:"Resume Not found!"
            })
        }
        const data = resume.toObject();
        delete data._id;
        data.title = (data.title || "Resume") + " Copy";
        const newResume = await Resume.create(data);
        res.json({
            status:"Success",
            data:newResume,
            message:"Resume Copied!"
        })

    }
    catch(err){
        console.log("Error : "+err);
    }
})


resumeRouter.put("/api/resume/:id/template",async(req,res)=>{
    try{
        const _id = req.params.id;
        const resume = await Resume.findById(_id);
        if(!resume){
            res.status(404).json({
                message:"Resume not found!"
            })
        }
        const allowedTemplates = [
            "modern",
            "classic",
            "minimal",
            "professional"
            ];

        
        const {template} = req.body;
        if (!allowedTemplates.includes(template)) {
            return res.status(400).json({
                message: "Invalid template"
            });
        }
        resume.template=template;
        await resume.save();
        res.json({
            status:"Success",
            resume:resume,
            message:"resume template changed!"
        })
    }
    catch(err){
        console.log("Error : "+err);
    }
})



resumeRouter.post("/api/generate-resume",async (req,res)=>{
        try {
        const {_id} = req.body;

        const  userData = await Resume.findById(_id);

        console.log(userData);


        const prompt = `
You are an expert resume writer.

Create a modern ATS-friendly resume using the following information.

Return ONLY complete HTML.
Do NOT wrap it in markdown.
Do NOT use \`\`\`html.

Requirements:
- A4 size
- White background
- Professional design
- Blue headings
- Use inline CSS only
- Add sections only if data exists
- Proper spacing
- Attractive but ATS-friendly
- For PROJECTS: Highlight each project with its title and link (if present), render technologies used as stylish modern pill badges (e.g. background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 9999px; font-size: 11px; display: inline-block; margin: 2px;), render detailed action-oriented descriptions, and emphasize quantifiable impact with a distinct callout or bold bullet (e.g. "Impact & Key Metrics: ...").

User Data:
${JSON.stringify(userData, null, 2)}`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt
        });


        let html = response.text;

    

        const browser = await puppeteer.launch({
            headless: true
        });

        const page = await browser.newPage();

        await page.setContent(html, {
            waitUntil: "networkidle0"
        });

        const pdf = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "20px",
                bottom: "20px",
                left: "20px",
                right: "20px"
            }
        });

        await browser.close();

        fs.writeFileSync("resume.pdf", pdf);

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": "attachment; filename=resume.pdf"
        });

        res.send(pdf); 
        
    }
    catch(err){
        console.log("Error : "+err);
    }
})

resumeRouter.get("/api/resume/:id/preview",async (req,res)=>{
    try{
        const resume = await Resume.findById(req.params.id);

if (!resume) {
    return res.status(404).json({
        message: "Resume not found"
    });
}

const prompt = `
You are an expert resume writer.

Create a modern ATS-friendly resume using the following information.

Return ONLY complete HTML.
Do NOT wrap it in markdown.
Do NOT use \`\`\`html.

Requirements:
- A4 size
- White background
- Professional design
- Blue headings
- Use inline CSS only
- Add sections only if data exists
- Proper spacing
- Attractive but ATS-friendly
- For PROJECTS: Highlight each project with its title and link (if present), render technologies used as stylish modern pill badges (e.g. background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 9999px; font-size: 11px; display: inline-block; margin: 2px;), render detailed action-oriented descriptions, and emphasize quantifiable impact with a distinct callout or bold bullet (e.g. "Impact & Key Metrics: ...").

User Data:
${JSON.stringify(resume, null, 2)}`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt
        });


        let html = response.text;
        html = html
    .replace(/```html/g, "")
    .replace(/```/g, "")
    .trim();

   res.setHeader("Content-Type", "text/html");
   res.send(html);


    }
    catch(err){
        console.log("Error :"+err);
    }
})

module.exports = {resumeRouter}