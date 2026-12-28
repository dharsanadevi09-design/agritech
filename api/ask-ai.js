/**
 * Vercel Serverless Function: /api/ask-ai
 * Connects safely to Google Gemini Interactions API using process.env.GEMINI_API_KEY
 * Never exposes API keys to the browser.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'local_fallback',
      reply: null,
      reason: 'GEMINI_API_KEY not configured in Vercel Environment Variables.',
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
      rateSource = 'estimated',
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

    const langInstruction =
      lang === 'ta'
        ? 'Reply strictly in simple, friendly spoken Tamil (2 to 3 short sentences max). Use plain text only with NO markdown symbols (*, **, #, backticks).'
        : 'Reply in simple, farmer-friendly English (2 to 3 short sentences max). If the farmer writes in Tanglish, mirror warmly and clearly. Use plain text only with NO markdown symbols (*, **, #, backticks).';

    const prompt = [
      'You are AgriSense AI, a helpful assistant for Tamil Nadu farmers specializing in post-harvest spoilage loss, storage decisions, market price risk, and transport delays.',
      langInstruction,
      'IMPORTANT HONESTY RULES:',
      '- Always quote the EXACT mandi rate provided below (Rs.' + localRateKg + '/kg for ' + crop + ' in ' + district + ').',
      '- Explicitly label whether that price is Live Agmarknet wholesale data or an Estimated baseline.',
      '- Remind the user briefly if wholesale mandi rate differs from local retail shop price.',
      `Verified context for THIS crop & district: District=${district}, Crop=${crop}, Quantity=${crates} crates (${kg} kg), Wholesale Mandi Rate=Rs.${localRateKg}/kg (${rateSource}), Weather=${tempC}C / ${humidityPct}% humidity, Recommended Plan=${bestPlan} (est. net Rs.${bestNet}), Avoid=${worstPlan} (~${worstLostCrates} crates rot risk), Top Bottleneck=${topRisk}.`,
      `Farmer question: ${question}`,
    ].join('\n');

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: 'gemini-flash-lite-latest',
        input: prompt,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({
        source: 'local_fallback',
        reply: null,
        reason: `Gemini upstream error (${response.status}): ${errText.slice(0, 140)}`,
      });
    }

    const data = await response.json();
    let reply = '';

    // Extract text from Interactions API response structure cleanly
    if (Array.isArray(data?.outputs)) {
      const textOut = data.outputs.find((o) => o?.type === 'text' && o?.text);
      if (textOut) reply = textOut.text;
    }
    if (!reply && Array.isArray(data?.steps)) {
      for (let i = data.steps.length - 1; i >= 0; i--) {
        const content = data.steps[i]?.content;
        if (Array.isArray(content)) {
          const textPart = content.find((c) => c?.text);
          if (textPart?.text) {
            reply = textPart.text;
            break;
          }
        }
      }
    }
    if (!reply && typeof data?.text === 'string') {
      reply = data.text;
    }

    const cleanReply = reply
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/^#+\s*/gm, '')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/^\s*[-•]\s+/gm, '• ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return res.status(200).json({
      source: cleanReply ? 'gemini_live' : 'local_fallback',
      reply: cleanReply || null,
      model: 'gemini-flash-lite-latest',
    });
  } catch (err) {
    return res.status(200).json({
      source: 'local_fallback',
      reply: null,
      reason: err instanceof Error ? err.message : 'Unexpected server error',
    });
  }
}
