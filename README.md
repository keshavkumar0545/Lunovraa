# LUNOVRA

Online store for LUNOVRA home décor.

| Folder | What it is | Local address |
|---|---|---|
| `backend` | Express + MongoDB API, Razorpay UPI payments | http://localhost:5000 |
| `userpanel` | Customer website (Next.js) | http://localhost:3000 |
| `adminpanel` | Admin panel (Next.js) | http://localhost:3001 |

## Run on your computer (Windows PowerShell)

Open **three** terminals in VS Code.

**1. Backend**

```powershell
cd backend
copy .env.example .env     # first time only, then fill in your own values in .env
npm install
npm run dev
```

**2. Customer website**

```powershell
cd userpanel
npm install
npm run dev
```

**3. Admin panel**

```powershell
cd adminpanel
npm install
npm run dev -- -p 3001
```

Both websites talk to `http://localhost:5000` by default.
For the live site, set `NEXT_PUBLIC_API_URL` (your Render backend address) in Vercel for both projects.

## Keep secrets off GitHub

- Put keys only in `backend/.env` (local) or in Render / Vercel environment variables.
- Never commit `.env` files or `backup-*.json` files (they hold customer data). `.gitignore` already blocks both.
