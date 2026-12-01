export interface HistoryItem {
  id: string;
  module: string;
  type: string;
  title: string;
  description: string;
  date: string;
  prediction: string;
  confidence: number;
  fake_probability?: number;
  real_probability?: number;
  provider?: string;
  processing_time_ms?: number;
  findings?: string[];
}

export const historyData: HistoryItem[] = [
  {
    id: "audio-001",
    module: "Deepfake Detection",
    type: "audio",
    title: "10008.wav",
    description: "Audio file analyzed for AI-generated voice.",
    date: "Aug 18, 2026 • 4:42 PM",
    prediction: "Fake",
    confidence: 84.51,
    fake_probability: 84.51,
    real_probability: 15.49,
    provider: "ZeroTrue",
    processing_time_ms: 16287.22,
    findings: [
      "Detection Type: Audio",
      "Result: AI Generated",
      "Model: VoiceAIDetector",
      "AI Probability: 84.51%",
      "Human Probability: 15.49%",
      "Feedback: Voice synthesis artifacts detected",
      "Duration: 69.0 seconds",
      "Voice Clone Detected: Yes",
      "Suspicious Segments: 1",
    ],
  },

  {
    id: "video-001",
    module: "Deepfake Detection",
    type: "video",
    title: "test-video.mp4",
    description: "Video analyzed for AI-generated content.",
    date: "Aug 18, 2026 • 4:30 PM",
    prediction: "Real",
    confidence: 91.2,
    fake_probability: 8.8,
    real_probability: 91.2,
    provider: "ZeroTrue",
    processing_time_ms: 22341.6,
    findings: [
      "Detection Type: Video",
      "Result: Human Created",
      "No major manipulation detected",
    ],
  },

  {
    id: "image-001",
    module: "Deepfake Detection",
    type: "image",
    title: "profile-image.jpg",
    description: "Image analyzed for synthetic or manipulated content.",
    date: "Aug 17, 2026 • 10:15 PM",
    prediction: "Fake",
    confidence: 76.4,
    fake_probability: 76.4,
    real_probability: 23.6,
    provider: "SightEngine",
    processing_time_ms: 2145.3,
    findings: [
      "Detection Type: Image",
      "Synthetic image indicators detected",
      "Manipulation probability is high",
    ],
  },

  {
    id: "url-001",
    module: "URL Detection",
    type: "url",
    title: "https://example-suspicious.com",
    description: "URL checked for phishing and malicious indicators.",
    date: "Aug 17, 2026 • 7:20 PM",
    prediction: "Fake",
    confidence: 89.3,
    findings: [
      "Suspicious domain detected",
      "Potential phishing indicators found",
    ],
  },

  {
    id: "email-001",
    module: "Email Detection",
    type: "email",
    title: "Urgent Account Verification",
    description: "Email analyzed for phishing and scam indicators.",
    date: "Aug 16, 2026 • 2:10 PM",
    prediction: "Fake",
    confidence: 94.8,
    findings: [
      "Phishing indicators detected",
      "Suspicious sender patterns found",
      "Urgent action language detected",
    ],
  },
];


















