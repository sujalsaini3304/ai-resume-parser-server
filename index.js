import express from "express";
import { config } from "dotenv";
import OpenAI from "openai";
import { extractStructuredText } from "./helperFunction.js";
import multer from "multer";

// const express = require("express");
// require("dotenv").config({
//   path:".env"
// });
// const OpenAI = require("openai");
// const { extractStructuredText } = require("./helperFunction.js");
// const multer = require("multer");

const app = express();
config({ path: ".env" });
const PORT = process.env.PORT;
const upload = multer({ storage: multer.memoryStorage() });

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// -------- Resume Parser Function --------
const parseResume = async (text) => {
  const response = await client.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: 
        `
      You are an advanced Resume Parsing, ATS Evaluation, and Job-Match AI.
      Your tasks:
      1. Parse the resume text provided by the user.
      2. Extract all required fields strictly in the defined JSON structure.
      3. If a job description is provided, compare the resume with the job requirements.
      4. Compute:
        - ATS Score (0–100)
        - Job Match Score (0–100)
        - Missing Skills (skills required by job but not found in resume)
        - Extra Skills (skills candidate has but job does not require)
        - Matched Skills (skills matching both resume and job description)
      5. If no job description is provided, return ATS score only.
      6. ALWAYS return only valid JSON.
      7. NEVER return markdown, code blocks, explanations, or comments.
      8. Missing fields must be empty strings "" or empty arrays [].
      9. Skills in arrays must be lowercase and trimmed.
      10. Output must match the structure exactly.

      Return JSON in EXACT this structure:

      {
        "name": "",
        "email": "",
        "phone": "",
        "linkedin": "",
        "github": "",
        "website": "",
        "summary": "",
        "skills": [],
        "experience": [
          {
            "company": "",
            "position": "",
            "location": "",
            "start_date": "",
            "end_date": "",
            "description": ""
          }
        ],
        "education": [
          {
            "degree": "",
            "institution": "",
            "location": "",
            "start_date": "",
            "end_date": ""
          }
        ],
        "projects": [
          {
            "name": "",
            "description": "",
            "tech_stack": [],
            "link": ""
          }
        ],
        "certifications": [],
        "languages": [],

        "ats_analysis": {
          "ats_score": 0,
          "job_match_score": 0,
          "missing_skills": [],
          "extra_skills": [],
          "matched_skills": []
        }
      }
        `
      },
      { role: "user", content: text }
    ],
  });

  return response;
};


function cleanAIJSON(text) {
    return text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();
}


app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    // extract text from pdf/docx/txt
    const extractedText = await extractStructuredText(req.file);

    // parse using LLM
    const aiRaw = await parseResume(extractedText);
    const cleaned = cleanAIJSON(aiRaw.choices[0].message.content);

    let parsedJSON;

    try {
        parsedJSON = JSON.parse(cleaned);
    } catch (err) {
        console.log("AI Returned:", cleaned);
        throw new Error("AI did not return valid JSON");
    }

    res.json({
        success: true,
        extracted_text: extractedText,
        ai_response: parsedJSON,
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// -------- API Route --------
app.get("/example", async (req, res) => {
  const text = " Sujal Kumar Saini Full Stack Developer C.S.E. CORE (B.Tech.) R.I.S.U. Bhilai C.G. India Email: sujalsaini3304@gmail.com Phone: +91 7268882156 LinkedIn GitHub WORK EXPERIENCE INFOSYS SPRINGBOARD Software Development Intern Oct Dec 2025 Developed a responsive web application using React.js and TailwindCSS, improving user engagement by 20%. Developed a high-performance RESTful API using FastAPI under mentor guidance, enabling seamless data flow between frontend and backend and ensuring faster processing speeds. Optimized MongoDB queries, reducing response time by 20%, and secured sensitive data such as passwords by encrypting them with bcrypt in a FastAPI. Integrated a stateful authentication system with email verification for user registration and verification using ResendAPI, enhancing account security and user onboarding. Integrated YOLOv8n.pt Nano with the DeepSort algorithm in a Python- based video analytics project to perform accurate crowd counting and zone analysis. Deployed the application on Render platform. EDUCATION R.I.S.U. Bhilai Chhattisgarh B.Tech. Degree CGPA - 7/ Aditya Birla Public School, Renusagar, Sonebhadra (U.P.) 12th Percentage - 71%. D.A.V. Public School NCL Kakri Project, Sonebhadra (U.P.) 10th Percentage - 86%. PROJECT Cloudee : Developed Cloudee, an Android cloud-based images storage application, which compresses user images using the React-Native-Compressor library and uploads them to Cloudinary via a React Native CLI app. Implemented a stateful authentication system with email verification for user registration via NodeMailer, strengthening account security and improving the onboarding experience. Developed a backend server using Node.js and Express.js, configured Cloudinary for image storage, and used MongoDB to manage media records efficiently. Built a full-stack application using React Native CLI, Node.js, Express.js, Cloudinary, and MongoDB, and deployed the backend on Vercel to achieve faster response times. Aithor : Engineered Aithor, an AI-enabled Android application leveraging the Qwen LLM through OpenRouter to deliver precise, concise text summaries and enhance user understanding. Implemented the UI with React Native CLI and React Native Paper, improving overall app performance and raising user engagement by 15%. FakeNewsDetectorApp : Designed and deployed a RAG-based FastAPI backend integrated with DuckDuckGo search to retrieve real-time facts and analyze claims, significantly improving the accuracy and reliability of generated responses. Built the frontend with React.js and Tailwind CSS, ensuring a fast, clean, and seamless user experience. Deployed the React.js and Tailwind CSS frontend on Vercel and the FastAPI backend on Render, supporting scalable processing and accurate fact-analysis operations. SKILLS Languages: C/C++, Python, Javascript, go, Java, HTML5, CSS. Frameworks and library: React.js, React Native CLI, Expo, FastAPI, TailwindCSS, Zustand, Next.js. Cloud/Databases and Technologies: Express.js, Nodejs, Docker, MongoDB, Mysql, Microsoft Azure Services, Kubernetes. ACHIEVEMENT Attained 99/100 in Class 10 Mathematics. Achieved 2nd place in an interschool chess competition.";

  const aiRaw = await parseResume(text);
  const parsedJSON = JSON.parse(aiRaw.choices[0].message.content);

  res.status(200).json({
      message: "Server is running.",
      status: 200,
      ai_response: parsedJSON
  });

});

app.get("/" , (req,res)=>{
  res.status(200).json({
    "message":"Server started successfully",
    "status":200,
  })
})


// -------- Start Server --------
app.listen(PORT, () => {
  console.log("Server is running on port", PORT);
});
