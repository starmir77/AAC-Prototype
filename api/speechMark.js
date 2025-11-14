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
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

module.exports = async function handler(req, res) {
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
    OutputFormat: "json",
    Text: text,
    TextType: "ssml",
    VoiceId: "Joanna",
    SpeechMarkTypes: ["word"],
  });

  try {
    const data = await polly.send(command);
    const stream = await data.AudioStream.transformToString("utf-8");

    // Polly returns a newline-separated list of JSON objects
    const lines = stream
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

    res.status(200).json({ marks: lines });

  } catch (error) {
    console.error("Speech mark error:", error);
    res.status(500).json({ message: "Speech mark error", error: error.toString() });
  }
}
