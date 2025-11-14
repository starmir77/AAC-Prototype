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

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Only POST requests allowed" });
  }

  const { text } = req.body;

  // Input validation
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ message: "Invalid text format. Text must be a string." });
  }

  const MAX_TEXT_LENGTH = 3000;
  if (text.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({
      message: `Text too long. Maximum ${MAX_TEXT_LENGTH} characters allowed.`
    });
  }

  const SSML_REGEX = /^<speak>.*<\/speak>$/s;
  if (!SSML_REGEX.test(text.trim())) {
    return res.status(400).json({
      message: "Invalid SSML format. Text must be wrapped in <speak> tags."
    });
  }

  try {
    // Create commands for both audio and speech marks
    const audioCommand = new SynthesizeSpeechCommand({
      OutputFormat: "mp3",
      Text: text,
      TextType: "ssml",
      VoiceId: "Joanna",
    });

    const marksCommand = new SynthesizeSpeechCommand({
      OutputFormat: "json",
      Text: text,
      TextType: "ssml",
      VoiceId: "Joanna",
      SpeechMarkTypes: ["word"],
    });

    // Run both requests in parallel for better performance
    const [audioData, marksData] = await Promise.all([
      polly.send(audioCommand),
      polly.send(marksCommand)
    ]);

    // Process audio stream
    const audioStream = await audioData.AudioStream.transformToByteArray();

    // Process speech marks
    const marksStream = await marksData.AudioStream.transformToString("utf-8");
    const marks = marksStream
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

    // Return both as JSON
    res.status(200).json({
      audio: Array.from(audioStream), // Convert to array for JSON serialization
      marks: marks
    });

  } catch (error) {
    console.error("Synthesis error:", error);
    res.status(500).json({
      message: "Speech synthesis error",
      error: error.toString()
    });
  }
}
