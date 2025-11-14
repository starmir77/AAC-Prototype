//import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
const { PollyClient, SynthesizeSpeechCommand } = require("@aws-sdk/client-polly");

// Validate required environment variables
const requiredEnvVars = ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
for (const varName of requiredEnvVars) {
  if (!process.env[varName]) {
    throw new Error(`Missing required environment variable: ${varName}. Please check your .env configuration.`);
  }
}

const polly = new PollyClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

module.exports =  async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Only POST requests allowed" });
  }

  const { text } = req.body;

  // Input validation
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ message: "Invalid text format. Text must be a string." });
  }

  // AWS Polly has a 3,000 character limit for SSML
  const MAX_TEXT_LENGTH = 3000;
  if (text.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({
      message: `Text too long. Maximum ${MAX_TEXT_LENGTH} characters allowed.`
    });
  }

  // Validate SSML format
  const SSML_REGEX = /^<speak>.*<\/speak>$/s;
  if (!SSML_REGEX.test(text.trim())) {
    return res.status(400).json({
      message: "Invalid SSML format. Text must be wrapped in <speak> tags."
    });
  }

  const command = new SynthesizeSpeechCommand({
    OutputFormat: "mp3",
    Text: text,
    TextType: "ssml",
    VoiceId: "Joanna",
  });

  try {
    const data = await polly.send(command);
    const audioStream = await data.AudioStream.transformToByteArray();

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", "inline");

    res.status(200).send(Buffer.from(audioStream));
  } catch (error) {
    console.error("Error calling Polly:", error);
    res.status(500).json({ message: "Polly error", error: error.toString() });
  }
}
