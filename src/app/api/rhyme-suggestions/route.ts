import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { word, context, language = 'en' } = await request.json();

    if (!word || !word.trim()) {
      return NextResponse.json(
        { error: 'Word is required' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();
    const isCzech = language === 'cz';

    const systemPrompt = isCzech
      ? 'Jste expert na lingvistiku specializující se na rýmovací vzory a fonetiku pro tvorbu textů v českém jazyce.'
      : 'You are a linguistics expert specializing in rhyme patterns and phonetics for songwriting.';

    const prompt = isCzech 
      ? `Vygenerujte seznam dokonalých a přibližných rýmů pro slovo "${word}". ${context ? `Kontext: ${context}` : ''}

Prosím poskytněte rýmy v následujícím formátu:
- Zahrňte dokonalé rýmy (přesné shody zvuku)
- Zahrňte přibližné rýmy (podobné zvuky)
- Zahrňte nerýmy (blízké, ale ne přesné)
- Seskupte je podle počtu slabik, pokud je to možné
- Zaměřte se na slova, která by dobře fungovala v textech písní
- Poskytněte 15-20 celkových rýmů

Formátujte odpověď jako JSON pole objektů s touto strukturou:
{
  "rhymes": [
    {
      "word": "rymovane_slovo",
      "type": "perfect|near|slant",
      "syllables": number
    }
  ]
}

Vraťte pouze JSON, žádný další text.`
      : `Generate a list of perfect and near rhymes for the word "${word}". ${context ? `Context: ${context}` : ''}

Please provide rhymes in the following format:
- Include perfect rhymes (exact sound matches)
- Include near rhymes (similar sounds)
- Include slant rhymes (close but not exact)
- Group them by syllable count if possible
- Focus on words that would work well in song lyrics
- Provide 15-20 total rhymes

Format the response as a JSON array of objects with this structure:
{
  "rhymes": [
    {
      "word": "rhyme_word",
      "type": "perfect|near|slant",
      "syllables": number
    }
  ]
}

Only return the JSON, no other text.`;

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
      temperature: 0.7,
      max_tokens: 800,
    });

    const response = completion.choices[0]?.message?.content || '';

    if (!response) {
      throw new Error('Failed to generate rhyme suggestions');
    }

    try {
      const parsed = JSON.parse(response);
      return NextResponse.json(parsed);
    } catch (parseError) {
      // Fallback to simple rhyme generation if JSON parsing fails
      const fallbackRhymes = generateSimpleRhymes(word, language);
      return NextResponse.json({ rhymes: fallbackRhymes });
    }
  } catch (error) {
    console.error('Error generating rhyme suggestions:', error);
    
    // Fallback to simple rhyme generation
    const fallbackRhymes = generateSimpleRhymes(word, language);
    return NextResponse.json({ rhymes: fallbackRhymes });
  }
}

