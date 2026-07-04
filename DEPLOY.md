# Deploying ChatApp to Render (free, permanent link)

Your code needs no changes — it's already built to run as one server that
serves both the API and the React frontend. Follow these steps in order.

## 1. Create a MongoDB database (free)
1. Go to https://www.mongodb.com/cloud/atlas/register and sign up.
2. Create a free "M0" cluster (any provider/region is fine).
3. Under **Database Access**, create a database user with a username/password.
4. Under **Network Access**, add IP address `0.0.0.0/0` (allow from anywhere)
   so Render can connect.
5. Click **Connect > Drivers**, copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/chatapp?retryWrites=true&w=majority`
   Replace `USER`/`PASSWORD` with what you created, keep the rest.

## 2. Create a Cloudinary account (free) — used for profile/image uploads
1. Go to https://cloudinary.com/users/register/free and sign up.
2. On your Dashboard home page, copy these three values:
   - Cloud Name
   - API Key
   - API Secret

## 3. Push this code to GitHub
1. Create a new repository on https://github.com/new (public or private,
   either works).
2. In this project folder, run:
   ```
   git init
   git add .
   git commit -m "Ready for deployment"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

## 4. Deploy on Render
1. Go to https://render.com and sign up (free, you can use your GitHub
   account to sign in).
2. Click **New > Web Service**.
3. Connect your GitHub repo.
4. Render should auto-detect the included `render.yaml`. If it asks you to
   confirm settings, use:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm run start`
5. Under **Environment Variables**, add these (values from steps 1 & 2):
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = *(your connection string from step 1)*
   - `JWT_SECRET` = *(any long random string, e.g. mash your keyboard)*
   - `CLOUDINARY_CLOUD_NAME` = *(from step 2)*
   - `CLOUDINARY_API_KEY` = *(from step 2)*
   - `CLOUDINARY_API_SECRET` = *(from step 2)*
6. Click **Create Web Service**. First deploy takes a few minutes.

When it finishes, Render gives you a permanent public URL like:
`https://chat-app-xxxx.onrender.com`

Share that link with anyone — it works the same for everyone, no Vercel
account needed on their end.

## Notes
- Free Render services "sleep" after 15 minutes of no traffic and take
  ~30-50 seconds to wake up on the next visit. This is normal on the free
  tier. If you want it always-on, Render's paid "Starter" plan ($7/mo)
  removes sleeping.
- No frontend `.env` file is needed — the frontend automatically talks to
  whatever domain it's served from in production.
