export const ANALYTICS_OVERVIEW = {
  totalTokensToday: 2847,
  avgWaitTime: 34,
  officesMonitored: 156,
  citizensServed: 12480,
  peakHour: "11:00 AM",
  satisfactionScore: 78,
};

export const HOURLY_CROWD_DATA = [
  { time: "6 AM", crowd: 12, predicted: 15, tokens: 8 },
  { time: "7 AM", crowd: 28, predicted: 30, tokens: 22 },
  { time: "8 AM", crowd: 55, predicted: 58, tokens: 48 },
  { time: "9 AM", crowd: 89, predicted: 85, tokens: 80 },
  { time: "10 AM", crowd: 125, predicted: 120, tokens: 115 },
  { time: "11 AM", crowd: 148, predicted: 145, tokens: 140 },
  { time: "12 PM", crowd: 132, predicted: 130, tokens: 128 },
  { time: "1 PM", crowd: 95, predicted: 98, tokens: 90 },
  { time: "2 PM", crowd: 110, predicted: 108, tokens: 105 },
  { time: "3 PM", crowd: 98, predicted: 100, tokens: 92 },
  { time: "4 PM", crowd: 75, predicted: 78, tokens: 70 },
  { time: "5 PM", crowd: 45, predicted: 48, tokens: 40 },
  { time: "6 PM", crowd: 22, predicted: 25, tokens: 18 },
  { time: "7 PM", crowd: 8, predicted: 10, tokens: 6 },
];

export const WEEKLY_CROWD_DATA = [
  { day: "Mon", avg: 112, peak: 165, tokens: 580 },
  { day: "Tue", avg: 128, peak: 180, tokens: 640 },
  { day: "Wed", avg: 98, peak: 145, tokens: 510 },
  { day: "Thu", avg: 142, peak: 195, tokens: 720 },
  { day: "Fri", avg: 135, peak: 188, tokens: 680 },
  { day: "Sat", avg: 68, peak: 95, tokens: 320 },
  { day: "Sun", avg: 25, peak: 42, tokens: 110 },
];

export const OFFICE_TYPE_DISTRIBUTION = [
  { name: "Aadhaar", value: 38, color: "#4F46E5" },
  { name: "RTO", value: 22, color: "#0B1F3A" },
  { name: "Banks", value: 18, color: "#1FA971" },
  { name: "Railway", value: 12, color: "#F5B700" },
  { name: "Hospital", value: 8, color: "#E63946" },
  { name: "Other", value: 2, color: "#6B7280" },
];

export const AI_RECOMMENDATIONS = [
  {
    id: 1,
    type: "timing",
    icon: "⏰",
    title: "Best Visit Window Today",
    description: "10:15 AM – 11:45 AM across all monitored offices",
    confidence: 92,
    impact: "high",
  },
  {
    id: 2,
    type: "alert",
    icon: "⚠️",
    title: "Peak Load Expected",
    description: "AIIMS OPD expects 240+ crowd between 11 AM – 1 PM",
    confidence: 87,
    impact: "high",
  },
  {
    id: 3,
    type: "trend",
    icon: "📈",
    title: "Thursday Surge Pattern",
    description: "RTO offices see 35% more traffic on Thursdays. Plan accordingly.",
    confidence: 95,
    impact: "medium",
  },
  {
    id: 4,
    type: "optimization",
    icon: "✅",
    title: "Low Traffic Detected",
    description: "Passport Seva Kendras in Chennai & Hyderabad have <20 in queue",
    confidence: 99,
    impact: "low",
  },
];

export const LIVE_TOKENS = [
  { id: "TK-2201", name: "Ramesh K.", service: "New Aadhaar", waitTime: 8, status: "serving" },
  { id: "TK-2202", name: "Priya S.", service: "Address Update", waitTime: 14, status: "waiting" },
  { id: "TK-2203", name: "Arjun M.", service: "Mobile Link", waitTime: 22, status: "waiting" },
  { id: "TK-2204", name: "Fatima B.", service: "Biometric Update", waitTime: 30, status: "waiting" },
  { id: "TK-2205", name: "Suresh P.", service: "Name Change", waitTime: 38, status: "waiting" },
];