function generateSimpleRhymes(word: string, language: 'en' | 'cz' = 'en') {
  const lowerWord = word.toLowerCase();
  const rhymes = [];
  
  if (language === 'cz') {
    // Czech-specific rhyme generation
    const czechRhymes: { [key: string]: string[] } = {
      'ní': ['lání', 'stání', 'mání', 'plání', 'snění', 'cení', 'jení', 'taní', 'raní', 'daní'],
      'vat': ['ovat', 'avat', 'ívat', 'ávat', 'évat', 'ývat', 'uvat', 'ívat'],
      'ka': ['la', 'ra', 'ma', 'na', 'pa', 'sa', 'ta', 'va', 'da', 'ba'],
      'ko': ['lo', 'ro', 'mo', 'no', 'po', 'so', 'to', 'vo', 'do', 'bo'],
      'em': ['ém', 'ům', 'ím', 'ám', 'ým', 'ém', 'om'],
      'i': ['í', 'y', 'ý', 'e', 'é', 'a', 'á'],
      'a': ['á', 'e', 'é', 'i', 'í', 'o', 'ó'],
      'o': ['ó', 'u', 'ú', 'e', 'é', 'a', 'á'],
      'ek': ['ék', 'ík', 'ák', 'ok', 'uk', 'ik'],
      'el': ['él', 'íl', 'ál', 'ol', 'ul', 'il'],
      'en': ['én', 'ín', 'án', 'on', 'un', 'in'],
      'er': ['ér', 'ír', 'ár', 'or', 'ur', 'ir'],
      'es': ['és', 'ís', 'ás', 'os', 'us', 'is'],
      'ět': ['ít', 'át', 'ot', 'ut', 'ý'],
      'it': ['ít', 'át', 'et', 'ot', 'ut'],
      'il': ['íl', 'ál', 'el', 'ol', 'ul'],
      'in': ['ín', 'án', 'en', 'on', 'un'],
      'is': ['ís', 'ás', 'es', 'os', 'us'],
      'ál': ['él', 'íl', 'al', 'ol', 'ul'],
      'án': ['én', 'ín', 'an', 'on', 'un'],
      'ás': ['és', 'ís', 'as', 'os', 'us'],
      'át': ['ít', 'et', 'ot', 'ut', 'at'],
      'ík': ['ék', 'ák', 'ok', 'uk', 'ik'],
      'ína': ['ana', 'ena', 'ona', 'una', 'éna'],
      'ova': ['ava', 'eva', 'iva', 'ova', 'uva'],
      'ovi': ['avi', 'evi', 'ivi', 'ovi', 'uvi'],
      'ému': ['amu', 'emu', 'imu', 'omu', 'umu']
    };
    
    // Try to find Czech rhymes
    for (let i = 2; i <= 4; i++) {
      if (lowerWord.length >= i) {
        const ending = lowerWord.slice(-i);
        const matches = czechRhymes[ending];
        if (matches && Array.isArray(matches)) {
          matches.forEach(rhyme => {
            if (rhyme !== lowerWord) {
              rhymes.push({
                word: rhyme,
                type: 'near',
                syllables: Math.max(1, Math.floor(rhyme.length / 3))
              });
            }
          });
          break;
        }
      }
    }
    
    // If no matches found, generate some basic variations for Czech
    if (rhymes.length === 0) {
      const lastChar = lowerWord.slice(-1);
      const czechVowels = 'aáeéiíoóuúyý';
      const czechConsonants = 'bcčdďfghjklmnňpqrřsštťvwxzž';
      
      // Simple vowel swaps for Czech
      if (czechVowels.includes(lastChar)) {
        const vowelSwaps: { [key: string]: string[] } = {
          'a': ['á', 'e', 'é', 'i', 'í', 'o', 'ó'],
          'á': ['a', 'e', 'é', 'i', 'í', 'o', 'ó'],
          'e': ['a', 'á', 'é', 'i', 'í', 'o', 'ó'],
          'é': ['a', 'á', 'e', 'i', 'í', 'o', 'ó'],
          'i': ['a', 'á', 'e', 'é', 'í', 'y', 'ý'],
          'í': ['a', 'á', 'e', 'é', 'i', 'y', 'ý'],
          'o': ['a', 'á', 'e', 'é', 'ó', 'u', 'ú'],
          'ó': ['a', 'á', 'e', 'é', 'o', 'u', 'ú'],
          'u': ['o', 'ó', 'ú', 'a', 'á', 'e', 'é'],
          'ú': ['o', 'ó', 'u', 'a', 'á', 'e', 'é'],
          'y': ['i', 'í', 'a', 'á', 'e', 'é'],
          'ý': ['i', 'í', 'a', 'á', 'e', 'é']
        };
        
        if (vowelSwaps[lastChar]) {
          vowelSwaps[lastChar].forEach(swap => {
            rhymes.push({
              word: lowerWord.slice(0, -1) + swap,
              type: 'near',
              syllables: Math.max(1, Math.floor(lowerWord.length / 3))
            });
          });
        }
      }
    }
  } else {
    // English rhyme generation (existing logic)
    const commonRhymes: { [key: string]: string[] } = {
      'ing': ['sing', 'ring', 'wing', 'thing', 'bring', 'spring', 'string', 'king'],
      'ed': ['red', 'bed', 'said', 'head', 'dead', 'bread', 'instead', 'dread'],
      'er': ['water', 'better', 'letter', 'never', 'forever', 'together', 'clever', 'whenever'],
      'est': ['best', 'rest', 'test', 'west', 'nest', 'chest', 'guest', 'blessed'],
      'ly': ['fly', 'sky', 'cry', 'try', 'why', 'die', 'lie', 'high'],
      'tion': ['motion', 'ocean', 'emotion', 'devotion', 'notion', 'promotion', 'portion'],
      'sion': ['vision', 'mission', 'passion', 'fashion', 'compassion', 'session'],
      'ace': ['space', 'place', 'race', 'face', 'grace', 'trace', 'embrace', 'disgrace'],
      'ove': ['love', 'dove', 'above', 'shove', 'glove', 'prove', 'improve', 'move'],
      'ight': ['light', 'night', 'bright', 'fight', 'right', 'tight', 'sight', 'flight'],
      'all': ['call', 'fall', 'wall', 'tall', 'small', 'ball', 'hall', 'thrall'],
      'ay': ['day', 'way', 'say', 'play', 'stay', 'may', 'bay', 'gray'],
      'ain': ['rain', 'pain', 'gain', 'main', 'train', 'brain', 'chain', 'Spain'],
      'ate': ['late', 'date', 'fate', 'gate', 'hate', 'mate', 'rate', 'state'],
      'ood': ['good', 'food', 'mood', 'wood', 'stood', 'childhood', 'brotherhood'],
      'eak': ['speak', 'weak', 'break', 'leak', 'peak', 'seek', 'week', 'creak'],
      'ear': ['fear', 'near', 'dear', 'tear', 'hear', 'year', 'clear', 'appear'],
      'old': ['cold', 'bold', 'gold', 'told', 'hold', 'sold', 'mold', 'scold'],
      'one': ['stone', 'bone', 'alone', 'phone', 'zone', 'throne', 'none', 'cone'],
      'out': ['shout', 'doubt', 'about', 'without', 'scout', 'route', 'sprout', 'stout'],
      'ow': ['now', 'how', 'cow', 'show', 'know', 'grow', 'slow', 'snow'],
      'ue': ['true', 'blue', 'new', 'through', 'too', 'few', 'view', 'clue']
    };

    // Try to find rhymes based on ending patterns
    for (let i = 2; i <= 4; i++) {
      if (lowerWord.length >= i) {
        const ending = lowerWord.slice(-i);
        const matches = commonRhymes[ending];
        if (matches) {
          matches.forEach(rhyme => {
            if (rhyme !== lowerWord) {
              rhymes.push({
                word: rhyme,
                type: 'perfect',
                syllables: rhyme.split(/[aeiou]+/).length - 1
              });
            }
          });
          break;
        }
      }
    }

    // If no matches found, generate some basic variations
    if (rhymes.length === 0) {
      const lastChar = lowerWord.slice(-1);
      
      // Simple consonant swaps
      const consonantSwaps: { [key: string]: string[] } = {
        't': ['d', 'p', 'b'],
        'd': ['t', 'b', 'p'],
        'p': ['b', 't', 'd'],
        'b': ['p', 'd', 't'],
        'k': ['g', 'c'],
        'g': ['k', 'q'],
        'f': ['v'],
        'v': ['f'],
        's': ['z'],
        'z': ['s']
      };
      
      if (consonantSwaps[lastChar]) {
        consonantSwaps[lastChar].forEach(swap => {
          rhymes.push({
            word: lowerWord.slice(0, -1) + swap,
            type: 'near',
            syllables: lowerWord.split(/[aeiou]+/).length - 1
          });
        });
      }
    }
  }

  return rhymes.slice(0, 15); // Limit to 15 rhymes
}