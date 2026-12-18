# Academic Organizer

A full-stack academic organizer that lets students convert course syllabi into a structured, trackable list of assessments using the Gemini API. Built with Next.js on Vercel and a decoupled Python backend on AWS EC2, separating responsive user interactions and high-frequency API requests from longer-running LLM extraction jobs.

**Live Demo:** [https://dasghar-academic-organizer.vercel.app/](sdsad)

<br />

## Tech Stack

**Web App**\
Next.js, TypeScript, Tailwind CSS, Vercel, Supabase (Auth, Realtime)

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,ts,tailwind,vercel,supabase," height="40"/>
</p>

**Backend Services**\
FastAPI, Python, Redis, AWS EC2, Docker, Gemini API

<p>
  <img src="https://skillicons.dev/icons?i=fastapi,python,redis,aws,docker"  height="40"/>  
</p> 

**Database & Storage**\
AWS S3, Supabase (PostgreSQL)

<p>
  <img src="https://skillicons.dev/icons?i=aws,postgres," height="40"/>
</p>

<br />

## General Architecture

![alt text](architecture.png)
<br />

## Core Workflow

### 1. File Upload

`Next.JS Client` → `Next.JS Server` → `FastAPI` → `Next.JS Client` → `AWS S3`

* **Initiation and Session Validation**\
  The client initiates a file upload through the web app. The `Next.JS Server` calls Supabase to validate their session JWT, and requests a presigned upload URL from `FastAPI`.
* **Direct Client to S3 File Transfer**\
  `FastAPI` calls `AWS S3` to generate a short-lived presigned `PUT` URL given the exact file details. The URL and s3_key are returned to the client, allowing them to directly upload their file to `AWS S3` from the browser, keeping raw file payloads off both the Vercel server and EC2 API container.

### 2. File Verification

`Next.JS Client` → `Next.JS Server` → `Supabase PostgreSQL` & `FastAPI` → `Redis Queue`

* **Job Registration & Enqueueing**\
  Once the S3 upload completes, the `Next.JS Client` calls `Next.JS Server` to create a tracking record for the file processing job in `Supabase PostgreSQL`. It then calls `FastAPI` to enqueue the ingestion job in `Redis Queue`.
* **Content & Eligibility Validation**\
  The `Worker` dequeues the job, downloads the file from `AWS S3` using the job's attatched s3_key, and validates the files magic bytes/extension. Once the integrity of the file is confirmed, it calls the `Gemini API` to verify the document is a legitimate course syllabus before running assessment full extraction.

### 3. Syllabus Extraction

`Redis Queue` → `Worker` → `AWS S3` → `Gemini API` → `Supabase PostgreSQL`

* **Structured Parsing**\
  Once a file is veified to be a syllabi, the `Worker` prompts the `Gemini API` again to extract graded assessments, percentage weights, categories, and due dates into a strict JSON schema.
* **Status & Result Persistence**
  The worker writes the extracted assessments and terminal job status (`completed` or `failed`) to `Supabase PostgreSQL`, triggering a `Realtime` update back to the `Next.JS Client` without polling.

### 4. User Review

`Next.JS Client` ↔ `Next.JS Server` ↔ `Supabase PostgreSQL`

* **Human-in-the-Loop Verification**\
  When the `Realtime` event lands, the client displays the parsed assessments alongside the source document so the student can inspect extracted weights, adjust due dates, or remove false positives.
* **Committing to Schedule**\
  Once confirmed, the finalized assessments are saved into `Supabase PostgreSQL`, and are now displayed and trackable in the students dashboard
