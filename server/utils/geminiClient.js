const { GoogleGenAI } = require('@google/genai');
const dotenv = require('dotenv');

dotenv.config();

class GeminiServiceError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
  }
}

let cachedClient = null;

/**
 * Returns a singleton GoogleGenAI client initialized from environment config.
 */
function getGeminiClient() {
  const apiKey = process.env.AI_API;
  if (!apiKey || !apiKey.trim()) {
    throw new GeminiServiceError(
      'Gemini API key is not configured on the server (AI_API is missing).',
      500
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: apiKey.trim() });
  }
  return cachedClient;
}

/**
 * Extracts a JSON object from model output, handling optional markdown fences.
 */
function parseJsonResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new GeminiServiceError('Gemini returned an empty response.', 502);
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: locate outermost JSON object
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        // Fall through to error
      }
    }
    throw new GeminiServiceError('Gemini returned malformed JSON. Please try again.', 502);
  }
}

/**
 * Sends a prompt to Gemini and returns parsed JSON with error handling.
 *
 * @param {string} prompt
 * @param {{ model?: string, temperature?: number }} [options]
 * @returns {Promise<object>}
 */
async function generateJsonFromGemini(prompt, options = {}) {
  const ai = getGeminiClient();
  const model = options.model || 'gemini-2.5-flash';

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: options.temperature ?? 0.2
      }
    });

    return parseJsonResponse(response?.text);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      throw err;
    }

    const msg = err?.message || 'Unknown Gemini API error';
    const status = err?.status || err?.statusCode;

    if (status === 429 || /quota|rate limit/i.test(msg)) {
      throw new GeminiServiceError(
        'Gemini API rate limit or quota exceeded. Please try again in a moment.',
        429
      );
    }
    if (status === 401 || status === 403 || /api key|unauthorized|permission/i.test(msg)) {
      throw new GeminiServiceError(
        'Gemini API authentication failed. Please check server API configuration.',
        502
      );
    }

    throw new GeminiServiceError(`AI analysis failed: ${msg}`, 502);
  }
}

module.exports = {
  getGeminiClient,
  generateJsonFromGemini,
  GeminiServiceError
};
