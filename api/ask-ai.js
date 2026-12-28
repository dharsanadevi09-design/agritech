/**
 * Vercel Serverless Function: /api/ask-ai
 * Connects safely to Google Gemini Interactions API using process.env.GEMINI_API_KEY.
 * Answers ANY farming, market-rate, storage, crop-health, or Tamil/Tanglish question accurately.
 */
function extractGeminiText(data) {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text;
  }
  if (Array.isArray(data.outputs)) {
    for (let i = data.outputs.length - 1; i >= 0; i--) {
      const out = data.outputs[i];
      if (out && typeof out.text === 'string' && out.text.trim()) return out.text;
      if (Array.isArray(out?.content)) {
        const t = out.content.find((c) => typeof c?.text === 'string' && c.text.trim());
        if (t) return t.text;
      }
    }
  }
  if (Array.isArray(data.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const content = data.steps[i]?.content;
      if (Array.isArray(content)) {
        for (let j = content.length - 1; j >= 0; j--) {
          if (typeof content[j]?.text === 'string' && content[j].text.trim()) {
            return content[j].text;
          }
        }
      }
    }
  }
  if (Array.isArray(data.candidates)) {
    const part = data.candidates[0]?.content?.parts?.[0]?.text;
    if (typeof part === 'string' && part.trim()) return part;
  }
  if (typeof data.text === 'string' && data.text.trim()) return data.text;
  return '';
}

function cleanPlainText(raw) {
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function callInteractions(apiKey, model, prompt) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({ model, input: prompt }),
  });
  return res;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'local_fallback',
      reply: null,
      reason: 'GEMINI_API_KEY is not set in Vercel Environment Variables.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      question = '',
      lang = 'en',
      district = 'Dindigul',
      crop = 'Tomato',
      crates = 80,
      kg = 2000,
      localRateKg = 18,
      rateSource = 'Estimated Baseline',
      tempC = 33,
      humidityPct = 62,
      bestPlan = 'Cold Store 7d',
      bestNet = 0,
      worstPlan = 'Keep Outside 7d',
      worstLostCrates = 0,
      topRisk = 'Transit Delay',
    } = body;

    if (!String(question).trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const qLower = String(question).toLowerCase();
    const userAskedTamil = /[\u0B80-\u0BFF]/.test(question) || /\btamil\b/i.test(qLower);
    const userAskedTanglish = /\b(enna|eppo|epudi|sollu|vikkalam|panna|pannanum|azhugi|labam|kedaikkum|irukku|illa|venum|ooru|payir|thakkali|vengayam|malligai)\b/i.test(qLower);

    let langInstruction = 'Reply in clear, simple English (2 to 4 short sentences).';
    if (lang === 'ta' || userAskedTamil) {
      langInstruction = 'Reply strictly in simple, natural spoken Tamil (2 to 4 short sentences).';
    } else if (userAskedTanglish) {
      langInstruction = 'Reply in simple, natural Tanglish (Tamil written in English letters) that a Tamil Nadu farmer understands easily (2 to 4 short sentences).';
    }

    const prompt = [
      'You are AgriSense AI, an accurate, practical agricultural assistant for Tamil Nadu farmers.',
      langInstruction,
      'Formatting rules: Return PLAIN TEXT ONLY. Do NOT use markdown bold (**), headings (#), backticks, or code blocks.',
      'Accuracy rules:',
      '1. Answer the farmer\'s EXACT question directly first. Do NOT repeat storage/crate calculations unless the user actually asks about profit, selling time, storage, or quantity.',
      '2. If asked about a crop market price, clearly distinguish between our verified context below (wholesale mandi rate) and typical retail shop prices, and explicitly state whether our data is Live Agmarknet or Estimated.',
      '3. If the user asks about a general farming topic (cultivation, weather, disease, fertilizer, harvest tips, best crop for a district/season), give an accurate, practical Tamil Nadu-specific answer.',
      '4. Never invent fake live prices or fake guarantees. Mention uncertainty honestly when relevant.',
      '',
      `Optional App Context (use ONLY if relevant to the question):`,
      `- Active District: ${district} (Weather: ${tempC}°C, ${humidityPct}% humidity)`,
      `- Active Crop: ${crop} (${crates} crates / ${kg} kg)`,
      `- Wholesale Mandi Rate: ₹${localRateKg}/kg (${rateSource})`,
      `- Forecast Best Plan: ${bestPlan} (est. net ₹${bestNet}) | Avoid: ${worstPlan} (~${worstLostCrates} crates loss) | Top Risk: ${topRisk}`,
      '',
      `Farmer Question: ${question}`,
    ].join('\n');

    const models = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
    let lastError = '';

    for (const model of models) {
      const response = await callInteractions(apiKey, model, prompt);
      if (response.ok) {
        const data = await response.json();
        const extracted = cleanPlainText(extractGeminiText(data));
        if (extracted) {
          return res.status(200).json({
            source: 'gemini_live',
            reply: extracted,
            model,
          });
        }
        lastError = `Empty text from ${model}`;
      } else {
        const errText = await response.text();
        lastError = `${model} HTTP ${response.status}: ${errText.slice(0, 120)}`;
      }
    }

    return res.status(200).json({
      source: 'local_fallback',
      reply: null,
      reason: lastError || 'Gemini returned no reply',
    });
  } catch (err) {
    return res.status(200).json({
      source: 'local_fallback',
      reply: null,
      reason: err instanceof Error ? err.message : 'Unexpected server error',
    });
  }
}
