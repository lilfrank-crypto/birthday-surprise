# Setup (Vercel)
1. Put this `stk-backend` folder in its own GitHub repo, import it in Vercel (free).
2. Vercel > Project > Settings > Environment Variables, add:
   - DARAJA_ENV        sandbox  (change to: production when live)
   - DARAJA_KEY        your consumer key
   - DARAJA_SECRET     your consumer secret
   - DARAJA_PASSKEY    your passkey
   - DARAJA_SHORTCODE  Paybill number, OR for a Till: the store/head-office number used for STK
   - DARAJA_TILL       your Till number (leave EMPTY if using a Paybill)
   - CALLBACK_URL      https://YOUR-PROJECT.vercel.app/api/callback
   - ALLOWED_ORIGIN    https://lilfrank-crypto.github.io
3. Redeploy, then in index.html set API to https://YOUR-PROJECT.vercel.app/api/stk and push to GitHub.
