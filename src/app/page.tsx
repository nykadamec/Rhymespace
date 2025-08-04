'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Wand2, Save, Download, Music, Hash, Globe, Settings, Sparkles } from 'lucide-react';
import { RhymeWord as RhymeWordComponent, useRemovedRhymes } from '@/components/ui/rhyme-word';
import { useConfig } from '@/config/app-config';

interface RhymeWord {
  word: string;
  position: number;
  rhymeGroup: number;
  rhymeKey: string; // The rhyme pattern/ending that determines color
}

interface RhymeSuggestion {
  word: string;
  syllables: number;
  score: number;
  type: string;
}

// Language translations
const translations = {
  en: {
    title: "RhymeSpace",
    subtitle: "Write song lyrics with AI assistance and rhyme highlighting",
    editorTitle: "Lyrics Editor",
    aiAssistant: "AI Assistant",
    themeLabel: "Theme",
    themePlaceholder: "e.g., Love, Nature, Adventure...",
    styleLabel: "Style",
    stylePlaceholder: "e.g., Pop, Rock, Hip-hop...",
    generateBtn: "Generate Lyrics",
    generating: "Generating...",
    rhymeSuggestions: "Rhyme Suggestions",
    currentWordLabel: "Current Word",
    wordPlaceholder: "Type a word for rhymes...",
    findingRhymes: "Finding rhymes...",
    typeWordForRhymes: "Type a word to see rhyme suggestions",
    rhymeGroups: "Rhyme Groups",
    saveBtn: "Save",
    loadBtn: "Load",
    downloadBtn: "Download",
    savedSuccess: "Lyrics saved successfully!",
    language: "Language",
    czech: "Czech",
    english: "English",
    atFormat: "Show @ format",
    colorFormat: "Show colors only"
  },
  cz: {
    title: "RhymeSpace",
    subtitle: "Pište texty písní s pomocí AI a zvýrazněním rýmů",
    editorTitle: "Editor textů",
    aiAssistant: "AI Asistent",
    themeLabel: "Téma",
    themePlaceholder: "např. Láska, Příroda, Dobrodružství...",
    styleLabel: "Styl",
    stylePlaceholder: "např. Pop, Rock, Hip-hop...",
    generateBtn: "Generovat text",
    generating: "Generuji...",
    rhymeSuggestions: "Návrhy rýmů",
    currentWordLabel: "Aktuální slovo",
    wordPlaceholder: "Napište slovo pro rýmy...",
    findingRhymes: "Hledám rýmy...",
    typeWordForRhymes: "Napište slovo pro zobrazení návrhů rýmů",
    rhymeGroups: "Skupiny rýmů",
    saveBtn: "Uložit",
    loadBtn: "Načíst",
    downloadBtn: "Stáhnout",
    savedSuccess: "Text úspěšně uložen!",
    language: "Jazyk",
    czech: "Čeština",
    english: "Angličtina",
    atFormat: "Zobrazit @ formát",
    colorFormat: "Pouze barvy"
  }
};

