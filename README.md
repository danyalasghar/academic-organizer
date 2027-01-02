# Academic Organizer

A full-stack web application that lets students generate a trackable list of their assessments across all courses, simply by uploading their course syllabi and schedule documents.

Each file upload runs through an asynchronous background pipeline that verifies the file, extracts structured assessment data via an LLM, and streams live progress back to the dashboard for review.

**Live Demo:** 
[https://dasghar-academic-organizer.vercel.app/](https://dasghar-academic-organizer.vercel.app/)

<br />
<br />

## Tech Stack

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,vercel,supabase,fastapi,python,redis,aws,docker,postgres" height="40" />
</p>

**Web App**<br />
Next.js, React, TypeScript, Tailwind CSS, Vercel, Supabase (Auth, Realtime)

**Backend Services**<br />
FastAPI, Python, Redis, AWS EC2, Docker, Gemini API

**Database & Storage**<br />
AWS S3, Supabase (PostgreSQL)

<br />
<br />

## Architecture

The app consists of a Next.js web app hosted on Vercel with a decoupled backend on AWS EC2 running FastAPI, a Redis queue, and a Python worker - all within their own Docker containers. This is in addition to Supabase for authentication, database, and realtime features, and an S3 bucket for file storage.

![System Architecture](architecture-diagram.svg)

<br />

The services communicate in the following ways:

- **EC2 Internal Network**<br />
  FastAPI, Redis, and the Python worker communicate privately over a Docker Compose network.

- **Next.js Server ↔ FastAPI**<br />
  All server-to-server requests are authenticated with a shared `Internal-Secret` header.

- **AWS S3 Access**<br />
  FastAPI and the worker use scoped IAM credentials, while clients only access S3 through server-generated presigned URLs.

- **Supabase Access**<br />
  Next.js uses the public key with Row-Level Security (RLS) enforced per user, while the worker uses the `service_role` key for background database updates.

<br />
<br />

## Core Workflow

### 1. File Upload

`Next.js Client` → `Next.js Server` → `FastAPI` → `Next.js Server` → `Next.js Client` → `AWS S3`

- **S3 Presigned URL Request**<br />
  When a user initiates an upload, the Next.js Server validates their Supabase session and calls FastAPI (`/imports/presign`). FastAPI checks the file extension, content type, and 10 MB size limit, generates a unique S3 key, and signs a 60-second presigned `PUT` URL bound to the exact `Content-Type` and `Content-Length`.

- **Client S3 Upload**<br />
  The presigned URL and S3 key are returned to the Next.js Client, which immediately uploads the file directly to AWS S3 via `PUT`.

<br />

### 2. Job Registration & Enqueue

`Next.js Client` → `Next.js Server` → `Supabase PostgreSQL` | `Next.js Server` → `FastAPI` → `Redis Streams`

- **Create Job DB Entry**<br />
  Once the S3 upload completes, the Next.js Server is called again to actually process the file. The server verifies that the S3 key belongs to the authenticated user and selected course, then inserts a tracking row in Supabase PostgreSQL (`bulk_upload_jobs`) with status `pending`.

- **Enqueue Job to Queue**<br />
  The Next.js Server calls FastAPI (`/imports/enqueue`) to publish the job payload (`job_id`, `user_id`, `course_id`, `s3_key`) onto the `bulk_imports` Redis Stream and marks the job as `queued` in the database tracking row. If enqueueing fails, the database tracking row is deleted automatically.

<br />

### 3. Dequeue & File Verification/Extraction

`Redis Streams` → `Worker` → `AWS S3` → `Worker` → `Gemini API` → `Worker` → `Gemini API` → `Worker` → `Supabase PostgreSQL`

- **Consume Job from Queue**<br />
  The Python Worker consumes jobs from the Redis Stream using a consumer group, marks the database tracking row as `verifying`, and downloads the file from AWS S3.

- **Verify File**<br />
  The Worker validates the file's magic-byte header, checks an atomic Redis Lua sliding-window RPM rate limiter, and calls the Gemini API to confirm the document is a valid syllabus or schedule. If validation fails, the job is marked `failed` with the rejection reason and `failed_step` diagnostics.

- **Extract Assessments**<br />
  If valid, the Worker updates the tracking row to `processing`, checks the Redis Lua RPM rate limiter again, and makes a second Gemini API call to extract graded assessments, due dates, categories, and percentage weights into a strict Pydantic JSON schema - saving the results and `ready` status (or `failed` on error) to the database tracking row.

<br />

### 4. Live Updates, Review & Commit

`Supabase Realtime` → `Next.js Client` ↔ `Supabase PostgreSQL`

- **Display Job Status and Results**<br />
  The Next.js Client subscribes to authenticated Supabase Realtime (`postgres_changes`) events on `bulk_upload_jobs`, streaming live status transitions (`queued` → `verifying` → `processing` → `ready` / `failed`) and step-level error messages to a UI tray with zero polling.

- **Save Assessments to Supabase DB**<br />
  Once a job reaches `ready`, the user can review the extracted assessments (adjusting weights, fixing due dates, or removing false positives) before committing the finalized items to the `assessments` table in Supabase PostgreSQL and marking the job `completed`. After that, the assessments are trackable on the dashboard.

<br />
<br />

## Key Design Decisions

### Why run a separate FastAPI backend on EC2 instead of using the already-existing Next.js Server?

Because Vercel runs stateless serverless functions, it cannot host a long-running LLM extraction worker or a local Redis instance, so the extraction pipeline already requires a persistent host like EC2. Exposing FastAPI over HTTPS inside the same Docker Compose network as Redis lets Next.js enqueue jobs without exposing Redis to the public internet or paying for a managed Redis service, while keeping all AWS S3 credentials and ingestion logic isolated on EC2.

<br />

### Why queue extraction jobs in Redis instead of processing directly in FastAPI?

Multimodal LLM calls take several seconds and are constrained by strict requests-per-minute (RPM) quotas. Running extraction inline inside FastAPI would block HTTP requests, saturate the API under concurrent uploads, and drop work when traffic bursts exceed API limits. Publishing jobs to a Redis Stream lets FastAPI return immediately while buffering bursts for background workers, which use a shared Redis Lua rate limiter to pace Gemini requests within API quotas.

<br />

### Why make clients upload their files directly to S3 using presigned `PUT` URLs instead of proxying files through the server?

Proxying uploads up to 10 MB through Next.js would hit Vercel's 4.5 MB serverless request body limit, while routing them through FastAPI would waste bandwidth and memory on the EC2 container. Generating a 60-second presigned `PUT` URL signed with the exact `Content-Type` and `Content-Length` of the file lets the browser upload only that exact file directly into the private S3 bucket.

<br />

### Why split syllabus verification and extraction into two Gemini calls instead of one?

Combining validation and extraction into one prompt makes structured outputs less reliable and blurs the line between an unrelated file (like a screenshot or lecture slide) and a valid syllabus with few dates. Keeping verification as its own focused call lets the pipeline reject invalid uploads early with a clear error message, and makes it easy to switch verification to a lighter model later without touching extraction.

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

1. In Supabase, create a new project and open its dashboard.

2. In the **SQL Editor** tab, paste and run the following SQL queries to set up the database tables, RLS policies, and Realtime subscription:

   <details>
   <summary>SQL schema, RLS policies & Realtime setup</summary>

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

   </details>

3. In the **Authentication** tab, go to the **URL Configuration** section and add `http://localhost:3000/auth/callback` to **Redirect URLs**.

4. *(Optional)* To enable sign-in with Google, follow [Supabase's Google Auth guide](https://supabase.com/docs/guides/auth/social-login/auth-google).

<br />

### 3. Configure AWS S3

1. In AWS S3, create a new S3 bucket. Make sure to keep **Block all public access** enabled.

2. In the **Permissions** tab, scroll down to the **Cross-origin resource sharing (CORS)** section, paste the following configuration and save:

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

3. In AWS IAM, create a new IAM user using default settings. Open the user once created.

4. In the **Permissions** tab, create a new inline policy, paste the following configuration in the JSON editor (replacing `<s3-bucket-name>` with your S3 bucket name), give it a name and save:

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

5. In that user's **Security credentials** tab, scroll down to the **Access Keys** section and create a new access key with the local code use case. Save the **Access key** and **Secret access key** to your computer - the secret key is only displayed once.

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
NEXT_PUBLIC_SUPABASE_URL=https://<supabase-project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
IMPORT_API_URL=http://localhost:8000
INTERNAL_API_SECRET=<string-generated-above>
```

**`services/api/.env`**
```env
S3_BUCKET_NAME=<s3-bucket-name>
AWS_REGION=<e.g. us-east-1>
AWS_ACCESS_KEY_ID=<aws-access-key-id>
AWS_SECRET_ACCESS_KEY=<aws-secret-access-key>
INTERNAL_API_SECRET=<string-generated-above>
REDIS_URL=redis://redis:6379/0
```

**`services/worker/.env`**
```env
S3_BUCKET_NAME=<s3-bucket-name>
AWS_REGION=<e.g. us-east-1>
AWS_ACCESS_KEY_ID=<aws-access-key-id>
AWS_SECRET_ACCESS_KEY=<aws-secret-access-key>
SUPABASE_URL=https://<supabase-project-id>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>
GEMINI_API_KEY=<gemini-api-key>
GEMINI_RPM_LIMIT=15
GEMINI_MODEL=gemini-3.5-flash
REDIS_URL=redis://redis:6379/0
```

> **NOTE:** `GEMINI_RPM_LIMIT` is directly tied to the model chosen in `GEMINI_MODEL`. The model chosen above is a great starting point under the free tier, but you may use any Gemini model - just make sure to update `GEMINI_RPM_LIMIT` to match that model's RPM limit under your plan (shown in the Rate Limit section of the Google AI Studio dashboard).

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

