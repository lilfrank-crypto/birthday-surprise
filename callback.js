// Safaricom posts the payment result here. Visible in Vercel > Logs.
module.exports = (req, res) => {
  try { console.log('STK result:', JSON.stringify(req.body)); } catch (e) {}
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
};
