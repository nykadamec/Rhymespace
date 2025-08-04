import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { theme, style, currentLyrics, language = 'en' } = await request.json();

    if (!theme || !theme.trim()) {
      return NextResponse.json(
        { error: 'Theme is required' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    const isCzech = language === 'cz';
    
    const systemPrompt = isCzech 
      ? 'Jste profesionální textař specializující se na tvorbu originálních, emocionálně poutavých textů napříč všemi hudebními žánry v českém jazyce.'
      : 'You are a professional songwriter specializing in creating original, emotionally engaging lyrics across all music genres.';

    const structurePrompt = isCzech
      ? `Prosím vytvořte kompletní píseň s:
1. Chytlavým refrénem
2. Alespoň 2 slokami
3. Významovými texty, které souvisí s tématem
4. Přiměřeným rýmovým schématem a rytmem pro daný styl
5. Strukturou: Sloka 1, Refrén, Sloka 2, Refrén, Most (volitelný), Finální refrén

Vytvořte texty emocionálně poutavé a vhodné pro zadaný styl. Nezahrnujte žádné vysvětlení ani další text, pouze texty s odpovídajícími zalomeními řádků a popisky sekcí.

Formátujte odpověď jako prostý text s popisky sekcí jako "Sloka 1:", "Refrén:", atd.`
      : `Please generate a complete song with:
1. A catchy chorus
2. At least 2 verses
3. Meaningful lyrics that relate to the theme
4. Appropriate rhyme scheme and rhythm for the style
5. Structure: Verse 1, Chorus, Verse 2, Chorus, Bridge (optional), Final Chorus

Make the lyrics emotionally engaging and suitable for the specified style. Do not include any explanations or additional text, just the lyrics with proper line breaks and section labels.

Format the response as plain text with section labels like "Verse 1:", "Chorus:", etc.`;

    const sectionLabels = isCzech 
      ? { verse: "Sloka", chorus: "Refrén", bridge: "Most" }
      : { verse: "Verse", chorus: "Chorus", bridge: "Bridge" };

    const prompt = `${isCzech ? 'Jste profesionální textař. Vytvořte originální texty písní na základě následujících požadavků:' : 'You are a professional songwriter. Generate original song lyrics based on the following requirements:'}

${isCzech ? 'Téma' : 'Theme'}: ${theme}
${isCzech ? 'Styl' : 'Style'}: ${style || 'general'}
${currentLyrics ? `${isCzech ? 'Aktuální kontext textu:\n' : 'Current lyrics context:\n'}${currentLyrics}` : ''}

${structurePrompt}`;

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.8,
      max_tokens: 1000,
    });

    const lyrics = completion.choices[0]?.message?.content || '';

    if (!lyrics) {
      throw new Error('Failed to generate lyrics');
    }

    return NextResponse.json({ lyrics });
  } catch (error) {
    console.error('Error generating lyrics:', error);
    
    // Fallback response if AI generation fails
    const isCzech = language === 'cz';
    const fallbackLyrics = isCzech ? 
      `Sloka 1:
V ${theme.toLowerCase()} noci, cítím se ${style || 'živě'}
Sním o chvílích, čistých a pravdivých
Každý úder srdce vypráví příběh
O ${theme.toLowerCase()}, který jsem našel v tobě

Refrén:
${theme.charAt(0).toUpperCase() + theme.slice(1)} navždy, v mé duši
${style ? style.charAt(0).toUpperCase() + style.slice(1) : 'Společně'} společně, dělá nás cele
Toto je okamžik, tento je čas
${theme.charAt(0).toUpperCase() + theme.slice(1)} a ${style || 'láska'}, navždy moje

Sloka 2:
Stíny a světlo, pořád dál
Ty jsi ten, kdo to spraví
Každý krok po cestě
${theme.charAt(0).toUpperCase() + theme.slice(1)} mě provází dnem

Refrén:
${theme.charAt(0).toUpperCase() + theme.slice(1)} navždy, v mé duši
${style ? style.charAt(0).toUpperCase() + style.slice(1) : 'Společně'} společně, dělá nás cele
Toto je okamžik, tento je čas
${theme.charAt(0).toUpperCase() + theme.slice(1)} a ${style || 'láska'}, navždy moje` :
      `Verse 1:
In the ${theme.toLowerCase()} night, I feel so ${style || 'alive'}
Dreaming of moments, pure and true
Every heartbeat tells a story
Of the ${theme.toLowerCase()} that I found in you

Chorus:
${theme.charAt(0).toUpperCase() + theme.slice(1)} forever, in my soul
${style ? style.charAt(0).toUpperCase() + style.slice(1) : 'Together'} together, making us whole
This is the moment, this is the time
${theme.charAt(0).toUpperCase() + theme.slice(1)} and ${style || 'love'}, forever mine

Verse 2:
Through the shadows and the light
You're the one that makes it right
Every step along the way
${theme.charAt(0).toUpperCase() + theme.slice(1)} guides me through the day

Chorus:
${theme.charAt(0).toUpperCase() + theme.slice(1)} forever, in my soul
${style ? style.charAt(0).toUpperCase() + style.slice(1) : 'Together'} together, making us whole
This is the moment, this is the time
${theme.charAt(0).toUpperCase() + theme.slice(1)} and ${style || 'love'}, forever mine`;

    return NextResponse.json({ lyrics: fallbackLyrics });
  }
}