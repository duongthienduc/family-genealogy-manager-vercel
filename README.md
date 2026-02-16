# Duong Family - Modern Family Tree Application

A secure, interactive genealogy management system built with React, Vite, Tailwind CSS, and Neon (Postgres).

## Features

*   **Interactive Tree**: Zoomable, pannable, and collapsible family tree visualization.
*   **Member Management**: Add, edit, and link family members with support for photos.
*   **Database Authentication**: Secure login system storing users and sessions in Postgres.
*   **Audit Logging**: Tracks all changes made to the tree (who, what, when).
*   **AI Integration**: Generates historical context using Google Gemini API.
*   **Cloudinary Support**: Upload and store member photos via Cloudinary.
*   **Bilingual Support**: Vietnamese and English.
*   **Dark Mode**: Fully supported dark theme with persistent preference.

## Tech Stack

*   **Frontend**: React 18, Vite, Tailwind CSS, D3.js, Recharts.
*   **Backend**: Vercel Serverless Functions (Node.js).
*   **Database**: Neon (Serverless Postgres).
*   **AI**: Google Gemini API.

## Local Development

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Set up environment variables in `.env` (see below).
4.  Run the development server:
    ```bash
    npm run dev
    ```

## Cloudinary Setup (Images)

1.  Create a free account at [Cloudinary](https://cloudinary.com/).
2.  Go to **Settings (Gear Icon) > Upload**.
3.  Scroll down to **Upload presets**.
4.  Click **Add upload preset**.
5.  **Signing Mode**: Select **Unsigned**.
6.  Save the preset.
7.  Update your `.env` file (and Vercel Env Vars):
    ```env
    VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
    VITE_CLOUDINARY_UPLOAD_PRESET=your_preset_name
    ```

## Database & Auth Setup (Neon)

This project uses [Neon](https://neon.tech).

### 1. Connect to Neon
1.  Create a project in the [Neon Console](https://console.neon.tech).
2.  Copy the **Connection String** (`postgres://...`).

### 2. Initialize Database Tables
**Important**: You must initialize the database tables before the app can function.
After deploying or setting up locally, visit the setup endpoint in your browser:

`https://your-app.vercel.app/api/setup` (or `http://localhost:5173/api/setup` if running locally via `vercel dev`).

This will create the necessary tables (`family_members`, `auth_users`, etc.).

---

## 🚀 Production Deployment Guide (Vercel)

Follow these steps to deploy the app and set up your first admin user.

### Step 1: Deploy Code
1.  Push your code to GitHub/GitLab/Bitbucket.
2.  Import the project into **Vercel**.
3.  **Important:** In Vercel Project Settings > **Environment Variables**, add the following keys:
    *   `DATABASE_URL` (Your Neon connection string)
    *   `API_KEY` (Your Google Gemini API Key)
    *   `VITE_CLOUDINARY_CLOUD_NAME`
    *   `VITE_CLOUDINARY_UPLOAD_PRESET`
4.  Deploy the project.

### Step 2: Initialize Database
Visit `https://your-app-name.vercel.app/api/setup` to create the tables. You should see `{"success":true,...}`.

### Step 3: Create Admin User (Remote Setup)
Since the database is in the cloud (Neon), you must execute the SQL insert command there, but you need to generate the password hash locally first.

1.  **Generate Hash Locally**:
    On your local machine, open a terminal in the project folder and run:
    ```bash
    npm install
    node scripts/hashPassword.js "YourSecurePassword123"
    ```
    *Copy the output hash starting with `$2a$10$...`*

2.  **Insert User in Neon Console**:
    Go to your **Neon Console > SQL Editor** and run this command (replace with your hash):
    ```sql
    INSERT INTO auth_users (username, password_hash, role) 
    VALUES ('admin', '$2a$10$REPLACE_THIS_WITH_YOUR_GENERATED_HASH', 'ADMIN');
    ```

3.  **Verify**:
    Go to your deployed Vercel URL (e.g., `https://your-app.vercel.app`), click **Login as Admin**, and log in with `admin` and your password.

## Environment Variables Reference

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | Neon Postgres connection string |
| `API_KEY` | Google Gemini API Key |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary Cloud Name |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary Unsigned Upload Preset |
