import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import twilio from "twilio";

const app = express();
const PORT = 3000;

// Twilio credentials (get from Twilio dashboard)
// Replace hardcoded credentials with environment variables
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioNumber = process.env.TWILIO_FROM_NUMBER;




const client = twilio(accountSid, authToken);

app.use(cors());
app.use(bodyParser.json());

// API route to trigger call
app.post("/trigger-call", async (req, res) => {
  const { phone, alert } = req.body;

  if (!phone || !alert) {
    return res.status(400).json({ success: false, error: "Phone or alert missing" });
  }

  try {
    await client.calls.create({
  twiml: `<Response><Say language="ta-IN" voice="Polly.Raveena">${alert}</Say></Response>`,
  to: phone,
  from: twilioNumber,
});


    console.log(`Call triggered to ${phone}`);
    res.json({ success: true });
  } catch (err) {
    console.error("Error making call:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
