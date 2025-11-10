# Railway Deployment Guide

## Prerequisites
- GitHub account
- Railway account (free tier)
- MongoDB Atlas account (free tier)

## Steps
1. **Push code to GitHub**
   ```bash
   git add .
   git commit -m "Prepare for Railway deployment"
   git push origin main
   ```

2. **Create Railway project**
   - Go to [railway.app](https://railway.app)
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository

3. **Configure environment variables**
   Add these variables in Railway dashboard:
   ```
   MONGODB_URI = your_mongodb_atlas_connection_string
   JWT_SECRET = a_strong_random_secret
   FRONTEND_URL = https://your-app-name.up.railway.app
   NODE_ENV = production
   ```

4. **Deploy**
   - Railway will automatically detect and deploy your app
   - First deployment takes 5-10 minutes

5. **Access your app**
   - Find your app's URL in Railway dashboard
   - Share with students/teachers: `https://your-app-name.up.railway.app`

## Post-Deployment
- Monitor usage in Railway dashboard
- Upgrade to paid plan if you exceed free tier limits
