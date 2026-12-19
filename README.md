# Academic Organizer

A full-stack academic organizer that lets students convert course syllabi into a structured, trackable list of assessments using the Gemini API. Built with Next.js on Vercel and a decoupled Python backend on AWS EC2, separating responsive user interactions and high-frequency API requests from longer-running LLM extraction jobs.

**Live Demo:** [https://dasghar-academic-organizer.vercel.app/](https://dasghar-academic-organizer.vercel.app/)

<br />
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
<br />

## General Architecture

![alt text](architecture.png)

<br />
<br />

## Core Workflow

### 1. File Upload

`Next.js Client` → `Next.js Server` → `FastAPI` → `Next.js Client` → `AWS S3`

* **Initiation and Session Validation**\
  The client initiates a file upload through the web app. The Next.js Server calls Supabase to validate their session JWT and requests a presigned upload URL from FastAPI.
* **Direct Client to S3 File Transfer**\
  FastAPI calls AWS S3 to generate a short-lived presigned `PUT` URL given the exact file details. The URL and S3 key are returned to the client, allowing them to directly upload their file to AWS S3 from the browser, keeping raw file payloads off both the Vercel server and EC2 API container.

### 2. File Verification

`Next.js Client` → `Next.js Server` → `Supabase PostgreSQL` & `FastAPI` → `Redis Queue`

* **Job Registration & Enqueueing**\
  Once the S3 upload completes, the Next.js Client calls Next.js Server to create a tracking record for the file processing job in Supabase PostgreSQL. It then calls FastAPI to enqueue the ingestion job in Redis Queue.
* **Content & Eligibility Validation**\
  The Worker dequeues the job, downloads the file from AWS S3 using the job's attached S3 key, and validates the file's magic bytes and extension. Once the integrity of the file is confirmed, it calls the Gemini API to verify the document is a legitimate course syllabus before running full assessment extraction.

### 3. Syllabus Extraction

`Redis Queue` → `Worker` → `AWS S3` → `Gemini API` → `Supabase PostgreSQL`

* **Structured Parsing**\
  Once a file is verified to be a syllabus, the Worker prompts the Gemini API again to extract graded assessments, percentage weights, categories, and due dates into a strict JSON schema.
* **Status & Result Persistence**\
  The Worker writes the extracted assessments and terminal job status (`completed` or `failed`) to Supabase PostgreSQL, triggering a Realtime update back to the Next.js Client without polling.

### 4. User Review

`Next.js Client` ↔ `Next.js Server` ↔ `Supabase PostgreSQL`

* **Human-in-the-Loop Verification**\
  When the Realtime event lands, the client displays the parsed assessments alongside the source document so the student can inspect extracted weights, adjust due dates, or remove false positives.
* **Committing to Schedule**\
  Once confirmed, the finalized assessments are saved into Supabase PostgreSQL and are now displayed and trackable in the student's dashboard.

<br />
<br />

## Local Setup

### Prerequisites

* [**Node.js (v20+) & npm**](https://nodejs.org/) installed on your machine
* [**Docker**](https://docs.docker.com/get-docker/) and [**Docker Compose**](https://docs.docker.com/compose/install/) installed on your machine
* [**Supabase**](https://supabase.com/) account
* [**Google**](https://accounts.google.com/) account
* [**Amazon Web Services (AWS)**](https://aws.amazon.com/) account

<br />

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/danyalasghar/academic-organizer.git
cd academic-organizer

npm install
npm --prefix web install
```

<br />

### 2. Configure Supabase

1. Create a new project in Supabase and open its dashboard.

2. In the **SQL Editor** tab, paste and run the following SQL queries to set up the database tables, RLS policies, and Realtime subscription:

   ```sql
   -- Tables
   create table public.courses (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) on delete cascade,
     code text not null,
     name text,
     created_at timestamptz not null default now()
   );

   create table public.assessments (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) on delete cascade,
     course_id uuid not null references public.courses(id) on delete cascade,
     title text not null,
     due_date date,
     weight_percentage numeric,
     category text,
     is_completed boolean not null default false,
     created_at timestamptz not null default now()
   );

   create table public.bulk_upload_jobs (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) on delete cascade,
     course_id uuid not null references public.courses(id) on delete cascade,
     s3_key text not null,
     file_name text not null,
     file_size bigint,
     status text not null default 'pending'
       check (status in ('pending', 'queued', 'verifying', 'processing', 'ready', 'completed', 'failed')),
     failed_step text,
     results jsonb,
     error_message text,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   );

   -- Enable Row-Level Security
   alter table public.courses enable row level security;
   alter table public.assessments enable row level security;
   alter table public.bulk_upload_jobs enable row level security;

   -- Policies (users can only manage their own rows; worker uses service_role key)
   create policy "Users manage own courses"
     on public.courses for all
     using (auth.uid() = user_id)
     with check (auth.uid() = user_id);

   create policy "Users manage own assessments"
     on public.assessments for all
     using (auth.uid() = user_id)
     with check (auth.uid() = user_id);

   create policy "Users manage own bulk upload jobs"
     on public.bulk_upload_jobs for all
     using (auth.uid() = user_id)
     with check (auth.uid() = user_id);

   -- Enable Realtime updates for the import progress tray
   alter publication supabase_realtime add table public.bulk_upload_jobs;
   ```

3. In the **Authentication** tab, go to the **URL Configuration** section and add `http://localhost:3000/auth/callback` to **Redirect URLs**.

4. *(Optional)* To enable sign-in with Google, follow [Supabase's Google Auth guide](https://supabase.com/docs/guides/auth/social-login/auth-google).

<br />

### 3. Configure AWS S3

1. Open the **AWS Management Console**, go to **S3**, and click **Create bucket**. Enter a unique **Bucket name**, leave **Block all public access** enabled, and create the bucket.

2. In the **Permissions** tab, scroll down to the **Cross-origin resource sharing (CORS)** section, click **Edit**, and paste and save the following:

   ```json
   [
     {
       "AllowedHeaders": ["Content-Type"],
       "AllowedMethods": ["PUT"],
       "AllowedOrigins": ["http://localhost:3000"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3000
     }
   ]
   ```

3. Go back to the **AWS Management Console** and open **IAM**. In the **Users** tab, click **Create user**, enter a username, continue through **Set permissions** without changing anything, and create the user.

4. Open the newly created user. In the **Permissions** tab, click **Add permissions → Create inline policy**, switch to the **JSON** editor, and paste the following policy (replacing `<s3-bucket-name>` with your bucket name), then name and create the policy:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:GetObject"],
         "Resource": "arn:aws:s3:::<s3-bucket-name>/imports/*"
       }
     ]
   }
   ```

5. Go to the user's **Security credentials** tab, scroll to **Access keys**, click **Create access key**, select **Local code** (or **Application running outside AWS**), and create the key. Save the **Access key ID** and **Secret access key** for step 5—these values are only displayed once.

<br />

### 4. Get a Gemini API Key

Open [Google AI Studio](https://aistudio.google.com/apikey) and create an API key (under any name and project of your choice).

<br />

### 5. Configure Environment Variables

First, run the following command to generate a cryptographically random string. The output will be the value for both `INTERNAL_API_SECRET` keys below:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

<br />

Create the following three `.env` files in the specified locations with their respective contents:

**`web/.env.local`**
```env
# Supabase -> Project Settings -> General -> Project ID
NEXT_PUBLIC_SUPABASE_URL=https://<supabase-project-id>.supabase.co

# Supabase -> Project Settings -> API Keys -> Publishable Key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>

# Random string generated above
INTERNAL_API_SECRET=<string-generated-above>

# Use as is
NEXT_PUBLIC_SITE_URL=http://localhost:3000
IMPORT_API_URL=http://localhost:8000
```

**`services/api/.env`**
```env
# AWS -> S3 -> Buckets -> Name
S3_BUCKET_NAME=<s3-bucket-name>

# AWS -> S3 -> Buckets -> AWS Region (ONLY the country-direction-number; e.g., 'us-east-1', 'ap-southeast-2')
AWS_REGION=<aws-region>

# Access Key ID from step 3.5
AWS_ACCESS_KEY_ID=<aws-access-key-id>

# Secret Access Key from step 3.5
AWS_SECRET_ACCESS_KEY=<aws-secret-access-key>

# Random string generated above
INTERNAL_API_SECRET=<string-generated-above>

# Use as is
REDIS_URL=redis://redis:6379/0
```

**`services/worker/.env`**
```env
# AWS -> S3 -> Buckets -> Name
S3_BUCKET_NAME=<s3-bucket-name>

# AWS -> S3 -> Buckets -> AWS Region (ONLY the country-direction-number; e.g., 'us-east-1', 'ap-southeast-2')
AWS_REGION=<aws-region>

# Access Key ID from step 3.5
AWS_ACCESS_KEY_ID=<aws-access-key-id>

# Secret Access Key from step 3.5
AWS_SECRET_ACCESS_KEY=<aws-secret-access-key>

# Supabase -> Project Settings -> General -> Project ID
SUPABASE_URL=https://<supabase-project-id>.supabase.co

# Supabase -> Project Settings -> API Keys -> Secret Keys
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>

# Google AI Studio -> API Keys
GEMINI_API_KEY=<gemini-api-key>

# Use as is
GEMINI_RPM_LIMIT=15
GEMINI_MODEL=gemini-3.5-flash
REDIS_URL=redis://redis:6379/0
```

> **NOTE:** `GEMINI_RPM_LIMIT` is directly tied to the model chosen in `GEMINI_MODEL`. The model chosen above is a great starting point under the free tier, but you may use any Gemini model—just make sure to update `GEMINI_RPM_LIMIT` to match that model's RPM limit under your plan (shown in the Rate Limit section of the Google AI Studio dashboard).

<br />

### 6. Run Locally

From the repository root, run the following command to start the Next.js web app and the Python/Redis backend services together:

```bash
npm run dev
```

The web app can be accessed at `http://localhost:3000` and the Python API at `http://localhost:8000`.

<br />

To run only the Next.js web app, run the following command:

```bash
npm run dev:web
```

To run only the Python/Redis backend services, run the following command:

```bash
npm run dev:services
```

