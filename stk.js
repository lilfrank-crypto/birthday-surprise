// POST /api/stk  { phone, amount, name }  -> triggers an M-Pesa STK push to the guest's phone
const BASE = process.env.DARAJA_ENV === 'production'
  ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';

function cors(req, res) {
  const allowed = process.env.ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin', allowed);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function normPhone(p) {
  p = String(p || '').replace(/[\s+\-]/g, '');
  if (/^0[17]\d{8}$/.test(p)) p = '254' + p.slice(1);
  if (/^[17]\d{8}$/.test(p)) p = '254' + p;
  return /^254[17]\d{8}$/.test(p) ? p : null;
}

module.exports = async (req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const phone = normPhone(req.body && req.body.phone);
  const amount = Math.round(Number(req.body && req.body.amount));
  const name = String((req.body && req.body.name) || 'Friend').slice(0, 20);
  if (!phone) return res.status(400).json({ error: 'Enter a valid Safaricom number, e.g. 07XXXXXXXX' });
  if (!(amount >= 1 && amount <= 150000)) return res.status(400).json({ error: 'Enter an amount between 1 and 150,000' });

  const { DARAJA_KEY, DARAJA_SECRET, DARAJA_PASSKEY, DARAJA_SHORTCODE, DARAJA_TILL, CALLBACK_URL } = process.env;
  if (!DARAJA_KEY || !DARAJA_SECRET || !DARAJA_PASSKEY || !DARAJA_SHORTCODE || !CALLBACK_URL)
    return res.status(500).json({ error: 'Server not configured' });

  try {
    const auth = Buffer.from(`${DARAJA_KEY}:${DARAJA_SECRET}`).toString('base64');
    const tr = await fetch(`${BASE}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` } });
    const { access_token } = await tr.json();
    if (!access_token) return res.status(502).json({ error: 'Could not reach M-Pesa, try again' });

    const ts = new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14); // EAT timestamp
    const password = Buffer.from(DARAJA_SHORTCODE + DARAJA_PASSKEY + ts).toString('base64');
    const isTill = !!DARAJA_TILL; // Buy Goods (till) vs Paybill

    const r = await fetch(`${BASE}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: DARAJA_SHORTCODE,
        Password: password,
        Timestamp: ts,
        TransactionType: isTill ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: isTill ? DARAJA_TILL : DARAJA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: CALLBACK_URL,
        AccountReference: 'Birthday',
        TransactionDesc: `Gift from ${name}`,
      }),
    });
    const d = await r.json();
    if (d.ResponseCode === '0') return res.status(200).json({ ok: true });
    return res.status(502).json({ error: d.errorMessage || d.ResponseDescription || 'M-Pesa declined the request' });
  } catch (e) {
    return res.status(500).json({ error: 'Something went wrong, try again' });
  }
};