export default function LyricsEditor() {
  const { config, updateConfig } = useConfig();
  const { removedRhymes, removeRhyme, restoreRhyme, isRhymeRemoved, clearRemovedRhymes } = useRemovedRhymes();
  
  const [language, setLanguage] = useState<'en' | 'cz'>(config.app.defaultLanguage);
  const [lyrics, setLyrics] = useState('');
  const [highlightedLyrics, setHighlightedLyrics] = useState<string>('');
  const [rhymeWords, setRhymeWords] = useState<RhymeWord[]>([]);
  const [rhymeSuggestions, setRhymeSuggestions] = useState<RhymeSuggestion[]>([]);
  const [currentWord, setCurrentWord] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSmartAnalyzing, setIsSmartAnalyzing] = useState(false);
  const [theme, setTheme] = useState('');
  const [style, setStyle] = useState('');
  const [showAtFormat, setShowAtFormat] = useState(config.ui.showAtFormat);
  const editorRef = useRef<HTMLDivElement>(null);
  const isUpdatingRef = useRef(false);

  const t = translations[language];

  // Colors for rhyme highlighting from config
  const rhymeColors = config.ui.colors.rhymeColors;

  // Function to get consistent color for rhyme type
  const getColorForRhymeKey = (rhymeKey: string): string => {
    // Create a simple hash of the rhyme key to get consistent color index
    let hash = 0;
    for (let i = 0; i < rhymeKey.length; i++) {
      const char = rhymeKey.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    const colorIndex = Math.abs(hash) % rhymeColors.length;
    return rhymeColors[colorIndex];
  };

  // Advanced Czech rhyme detection with phonetic awareness
  const detectCzechRhymes = (text: string) => {
    const words = text.toLowerCase().match(/\b[a-záčďéěíňóřšťúůýž]+\b/g) || [];
    const rhymes: RhymeWord[] = [];
    const rhymeGroups: { [key: string]: number } = {};
    const wordPositions: { [key: string]: number[] } = {};
    let groupCounter = 1;

    // Phonetic normalization for Czech
    const normalizePhonetic = (word: string): string => {
      return word
        .replace(/[íý]/g, 'i')  // í, ý → i
        .replace(/[ěe]/g, 'e')  // ě → e
        .replace(/[ůou]/g, 'u') // ů, ou → u
        .replace(/[ťt]/g, 't')  // ť → t
        .replace(/[ďd]/g, 'd')  // ď → d
        .replace(/[ňn]/g, 'n'); // ň → n
    };

    // Advanced Czech rhyme patterns with phonetic awareness
    const czechRhymePatterns = [
      // Verb conjugations - 3rd person singular
      { regex: /[čšžťďň]í$/, key: 'či', description: 'slovesa 3. os. j.č.' },
      { regex: /[čšž]it$/, key: 'čit', description: 'infinitivy' },
      { regex: /[čšž]ím$/, key: 'čím', description: '1. os. j.č.' },
      { regex: /[čšž]íš$/, key: 'číš', description: '2. os. j.č.' },
      
      // Verb conjugations - plural
      { regex: /eme$/, key: 'eme', description: '1. os. mn.č.' },
      { regex: /ete$/, key: 'ete', description: '2. os. mn.č.' },
      { regex: /ou$/, key: 'ou', description: '3. os. mn.č.' },
      
      // Infinitives and past tense
      { regex: /(ovat|avat|ívat)$/, key: 'vat', description: 'infinitivy' },
      { regex: /(al|el|il|ol|ul)$/, key: 'l', description: 'minulý čas' },
      
      // Nouns - masculine
      { regex: /ák$/, key: 'ák', description: 'podst. jm. muž.' },
      { regex: /ek$/, key: 'ek', description: 'podst. jm. muž.' },
      { regex: /ík$/, key: 'ík', description: 'podst. jm. muž.' },
      
      // Nouns - feminine
      { regex: /(ka|la|ra|ma|na|ta|sa|va|da|ba)$/, key: 'a', description: 'podst. jm. žen.' },
      { regex: /ice$/, key: 'ice', description: 'podst. jm. žen.' },
      
      // Nouns - neuter
      { regex: /(ko|lo|ro|mo|no|to|so|vo|do|bo)$/, key: 'o', description: 'podst. jm. stř.' },
      { regex: /ní$/, key: 'ní', description: 'podst. jm. stř.' },
      
      // Adjectives
      { regex: /ný$/, key: 'ný', description: 'přídavná jména' },
      { regex: /ní$/, key: 'ní', description: 'přídavná jména mn.č.' },
      { regex: /ká$/, key: 'ká', description: 'přídavná jména žen.' },
      { regex: /ké$/, key: 'ké', description: 'přídavná jména stř.' },
      
      // Adverbs
      { regex: /ně$/, key: 'ně', description: 'příslovce' },
      { regex: /ky$/, key: 'ky', description: 'příslovce' },
      
      // Special Czech endings
      { regex: /ej$/, key: 'ej', description: 'rozkazovací způsob' },
      { regex: /oj$/, key: 'ej', description: 'rýmuje se s -ej' }, // oj rýmuje s ej
      { regex: /ích$/, key: 'ích', description: '6. pád mn.č.' },
      { regex: /ím$/, key: 'ím', description: '7. pád' },
      { regex: /em$/, key: 'em', description: '7. pád j.č.' }
    ];

    // First pass: collect all words and their positions
    words.forEach((word, index) => {
      if (word.length < 2) return; // Allow shorter words for Czech
      if (!wordPositions[word]) wordPositions[word] = [];
      wordPositions[word].push(index);
    });

    // Second pass: find rhyming groups using advanced patterns
    const processedWords = new Set<string>();
    
    words.forEach((word, index) => {
      if (word.length < 2 || processedWords.has(word)) return;
      
      let rhymeKey = '';
      let rhymePartners: string[] = [];
      
      // Try advanced Czech patterns first
      for (const pattern of czechRhymePatterns) {
        if (pattern.regex.test(word)) {
          rhymeKey = pattern.key;
          
          // Find partners using the same pattern
          rhymePartners = words.filter(w => {
            if (w === word || w.length < 2) return false;
            
            // Special handling for phonetic similarity
            if (pattern.key === 'ej') {
              // Both -ej and -oj words rhyme together
              return /[ej]j$/.test(w) || /oj$/.test(w);
            }
            
            return pattern.regex.test(w);
          });
          
          break;
        }
      }
      
      // Fallback: use phonetic ending matching
      if (!rhymeKey && word.length >= 3) {
        for (let len = 3; len >= 2; len--) {
          const ending = word.slice(-len);
          const phoneticEnding = normalizePhonetic(ending);
          
          const potentialPartners = words.filter(w => {
            if (w === word || w.length < len) return false;
            const wEnding = w.slice(-len);
            const wPhoneticEnding = normalizePhonetic(wEnding);
            return phoneticEnding === wPhoneticEnding;
          });
          
          if (potentialPartners.length > 0) {
            rhymeKey = phoneticEnding;
            rhymePartners = potentialPartners;
            break;
          }
        }
      }
      
      // Only create rhyme group if there are actual rhyme partners
      if (rhymePartners.length > 0) {
        let rhymeGroup = rhymeGroups[rhymeKey];
        
        if (!rhymeGroup) {
          rhymeGroup = groupCounter++;
          rhymeGroups[rhymeKey] = rhymeGroup;
        }
        
        // Add the main word
        rhymes.push({
          word,
          position: index,
          rhymeGroup,
          rhymeKey
        });
        processedWords.add(word);
        
        // Add all rhyme partners
        rhymePartners.forEach(partner => {
          if (!processedWords.has(partner)) {
            wordPositions[partner].forEach(pos => {
              rhymes.push({
                word: partner,
                position: pos,
                rhymeGroup,
                rhymeKey
              });
            });
            processedWords.add(partner);
          }
        });
      }
    });

    return rhymes;
  };

  // English rhyme detection - improved
  const detectEnglishRhymes = (text: string) => {
    const words = text.toLowerCase().match(/\b[a-z]+\b/g) || [];
    const rhymes: RhymeWord[] = [];
    const rhymeGroups: { [key: string]: number } = {};
    const wordPositions: { [key: string]: number[] } = {};
    let groupCounter = 1;

    // First pass: collect all words and their positions
    words.forEach((word, index) => {
      if (word.length < 3) return;
      if (!wordPositions[word]) wordPositions[word] = [];
      wordPositions[word].push(index);
    });

    // Second pass: find rhyming groups
    const processedWords = new Set<string>();
    
    words.forEach((word, index) => {
      if (word.length < 3 || processedWords.has(word)) return;
      
      // English rhyme patterns - more sophisticated detection
      let rhymeKey = '';
      let rhymePartners: string[] = [];
      
      // Common English endings
      if (word.endsWith('ing')) {
        rhymeKey = 'ing';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('ing') && w.length >= 4
        );
      } else if (word.endsWith('ed')) {
        rhymeKey = 'ed';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('ed') && w.length >= 4
        );
      } else if (word.endsWith('er')) {
        rhymeKey = 'er';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('er') && w.length >= 4
        );
      } else if (word.endsWith('est')) {
        rhymeKey = 'est';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('est') && w.length >= 5
        );
      } else if (word.endsWith('ly')) {
        rhymeKey = 'ly';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('ly') && w.length >= 4
        );
      } else if (word.endsWith('tion') || word.endsWith('sion')) {
        rhymeKey = 'ion';
        rhymePartners = words.filter(w => 
          w !== word && (w.endsWith('tion') || w.endsWith('sion')) && w.length >= 5
        );
      } else if (word.endsWith('ace')) {
        rhymeKey = 'ace';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('ace') && w.length >= 4
        );
      } else if (word.endsWith('ove')) {
        rhymeKey = 'ove';
        rhymePartners = words.filter(w => 
          w !== word && w.endsWith('ove') && w.length >= 4
        );
      } else {
        // For other words, use last 3 characters but only if there are matches
        const ending = word.slice(-3);
        const potentialPartners = words.filter(w => 
          w !== word && w.length >= 3 && w.slice(-3) === ending
        );
        if (potentialPartners.length > 0) {
          rhymeKey = ending;
          rhymePartners = potentialPartners;
        }
      }
      
      // Only create rhyme group if there are actual rhyme partners
      if (rhymePartners.length > 0) {
        let rhymeGroup = rhymeGroups[rhymeKey];
        
        if (!rhymeGroup) {
          rhymeGroup = groupCounter++;
          rhymeGroups[rhymeKey] = rhymeGroup;
        }
        
        // Add the main word
        rhymes.push({
          word,
          position: index,
          rhymeGroup,
          rhymeKey
        });
        processedWords.add(word);
        
        // Add all rhyme partners
        rhymePartners.forEach(partner => {
          if (!processedWords.has(partner)) {
            wordPositions[partner].forEach(pos => {
              rhymes.push({
                word: partner,
                position: pos,
                rhymeGroup,
                rhymeKey
              });
            });
            processedWords.add(partner);
          }
        });
      }
    });

    return rhymes;
  };

  // Detect rhymes based on language
  const detectRhymes = (text: string) => {
    if (language === 'cz') {
      return detectCzechRhymes(text);
    } else {
      return detectEnglishRhymes(text);
    }
  };

  // Highlight rhymes in the text with optional @slovo format
  const highlightRhymes = (text: string, rhymes: RhymeWord[]) => {
    // Create a map of words to their rhyme groups (not position-dependent)
    const wordRhymeMap: { [key: string]: RhymeWord } = {};
    
    rhymes.forEach(rhyme => {
      // Use the word as key, not position, so it works across all occurrences
      wordRhymeMap[rhyme.word.toLowerCase()] = rhyme;
    });

    // Process the text to create HTML with highlighting
    let result = text;
    const processedWords = new Set<string>();
    
    // Get all unique rhyming words, sorted by length (longest first) to avoid partial matches
    const rhymingWords = Object.keys(wordRhymeMap).sort((a, b) => b.length - a.length);
    
    rhymingWords.forEach(word => {
      if (processedWords.has(word)) return;
      
      const rhymeInfo = wordRhymeMap[word];
      if (rhymeInfo && rhymeInfo.rhymeGroup > 0) {
        const colorClass = getColorForRhymeKey(rhymeInfo.rhymeKey);
        
        // Create a regex that matches the word with word boundaries and preserves case
        // Use appropriate character set based on language
        const wordPattern = language === 'cz' 
          ? `\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`
          : `\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`;
        
        const wordRegex = new RegExp(wordPattern, 'gi');
        
        // Replace with highlighted span (skip if rhyme is removed)
        result = result.replace(wordRegex, (match) => {
          if (isRhymeRemoved(match)) {
            return match; // Return unmodified word if rhyme is removed
          }
          
          const displayText = showAtFormat ? `@${match}` : match;
          return `<span class="rhyme-word px-1 rounded ${colorClass} font-medium" data-word="${match}" data-rhyme-key="${rhymeInfo.rhymeKey}" data-rhyme-group="${rhymeInfo.rhymeGroup}" title="Rhyme group ${rhymeInfo.rhymeGroup} (${rhymeInfo.rhymeKey})">${displayText}</span>`;
        });
        
        processedWords.add(word);
      }
    });

    // Convert newlines to <br> tags
    result = result.replace(/\n/g, '<br>');
    
    return result;
  };

  // Extract clean text without @ symbols and HTML, preserving line breaks
  const extractCleanText = (element: HTMLElement): string => {
    let text = '';
    
    // Process all child nodes to preserve structure
    const processNode = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const nodeText = node.textContent || '';
        // Remove @ symbols that were added for display
        const cleanNodeText = nodeText.replace(/@([a-záčďéěíňóřšťúůýža-z]+)/gi, '$1');
        text += cleanNodeText;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as HTMLElement;
        
        // Handle line breaks - convert <br> and <div> to newlines
        if (element.tagName === 'BR') {
          text += '\n';
        } else if (element.tagName === 'DIV' && text && !text.endsWith('\n')) {
          // Add newline before div content if not already there
          text += '\n';
        }
        
        // Process child nodes
        for (let i = 0; i < node.childNodes.length; i++) {
          processNode(node.childNodes[i]);
        }
        
        // Add newline after div if it doesn't end with one
        if (element.tagName === 'DIV' && text && !text.endsWith('\n')) {
          text += '\n';
        }
      }
    };
    
    // Process all child nodes
    for (let i = 0; i < element.childNodes.length; i++) {
      processNode(element.childNodes[i]);
    }
    
    return text;
  };

  // Handle input from contentEditable editor
  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (isUpdatingRef.current) return;
    
    // Extract clean text without @ symbols and HTML tags
    const cleanText = extractCleanText(e.currentTarget);
    setLyrics(cleanText);
  };

  // Get cursor position in clean text (without HTML and @ symbols)
  const getCursorPosition = (): number => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current || selection.rangeCount === 0) return 0;
    
    const range = selection.getRangeAt(0);
    const preCaretRange = range.cloneRange();
    preCaretRange.selectNodeContents(editorRef.current);
    preCaretRange.setEnd(range.endContainer, range.endOffset);
    
    // Create a temporary element to extract clean text with proper line breaks
    const tempDiv = document.createElement('div');
    tempDiv.appendChild(preCaretRange.cloneContents());
    const cleanText = extractCleanText(tempDiv);
    
    return cleanText.length;
  };

  // Set cursor position in clean text
  const setCursorPosition = (position: number) => {
    if (!editorRef.current) return;
    
    const selection = window.getSelection();
    if (!selection) return;
    
    let currentPos = 0;
    
    // Recursive function to find the right position
    const findPosition = (node: Node): boolean => {
      if (node.nodeType === Node.TEXT_NODE) {
        const nodeText = node.textContent || '';
        const cleanNodeText = nodeText.replace(/@([a-záčďéěíňóřšťúůýža-z]+)/gi, '$1');
        
        if (currentPos + cleanNodeText.length >= position) {
          const offset = position - currentPos;
          // Find the actual offset in the node text (accounting for @ symbols)
          let actualOffset = 0;
          let cleanOffset = 0;
          
          while (cleanOffset < offset && actualOffset < nodeText.length) {
            if (nodeText[actualOffset] === '@' && 
                actualOffset + 1 < nodeText.length && 
                /[a-záčďéěíňóřšťúůýža-z]/i.test(nodeText[actualOffset + 1])) {
              // Skip the @ symbol
              actualOffset++;
            } else {
              cleanOffset++;
            }
            actualOffset++;
          }
          
          try {
            const range = document.createRange();
            range.setStart(node, Math.min(actualOffset, nodeText.length));
            range.collapse(true);
            
            selection.removeAllRanges();
            selection.addRange(range);
          } catch (e) {
            // Ignore cursor positioning errors
          }
          return true;
        }
        
        currentPos += cleanNodeText.length;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as HTMLElement;
        
        // Handle line breaks
        if (element.tagName === 'BR') {
          if (currentPos >= position) {
            try {
              const range = document.createRange();
              range.setStartBefore(node);
              range.collapse(true);
              
              selection.removeAllRanges();
              selection.addRange(range);
            } catch (e) {
              // Ignore cursor positioning errors
            }
            return true;
          }
          currentPos += 1; // Account for newline
        } else if (element.tagName === 'DIV' && currentPos < position) {
          currentPos += 1; // Account for newline before div
        }
        
        // Process child nodes
        for (let i = 0; i < node.childNodes.length; i++) {
          if (findPosition(node.childNodes[i])) {
            return true;
          }
        }
        
        // Add newline after div
        if (element.tagName === 'DIV' && currentPos < position) {
          currentPos += 1;
        }
      }
      
      return false;
    };
    
    // Search through all child nodes
    for (let i = 0; i < editorRef.current.childNodes.length; i++) {
      if (findPosition(editorRef.current.childNodes[i])) {
        return;
      }
    }
  };

  // Update editor content with highlighting
  const updateEditorContent = (html: string) => {
    if (!editorRef.current) return;
    
    isUpdatingRef.current = true;
    
    // Save current cursor position in clean text
    const cursorPosition = getCursorPosition();
    
    // Update content
    editorRef.current.innerHTML = html;
    
    // Restore cursor position
    setTimeout(() => {
      setCursorPosition(cursorPosition);
      isUpdatingRef.current = false;
    }, 0);
  };

  // Initialize editor content and event listeners
  useEffect(() => {
    if (editorRef.current && !editorRef.current.textContent) {
      editorRef.current.textContent = lyrics;
    }

    // Add event listeners for rhyme word interactions
    const handleRhymeWordClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      // Handle click on remove button (::after pseudo-element)
      if (target.classList.contains('rhyme-word') && config.ui.enableRhymeRemoval) {
        const rect = target.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;
        
        // Check if click is in the top-right area where the × button appears
        if (clickX > rect.width - 20 && clickY < 20) {
          const word = target.getAttribute('data-word');
          if (word) {
            removeRhyme(word);
            e.preventDefault();
            e.stopPropagation();
          }
        }
      }
    };

    const editor = editorRef.current;
    if (editor) {
      editor.addEventListener('click', handleRhymeWordClick);
      return () => {
        editor.removeEventListener('click', handleRhymeWordClick);
      };
    }
  }, [config.ui.enableRhymeRemoval]);

  // Debounce highlighting updates
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const rhymes = detectRhymes(lyrics);
      setRhymeWords(rhymes);
      const highlightedHTML = highlightRhymes(lyrics, rhymes);
      setHighlightedLyrics(highlightedHTML);
      updateEditorContent(highlightedHTML);
    }, 300); // 300ms debounce
    
    return () => clearTimeout(timeoutId);
  }, [lyrics, language, showAtFormat]);

  // Smart rhyme analysis using Z.ai
  const performSmartRhymeAnalysis = async () => {
    if (!config.ai.smartRhyming.enabled || !lyrics.trim()) return;
    
    setIsSmartAnalyzing(true);
    try {
      const response = await fetch('/api/smart-rhyme-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: lyrics,
          language,
          confidence: config.ai.smartRhyming.confidenceThreshold,
          maxSuggestions: config.ai.smartRhyming.maxSuggestions
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Apply AI-suggested rhyme improvements
        if (data.improvedRhymes && data.improvedRhymes.length > 0) {
          // Update rhyme detection with AI suggestions
          const aiRhymes: RhymeWord[] = data.improvedRhymes.map((rhyme: any, index: number) => ({
            word: rhyme.word,
            position: rhyme.position,
            rhymeGroup: rhyme.group,
            rhymeKey: rhyme.pattern
          }));
          
          // Merge with existing rhymes
          const existingRhymes = detectRhymes(lyrics);
          const combinedRhymes = [...existingRhymes, ...aiRhymes];
          setRhymeWords(combinedRhymes);
        }
      }
    } catch (error) {
      console.error('Error performing smart rhyme analysis:', error);
    } finally {
      setIsSmartAnalyzing(false);
    }
  };

  // Generate rhyme suggestions using AI
  const generateRhymeSuggestions = async (word: string) => {
    if (!word || word.length < 2) return;
    
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/rhyme-suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          word,
          context: lyrics.slice(-100),
          language
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate rhyme suggestions');
      }

      const data = await response.json();
      const suggestions = data.rhymes.map((rhyme: any) => ({
        word: rhyme.word,
        syllables: rhyme.syllables,
        score: rhyme.type === 'perfect' ? 1 : rhyme.type === 'near' ? 0.8 : 0.6,
        type: rhyme.type
      }));
      
      setRhymeSuggestions(suggestions.slice(0, config.ai.smartRhyming.maxSuggestions));
    } catch (error) {
      console.error('Error generating rhyme suggestions:', error);
      // Fallback to simple generation if API fails
      const suggestions: RhymeSuggestion[] = generateSimpleRhymes(word, language);
      setRhymeSuggestions(suggestions.slice(0, 8));
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Simple rhyme generation fallback
  const generateSimpleRhymes = (word: string, lang: 'en' | 'cz'): RhymeSuggestion[] => {
    const suggestions: RhymeSuggestion[] = [];
    const lowerWord = word.toLowerCase();
    
    if (lang === 'cz') {
      // Czech rhymes
      const czechRhymes: { [key: string]: string[] } = {
        'ní': ['lání', 'stání', 'mání', 'plání', 'snění', 'cení', 'jení'],
        'vat': ['ovat', 'avat', 'ívat', 'ávat', 'évat', 'ývat', 'uvat', 'ívat'],
        'ka': ['la', 'ra', 'ma', 'na', 'pa', 'sa', 'ta', 'va', 'da', 'ba'],
        'ko': ['lo', 'ro', 'mo', 'no', 'po', 'so', 'to', 'vo', 'do', 'bo'],
        'em': ['ém', 'ům', 'ím', 'ám', 'ým', 'ém', 'om'],
        'i': ['í', 'y', 'ý', 'e', 'é', 'a', 'á'],
        'a': ['á', 'e', 'é', 'i', 'í', 'o', 'ó'],
        'o': ['ó', 'u', 'ú', 'e', 'é', 'a', 'á']
      };
      
      // Try to find Czech rhymes
      for (let i = 2; i <= 4; i++) {
        if (lowerWord.length >= i) {
          const ending = lowerWord.slice(-i);
          const matches = czechRhymes[ending];
          if (matches && Array.isArray(matches)) {
            matches.forEach(rhyme => {
              if (rhyme !== lowerWord) {
                suggestions.push({
                  word: rhyme,
                  syllables: Math.max(1, Math.floor(rhyme.length / 3)),
                  score: 0.7,
                  type: 'near'
                });
              }
            });
            break;
          }
        }
      }
    } else {
      // English rhymes (existing logic)
      const commonRhymes: { [key: string]: string[] } = {
        'ing': ['sing', 'ring', 'wing', 'thing', 'bring', 'spring', 'string'],
        'ed': ['red', 'bed', 'said', 'head', 'dead', 'bread', 'instead'],
        'er': ['water', 'better', 'letter', 'never', 'forever', 'together'],
        'est': ['best', 'rest', 'test', 'west', 'nest', 'chest', 'guest'],
        'ly': ['fly', 'sky', 'cry', 'try', 'why', 'die', 'lie'],
        'ion': ['motion', 'ocean', 'emotion', 'devotion', 'notion'],
        'ace': ['space', 'place', 'race', 'face', 'grace', 'trace'],
        'ove': ['love', 'dove', 'above', 'shove', 'glove']
      };
      
      const ending = lowerWord.slice(-3);
      const rhymesForEnding = commonRhymes[ending as keyof typeof commonRhymes] || [];
      rhymesForEnding.forEach(rhyme => {
        if (rhyme !== lowerWord) {
          suggestions.push({
            word: rhyme,
            syllables: rhyme.split(/[aeiou]+/).length - 1,
            score: 0.7,
            type: 'near'
          });
        }
      });
    }
    
    return suggestions;
  };

  // Generate AI lyrics
  const generateAILyrics = async () => {
    if (!theme.trim()) return;
    
    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate-lyrics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          theme,
          style,
          currentLyrics: lyrics,
          language
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate lyrics');
      }

      const data = await response.json();
      setLyrics(data.lyrics);
    } catch (error) {
      console.error('Error generating lyrics:', error);
      // Fallback to simple generation if API fails
      const fallbackLyrics = language === 'cz' ? 
        `Sloka 1:
V ${theme.toLowerCase()} noci, cítím se ${style || 'živě'}
Sním o chvílích, čistých a pravdivých
Každý úder srdce vypráví příběh
O ${theme.toLowerCase()}, který jsem našel v tobě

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
${theme.charAt(0).toUpperCase() + theme.slice(1)} and ${style || 'love'}, forever mine`;
      setLyrics(fallbackLyrics);
    } finally {
      setIsGenerating(false);
    }
  };

  // Insert rhyme suggestion
  const insertRhyme = (rhymeWord: string) => {
    if (!editorRef.current) return;
    
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    
    const range = selection.getRangeAt(0);
    const newTextNode = document.createTextNode(rhymeWord);
    
    range.deleteContents();
    range.insertNode(newTextNode);
    
    // Move cursor after inserted word
    const newRange = document.createRange();
    newRange.setStartAfter(newTextNode);
    newRange.collapse(true);
    
    selection.removeAllRanges();
    selection.addRange(newRange);
    
    // Update lyrics state
    const newLyrics = editorRef.current.textContent || '';
    setLyrics(newLyrics);
    
    // Focus editor
    editorRef.current.focus();
  };

  // Save lyrics to local storage
  const saveLyrics = () => {
    localStorage.setItem('savedLyrics', lyrics);
    localStorage.setItem('savedTheme', theme);
    localStorage.setItem('savedStyle', style);
    localStorage.setItem('savedLanguage', language);
    alert(t.savedSuccess);
  };

  // Load lyrics from local storage
  const loadLyrics = () => {
    const savedLyrics = localStorage.getItem('savedLyrics');
    const savedTheme = localStorage.getItem('savedTheme');
    const savedStyle = localStorage.getItem('savedStyle');
    const savedLanguage = localStorage.getItem('savedLanguage');
    
    if (savedLyrics) setLyrics(savedLyrics);
    if (savedTheme) setTheme(savedTheme);
    if (savedStyle) setStyle(savedStyle);
    if (savedLanguage === 'cz' || savedLanguage === 'en') setLanguage(savedLanguage);
  };

  // Download lyrics as text file
  const downloadLyrics = () => {
    const blob = new Blob([lyrics], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme || 'lyrics'}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-between mb-4">
            <div></div>
            <h1 className="text-4xl font-bold text-gray-800 flex items-center justify-center gap-2">
              <Music className="w-8 h-8 text-purple-600" />
              {t.title}
            </h1>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-600" />
              <Select value={language} onValueChange={(value: 'en' | 'cz') => setLanguage(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{t.english}</SelectItem>
                  <SelectItem value="cz">{t.czech}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-gray-600">{t.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Editor */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hash className="w-5 h-5" />
                  {t.editorTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning={true}
                    onInput={handleInput}
                    className={`min-h-[400px] lyrics-editor text-sm leading-relaxed p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none overflow-auto ${isSmartAnalyzing ? 'smart-analysis-active' : ''}`}
                    style={{ minHeight: '400px' }}
                  />
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Button onClick={saveLyrics} variant="outline" size="sm">
                    <Save className="w-4 h-4 mr-2" />
                    {t.saveBtn}
                  </Button>
                  <Button onClick={loadLyrics} variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    {t.loadBtn}
                  </Button>
                  <Button onClick={downloadLyrics} variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    {t.downloadBtn}
                  </Button>
                  <Button 
                    onClick={() => setShowAtFormat(!showAtFormat)} 
                    variant="outline" 
                    size="sm"
                  >
                    {showAtFormat ? t.colorFormat : t.atFormat}
                  </Button>
                  
                  {removedRhymes.size > 0 && (
                    <Button 
                      onClick={clearRemovedRhymes} 
                      variant="outline" 
                      size="sm"
                      className="text-orange-600 hover:text-orange-700"
                    >
                      <Settings className="w-4 h-4 mr-1" />
                      {language === 'cz' ? `Obnovit rýmy (${removedRhymes.size})` : `Restore rhymes (${removedRhymes.size})`}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Assistant Panel */}
          <div className="space-y-6">
            {/* AI Generation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wand2 className="w-5 h-5" />
                  {t.aiAssistant}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="theme">{t.themeLabel}</Label>
                  <Input
                    id="theme"
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    placeholder={t.themePlaceholder}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="style">{t.styleLabel}</Label>
                  <Input
                    id="style"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    placeholder={t.stylePlaceholder}
                    className="mt-1"
                  />
                </div>
                <div className="space-y-2">
                  <Button 
                    onClick={generateAILyrics} 
                    disabled={!theme.trim() || isGenerating}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {t.generating}
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4 mr-2" />
                        {t.generateBtn}
                      </>
                    )}
                  </Button>
                  
                  {config.ai.smartRhyming.enabled && (
                    <Button 
                      onClick={performSmartRhymeAnalysis} 
                      disabled={!lyrics.trim() || isSmartAnalyzing}
                      variant="outline"
                      className="w-full"
                    >
                      {isSmartAnalyzing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          {language === 'cz' ? 'Analyzuji rýmy...' : 'Analyzing rhymes...'}
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          {language === 'cz' ? 'Chytré rýmy Z.ai' : 'Smart Rhymes Z.ai'}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Rhyme Suggestions */}
            <Card>
              <CardHeader>
                <CardTitle>{t.rhymeSuggestions}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="currentWord">{t.currentWordLabel}</Label>
                  <Input
                    id="currentWord"
                    value={currentWord}
                    onChange={(e) => {
                      setCurrentWord(e.target.value);
                      generateRhymeSuggestions(e.target.value);
                    }}
                    placeholder={t.wordPlaceholder}
                    className="mt-1"
                  />
                </div>
                
                {isAnalyzing ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    {t.findingRhymes}
                  </div>
                ) : rhymeSuggestions.length > 0 ? (
                  <ScrollArea className="h-48">
                    <div className="grid grid-cols-2 gap-2">
                      {rhymeSuggestions.map((suggestion, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          onClick={() => insertRhyme(suggestion.word)}
                          className="text-xs justify-start"
                        >
                          {suggestion.word}
                          <Badge variant="secondary" className="ml-auto text-xs">
                            {suggestion.syllables}
                          </Badge>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    {t.typeWordForRhymes}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Rhyme Legend */}
            <Card>
              <CardHeader>
                <CardTitle>{t.rhymeGroups}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(() => {
                    // Get unique rhyme keys from current rhymes
                    const uniqueRhymeKeys = Array.from(new Set(rhymeWords.map(rw => rw.rhymeKey)));
                    
                    return uniqueRhymeKeys.slice(0, 8).map((rhymeKey, index) => {
                      const color = getColorForRhymeKey(rhymeKey);
                      const wordsInGroup = rhymeWords.filter(rw => rw.rhymeKey === rhymeKey);
                      const exampleWords = Array.from(new Set(wordsInGroup.map(rw => rw.word))).slice(0, 3);
                      
                      return (
                        <div key={rhymeKey} className="flex items-center gap-2">
                          <Badge className={color}>
                            -{rhymeKey}
                          </Badge>
                          <span className="text-sm text-gray-600">
                            {exampleWords.join(', ')}
                            {wordsInGroup.length > 3 && '...'}
                          </span>
                        </div>
                      );
                    });
                  })()}
                  {rhymeWords.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-2">
                      {language === 'cz' ? 'Žádné rýmy nenalezeny' : 'No rhymes found'}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}