import { NextRequest, NextResponse } from 'next/server';

interface SmartRhymeRequest {
  text: string;
  language: 'en' | 'cz';
  confidence: number;
  maxSuggestions: number;
}

interface SmartRhymeResponse {
  improvedRhymes: Array<{
    word: string;
    position: number;
    group: number;
    pattern: string;
    confidence: number;
    suggestion?: string;
  }>;
  analysis: {
    totalWords: number;
    rhymeWords: number;
    coverage: number;
    suggestions: string[];
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: SmartRhymeRequest = await request.json();
    const { text, language, confidence, maxSuggestions } = body;

    if (!text || !text.trim()) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    // Prepare the prompt for Z.ai
    const prompt = language === 'cz' 
      ? `Analyzuj následující český text a najdi všechny možné rýmy, včetně těch, které současná detekce mohla vynechat. Zaměř se na:

1. Slovesné tvary (točí, nosí, vozí)
2. Skloňování podstatných jmen (kočka, kočky, kočce)
3. Fonétické rýmy (ej/oj, í/ý)
4. Slabé rýmy, které by mohly být vylepšeny

Text:
${text}

Vrať JSON s následující strukturou:
{
  "improvedRhymes": [
    {
      "word": "slovo",
      "position": 0,
      "group": 1,
      "pattern": "rýmový_vzor",
      "confidence": 0.9,
      "suggestion": "navrhované_vylepšení"
    }
  ],
  "analysis": {
    "totalWords": 50,
    "rhymeWords": 12,
    "coverage": 0.24,
    "suggestions": ["návrh na vylepšení rýmů"]
  }
}`
      : `Analyze the following English text and find all possible rhymes, including those that current detection might have missed. Focus on:

1. Perfect rhymes (cat/bat, sing/ring)
2. Near rhymes (love/dove, heart/part)
3. Slant rhymes (hope/up, soul/oil)
4. Multi-syllable rhymes

Text:
${text}

Return JSON with this structure:
{
  "improvedRhymes": [
    {
      "word": "word",
      "position": 0,
      "group": 1,
      "pattern": "rhyme_pattern",
      "confidence": 0.9,
      "suggestion": "improvement_suggestion"
    }
  ],
  "analysis": {
    "totalWords": 50,
    "rhymeWords": 12,
    "coverage": 0.24,
    "suggestions": ["rhyme improvement suggestions"]
  }
}`;

    // Call Z.ai API
    const response = await fetch('https://api.z.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ZAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: language === 'cz' 
              ? 'Jsi expert na českou poezii a rýmy. Analyzuješ texty a hledáš všechny možné rýmové vzory včetně fonétických podobností a gramatických variant.'
              : 'You are an expert in English poetry and rhymes. You analyze texts and find all possible rhyme patterns including phonetic similarities and grammatical variants.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      console.error('Z.ai API error:', response.status, response.statusText);
      // Fallback to basic analysis
      return NextResponse.json({
        improvedRhymes: [],
        analysis: {
          totalWords: text.split(/\s+/).length,
          rhymeWords: 0,
          coverage: 0,
          suggestions: [
            language === 'cz' 
              ? 'Z.ai API není dostupné, použije se základní detekce rýmů.'
              : 'Z.ai API unavailable, using basic rhyme detection.'
          ]
        }
      });
    }

    const aiResponse = await response.json();
    let result: SmartRhymeResponse;

    try {
      result = JSON.parse(aiResponse.choices[0].message.content);
    } catch (parseError) {
      console.error('Failed to parse Z.ai response:', parseError);
      return NextResponse.json({
        improvedRhymes: [],
        analysis: {
          totalWords: text.split(/\s+/).length,
          rhymeWords: 0,
          coverage: 0,
          suggestions: [
            language === 'cz' 
              ? 'Chyba při zpracování AI odpovědi.'
              : 'Error processing AI response.'
          ]
        }
      });
    }

    // Filter results by confidence threshold
    if (result.improvedRhymes) {
      result.improvedRhymes = result.improvedRhymes.filter(
        rhyme => rhyme.confidence >= confidence
      ).slice(0, maxSuggestions);
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error in smart rhyme analysis:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}